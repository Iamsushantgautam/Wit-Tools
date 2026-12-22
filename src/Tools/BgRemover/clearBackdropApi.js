import {
  getCachedBlobUrl,
  putCachedBlob,
  sha256Blob,
  sha256Text,
} from './studioCache';

const BG_REMOVE_ENDPOINT = '/api/bg-remove';
const CLOUDINARY_BG_REMOVE_ENDPOINT = '/api/cloudinary-bg-remove';
const CUTOUT_CACHE_NAME = 'wit-bgr-cutouts-v1';
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB API cap
const MAX_ALT_MODEL_DIM = 1920;

const inFlightCutouts = new Map();

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/heic': 'heic',
  'image/heif': 'heic',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/tiff': 'tiff',
};

const VALID_EXT_RE = /\.(jpe?g|png|webp|heic|heif|avif|gif|bmp|tiff?)$/i;

async function sniffImageExtension(blob) {
  const fromMime = MIME_TO_EXT[(blob.type || '').toLowerCase()];
  if (fromMime) return fromMime;

  try {
    const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
    if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return 'jpg';
    if (header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47) {
      return 'png';
    }
    if (
      header[0] === 0x52 &&
      header[1] === 0x49 &&
      header[2] === 0x46 &&
      header[3] === 0x46 &&
      header[8] === 0x57 &&
      header[9] === 0x45 &&
      header[10] === 0x42 &&
      header[11] === 0x50
    ) {
      return 'webp';
    }
    if (header[0] === 0x47 && header[1] === 0x49 && header[2] === 0x46) return 'gif';
  } catch {
    // Fall back to default extension below
  }
  return 'jpg';
}

async function ensureUploadFilename(rawName, blob) {
  const trimmed = (rawName || 'image').trim().replace(/\.+$/, '');
  if (VALID_EXT_RE.test(trimmed)) {
    return trimmed;
  }
  const ext = await sniffImageExtension(blob);
  const safeBase = trimmed || 'image';
  return `${safeBase}.${ext}`;
}

async function resolveImageBlob(source, signal) {
  if (source.file) {
    if (source.file.size > MAX_UPLOAD_BYTES) {
      throw new Error('Image exceeds the 15 MB upload limit. Please use a smaller file.');
    }
    return {
      blob: source.file,
      filename: await ensureUploadFilename(source.name || source.file.name, source.file),
    };
  }

  let fetchRes;
  try {
    fetchRes = await fetch(source.previewUrl, { cache: 'force-cache', signal });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error(
      'Could not load image from this URL due to site restrictions. Try downloading and uploading the file.'
    );
  }

  if (!fetchRes.ok) {
    throw new Error(`Could not fetch source image (HTTP ${fetchRes.status}).`);
  }

  const blob = await fetchRes.blob();
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error('Remote image exceeds the 15 MB upload limit.');
  }

  return {
    blob,
    filename: await ensureUploadFilename(source.name, blob),
  };
}

async function extractErrorMessage(res) {
  const text = await res.text().catch(() => '');
  if (text) {
    try {
      const parsed = JSON.parse(text);
      const msg = parsed?.message || parsed?.error || parsed?.detail;
      if (msg) return String(msg);
    } catch {
      return text.slice(0, 160);
    }
  }
  if (res.status === 413) return 'File exceeds 15 MB size limit.';
  if (res.status === 415) return 'Unsupported image format. Use JPG, PNG, WebP, HEIC, or AVIF.';
  if (res.status === 422) return 'Could not decode image file.';
  if (res.status === 429) return 'Rate limit reached. Please wait a bit before trying again.';
  if (res.status === 401 || res.status === 403) return 'Invalid or inactive API key.';
  return `Background removal failed (HTTP ${res.status}).`;
}

/**
 * Removes an image background via /api/bg-remove with persistent browser Cache API
 * and in-flight request deduplication so identical images/reloads cost 0 extra calls.
 */
export async function removeImageBackground({ source, onStatus, signal }) {
  const urlCacheKey =
    !source.file && source.previewUrl
      ? `url:${await sha256Text(source.previewUrl)}`
      : null;

  if (urlCacheKey) {
    const cachedUrl = await getCachedBlobUrl(CUTOUT_CACHE_NAME, urlCacheKey);
    if (cachedUrl) return cachedUrl;
  }

  onStatus?.('Preparing image...');
  const { blob, filename } = await resolveImageBlob(source, signal);
  const bytesCacheKey = `bytes:${await sha256Blob(blob)}`;

  const cachedByBytes = await getCachedBlobUrl(CUTOUT_CACHE_NAME, bytesCacheKey);
  if (cachedByBytes) {
    return cachedByBytes;
  }

  const dedupeKey = urlCacheKey || bytesCacheKey;
  let pendingPromise = inFlightCutouts.get(dedupeKey);
  if (!pendingPromise) {
    pendingPromise = (async () => {
      const formData = new FormData();
      formData.append('image', blob, filename);

      const res = await fetch(BG_REMOVE_ENDPOINT, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error(await extractErrorMessage(res));
      }

      const resultBlob = await res.blob();
      if (!resultBlob || resultBlob.size === 0) {
        throw new Error('Empty response received from background removal service.');
      }

      await putCachedBlob(CUTOUT_CACHE_NAME, bytesCacheKey, resultBlob);
      if (urlCacheKey) {
        await putCachedBlob(CUTOUT_CACHE_NAME, urlCacheKey, resultBlob);
      }
      return resultBlob;
    })().finally(() => {
      inFlightCutouts.delete(dedupeKey);
    });
    inFlightCutouts.set(dedupeKey, pendingPromise);
  }

  onStatus?.('Removing background...');
  const resultBlob = await pendingPromise;
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  return URL.createObjectURL(resultBlob);
}

async function blobToCompactDataUrl(blob, maxDim = MAX_ALT_MODEL_DIM) {
  const srcUrl = URL.createObjectURL(blob);
  try {
    const img = await loadImageElement(srcUrl);
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.92);
  } finally {
    URL.revokeObjectURL(srcUrl);
  }
}

/**
 * Secondary background removal model backed by server-side Cloudinary AI.
 */
export async function removeImageBackgroundWithCloudinary({ source, onStatus, signal }) {
  const urlCacheKey =
    !source.file && source.previewUrl
      ? `cld-url:${await sha256Text(source.previewUrl)}`
      : null;

  if (urlCacheKey) {
    const cachedUrl = await getCachedBlobUrl(CUTOUT_CACHE_NAME, urlCacheKey);
    if (cachedUrl) return cachedUrl;
  }

  onStatus?.('Preparing image for alternate model...');
  const { blob } = await resolveImageBlob(source, signal);
  const bytesCacheKey = `cld-bytes:${await sha256Blob(blob)}`;

  const cachedByBytes = await getCachedBlobUrl(CUTOUT_CACHE_NAME, bytesCacheKey);
  if (cachedByBytes) {
    return cachedByBytes;
  }

  const dedupeKey = urlCacheKey || bytesCacheKey;
  let pendingPromise = inFlightCutouts.get(dedupeKey);
  if (!pendingPromise) {
    pendingPromise = (async () => {
      const imageDataUrl = await blobToCompactDataUrl(blob);
      const res = await fetch(CLOUDINARY_BG_REMOVE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl }),
        signal,
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.imageDataUrl) {
        throw new Error(
          payload?.error || `Alternate model failed (HTTP ${res.status}).`
        );
      }

      const resultBlob = await fetch(payload.imageDataUrl).then((r) => r.blob());
      if (!resultBlob || resultBlob.size === 0) {
        throw new Error('Empty response received from alternate model.');
      }

      await putCachedBlob(CUTOUT_CACHE_NAME, bytesCacheKey, resultBlob);
      if (urlCacheKey) {
        await putCachedBlob(CUTOUT_CACHE_NAME, urlCacheKey, resultBlob);
      }
      return resultBlob;
    })().finally(() => {
      inFlightCutouts.delete(dedupeKey);
    });
    inFlightCutouts.set(dedupeKey, pendingPromise);
  }

  onStatus?.('Removing background with alternate model...');
  const resultBlob = await pendingPromise;
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  return URL.createObjectURL(resultBlob);
}

function triggerBlobDownload(blob, filename) {
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('blob:') && !src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image for download.'));
    img.src = src;
  });
}

function drawCoverImage(ctx, img, targetW, targetH) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = targetW / targetH;
  let drawW = targetW;
  let drawH = targetH;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > targetRatio) {
    drawW = targetH * imgRatio;
    offsetX = (targetW - drawW) / 2;
  } else {
    drawH = targetW / imgRatio;
    offsetY = (targetH - drawH) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

/**
 * Downloads the raw cutout when transparent, or composites solid color / custom image first.
 */
export async function composeAndDownloadImage({ cutoutUrl, backdrop, filename }) {
  if (!backdrop || backdrop.type === 'transparent') {
    const res = await fetch(cutoutUrl);
    if (!res.ok) throw new Error('Download failed.');
    const blob = await res.blob();
    triggerBlobDownload(blob, filename);
    return;
  }

  const cutoutImg = await loadImageElement(cutoutUrl);
  const width = cutoutImg.naturalWidth || 1024;
  const height = cutoutImg.naturalHeight || 1024;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (backdrop.type === 'color') {
    ctx.fillStyle = backdrop.color;
    ctx.fillRect(0, 0, width, height);
  } else if (backdrop.type === 'image' && backdrop.url) {
    const bgImg = await loadImageElement(backdrop.url);
    drawCoverImage(ctx, bgImg, width, height);
  }

  ctx.drawImage(cutoutImg, 0, 0, width, height);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) {
    throw new Error('Could not export composited PNG.');
  }
  triggerBlobDownload(blob, filename);
}
