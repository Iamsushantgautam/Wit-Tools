import {
  getCachedBlobUrl,
  putCachedBlob,
  sha256Text,
} from '../BgRemover/studioCache';

const UPSCALE_ENDPOINT = '/api/img-upscale';
const UPSCALE_CACHE_NAME = 'wit-img-upscale-v2';

// Single-pass ceiling stays safely under Cloudinary e_upscale 4.2 MP input & 25 MP output caps
const SINGLE_PASS_MAX_DIM = 1280;
const SINGLE_PASS_MAX_PIXELS = 1_550_000;

// Tiled upscaling grid parameters for 2K-4K+ source images (e.g. 2048x3076 -> 2x3 = 6 tiles)
const TILE_CORE_SIZE = 1050;
const TILE_OVERLAP = 48;
const MAX_CONCURRENT_TILES = 3;

const inFlightUpscales = new Map();

function loadBitmap(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('blob:') && !src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load source image.'));
    img.src = src;
  });
}

function getSafeOutputBounds(rawW, rawH) {
  const isTouchDevice =
    typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth < 900;
  const maxDim = isTouchDevice ? 4096 : 8192;
  const maxPixels = isTouchDevice ? 16_000_000 : 42_000_000;

  const dimRatio = Math.min(1, maxDim / Math.max(rawW, rawH));
  const pixRatio = Math.min(1, Math.sqrt(maxPixels / (rawW * rawH)));
  const ratio = Math.min(dimRatio, pixRatio);

  return {
    width: Math.max(1, Math.round(rawW * ratio)),
    height: Math.max(1, Math.round(rawH * ratio)),
    wasCapped: ratio < 0.999,
  };
}

function buildCompactDataUrl(img, sx, sy, sw, sh, targetW, targetH, preserveAlpha = false) {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
  return preserveAlpha
    ? canvas.toDataURL('image/webp', 0.94)
    : canvas.toDataURL('image/jpeg', 0.92);
}

function computeImageFingerprint(img) {
  const sample = document.createElement('canvas');
  sample.width = 64;
  sample.height = 64;
  const ctx = sample.getContext('2d');
  ctx.drawImage(img, 0, 0, 64, 64);
  return `${img.naturalWidth}x${img.naturalHeight}:${sample.toDataURL('image/jpeg', 0.7)}`;
}

async function loadSourceBitmap(source, signal) {
  let objectUrl = null;
  let srcToLoad = source.previewUrl;

  if (source.file) {
    objectUrl = URL.createObjectURL(source.file);
    srcToLoad = objectUrl;
  } else if (/^https?:\/\//i.test(source.previewUrl)) {
    const res = await fetch(source.previewUrl, { cache: 'force-cache', signal });
    if (!res.ok) {
      throw new Error(`Could not fetch source image (HTTP ${res.status}).`);
    }
    const blob = await res.blob();
    objectUrl = URL.createObjectURL(blob);
    srcToLoad = objectUrl;
  }

  try {
    return await loadBitmap(srcToLoad);
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

async function convertImageBlob(blob, mimeType = 'image/png', quality) {
  const srcUrl = URL.createObjectURL(blob);
  try {
    const img = await loadBitmap(srcUrl);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 1;
    canvas.height = img.naturalHeight || 1;
    const ctx = canvas.getContext('2d');
    if (mimeType === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);
    const converted = await new Promise((resolve) => canvas.toBlob(resolve, mimeType, quality));
    return converted || blob;
  } finally {
    URL.revokeObjectURL(srcUrl);
  }
}

async function fetchUpscaledOutputBlob(upscaledUrl, requestedFormat, signal) {
  const imgRes = await fetch(upscaledUrl, { signal });
  if (imgRes.ok) {
    const blob = await imgRes.blob();
    if (!blob || blob.size === 0) {
      throw new Error('Upscaled image response was empty.');
    }
    return blob;
  }

  const cldError = imgRes.headers.get('x-cld-error') || '';
  const hitMaxLimit = /10485760|file size too large|derived image/i.test(cldError);

  if (hitMaxLimit && requestedFormat === 'png' && upscaledUrl.includes('/f_png/')) {
    const fallbackUrl = upscaledUrl.replace('/f_png/', '/f_webp,q_92/');
    const fallbackRes = await fetch(fallbackUrl, { signal });
    if (fallbackRes.ok) {
      const webpBlob = await fallbackRes.blob();
      if (webpBlob && webpBlob.size > 0) {
        return convertImageBlob(webpBlob, 'image/png');
      }
    }
  }

  if (hitMaxLimit) {
    throw new Error(
      'Image output exceeds the 10 MB (10,485,760 bytes) maximum cloud limit. Try WebP/JPG format or 2× scale.'
    );
  }

  throw new Error(cldError || `Could not download upscaled image (HTTP ${imgRes.status}).`);
}

async function requestSingleUpscale({ dataUrl, scale, enhance, format, signal }) {
  const apiRes = await fetch(UPSCALE_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageDataUrl: dataUrl,
      scale,
      enhance,
      format,
    }),
    signal,
  });

  const apiData = await apiRes.json().catch(() => null);
  if (!apiRes.ok || !apiData?.upscaledUrl) {
    throw new Error(apiData?.error || `Image upscale failed (HTTP ${apiRes.status}).`);
  }

  return fetchUpscaledOutputBlob(apiData.upscaledUrl, format, signal);
}

/**
 * Feather-blends overlapping upscaled tiles onto the final output canvas
 * so 2K-4K+ photos upscale cleanly without hitting single-request pixel or 10 MB caps.
 */
async function upscaleImageTiled({ img, scale, enhance, format, preserveAlpha = false, onStatus, signal }) {
  const natW = img.naturalWidth || 1;
  const natH = img.naturalHeight || 1;

  const { width: outW, height: outH } = getSafeOutputBounds(natW * scale, natH * scale);
  const scaleX = outW / natW;
  const scaleY = outH / natH;

  const cols = Math.max(1, Math.ceil(natW / TILE_CORE_SIZE));
  const rows = Math.max(1, Math.ceil(natH / TILE_CORE_SIZE));

  const tiles = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const coreX0 = Math.round((c * natW) / cols);
      const coreX1 = Math.round(((c + 1) * natW) / cols);
      const coreY0 = Math.round((r * natH) / rows);
      const coreY1 = Math.round(((r + 1) * natH) / rows);

      const padLeft = c > 0 ? TILE_OVERLAP : 0;
      const padTop = r > 0 ? TILE_OVERLAP : 0;
      const padRight = c < cols - 1 ? TILE_OVERLAP : 0;
      const padBottom = r < rows - 1 ? TILE_OVERLAP : 0;

      const sx = Math.max(0, coreX0 - padLeft);
      const sy = Math.max(0, coreY0 - padTop);
      const sw = Math.min(natW, coreX1 + padRight) - sx;
      const sh = Math.min(natH, coreY1 + padBottom) - sy;

      tiles.push({
        index: tiles.length,
        sx,
        sy,
        sw,
        sh,
        padLeft,
        padTop,
        coreW: coreX1 - coreX0,
        coreH: coreY1 - coreY0,
        destX: Math.round(coreX0 * scaleX),
        destY: Math.round(coreY0 * scaleY),
        destW: Math.round(coreX1 * scaleX) - Math.round(coreX0 * scaleX),
        destH: Math.round(coreY1 * scaleY) - Math.round(coreY0 * scaleY),
      });
    }
  }

  let completed = 0;
  const upscaledTileBlobs = new Array(tiles.length);

  for (let start = 0; start < tiles.length; start += MAX_CONCURRENT_TILES) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const batch = tiles.slice(start, start + MAX_CONCURRENT_TILES);
    await Promise.all(
      batch.map(async (tile) => {
        const tileDataUrl = buildCompactDataUrl(
          img,
          tile.sx,
          tile.sy,
          tile.sw,
          tile.sh,
          tile.sw,
          tile.sh,
          preserveAlpha
        );
        const blob = await requestSingleUpscale({
          dataUrl: tileDataUrl,
          scale,
          enhance,
          format: 'webp',
          signal,
        });
        upscaledTileBlobs[tile.index] = blob;
        completed += 1;
        onStatus?.(`Upscaling HD section ${completed} of ${tiles.length}...`);
      })
    );
  }

  onStatus?.('Stitching ultra-high-resolution output...');
  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = outW;
  finalCanvas.height = outH;
  const finalCtx = finalCanvas.getContext('2d');
  if (!finalCtx) {
    throw new Error('Browser could not allocate output canvas for this resolution.');
  }

  for (let i = 0; i < tiles.length; i += 1) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const tile = tiles[i];
    const blobUrl = URL.createObjectURL(upscaledTileBlobs[i]);
    try {
      const tileImg = await loadBitmap(blobUrl);
      const tW = tileImg.naturalWidth || 1;
      const tH = tileImg.naturalHeight || 1;

      const srcCoreX = Math.round((tile.padLeft / tile.sw) * tW);
      const srcCoreY = Math.round((tile.padTop / tile.sh) * tH);
      const srcCoreW = Math.max(1, Math.round((tile.coreW / tile.sw) * tW));
      const srcCoreH = Math.max(1, Math.round((tile.coreH / tile.sh) * tH));

      finalCtx.drawImage(
        tileImg,
        srcCoreX,
        srcCoreY,
        srcCoreW,
        srcCoreH,
        tile.destX,
        tile.destY,
        tile.destW,
        tile.destH
      );
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  }

  const mimeMap = {
    png: 'image/png',
    webp: 'image/webp',
    jpg: 'image/jpeg',
  };
  const targetMime = mimeMap[format] || 'image/png';
  const quality = format === 'png' ? undefined : 0.94;

  let outBlob = await new Promise((resolve) => finalCanvas.toBlob(resolve, targetMime, quality));
  if (!outBlob && format === 'png') {
    outBlob = await new Promise((resolve) => finalCanvas.toBlob(resolve, 'image/webp', 0.94));
  }
  if (!outBlob) {
    throw new Error('Could not encode final upscaled image.');
  }
  return outBlob;
}

/**
 * Upscales an image via /api/img-upscale (Cloudinary signed AI transform),
 * using single-pass mode for smaller images and automatic tiled mode for 2K-4K+ photos.
 */
export async function upscaleImage({
  source,
  scale = 4,
  enhance = false,
  format = 'png',
  preserveAlpha = false,
  onStatus,
  signal,
}) {
  onStatus?.('Preparing image...');
  const img = await loadSourceBitmap(source, signal);
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  const natW = img.naturalWidth || 1;
  const natH = img.naturalHeight || 1;
  const natPixels = natW * natH;

  const fingerprint = computeImageFingerprint(img);
  const cacheKey = await sha256Text(
    `${fingerprint}::scale=${scale}::enhance=${enhance}::format=${format}::alpha=${preserveAlpha}`
  );

  const cachedUrl = await getCachedBlobUrl(UPSCALE_CACHE_NAME, cacheKey);
  if (cachedUrl) {
    const cachedImg = await loadBitmap(cachedUrl);
    const cachedBlob = await fetch(cachedUrl).then((r) => r.blob());
    return {
      url: cachedUrl,
      originalWidth: natW,
      originalHeight: natH,
      upscaledWidth: cachedImg.naturalWidth,
      upscaledHeight: cachedImg.naturalHeight,
      sizeBytes: cachedBlob.size,
      wasPreScaled: false,
    };
  }

  let pending = inFlightUpscales.get(cacheKey);
  if (!pending) {
    pending = (async () => {
      const canSinglePass =
        Math.max(natW, natH) <= SINGLE_PASS_MAX_DIM && natPixels <= SINGLE_PASS_MAX_PIXELS;

      let blob;
      if (canSinglePass) {
        onStatus?.(`Upscaling image (${scale}× AI)...`);
        const singleDataUrl = buildCompactDataUrl(img, 0, 0, natW, natH, natW, natH, preserveAlpha);
        blob = await requestSingleUpscale({
          dataUrl: singleDataUrl,
          scale,
          enhance,
          format,
          signal,
        });
      } else {
        onStatus?.('Splitting large photo into HD tiles...');
        blob = await upscaleImageTiled({
          img,
          scale,
          enhance,
          format,
          preserveAlpha,
          onStatus,
          signal,
        });
      }

      await putCachedBlob(UPSCALE_CACHE_NAME, cacheKey, blob);
      return blob;
    })().finally(() => {
      inFlightUpscales.delete(cacheKey);
    });

    inFlightUpscales.set(cacheKey, pending);
  } else {
    onStatus?.(`Upscaling image (${scale}× AI)...`);
  }

  const outputBlob = await pending;
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const blobUrl = URL.createObjectURL(outputBlob);
  const outImg = await loadBitmap(blobUrl);

  return {
    url: blobUrl,
    originalWidth: natW,
    originalHeight: natH,
    upscaledWidth: outImg.naturalWidth,
    upscaledHeight: outImg.naturalHeight,
    sizeBytes: outputBlob.size,
    wasPreScaled: false,
  };
}

export function downloadUpscaledBlob(url, filename) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
