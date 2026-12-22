import {
  getCachedBlobUrl,
  putCachedBlob,
  readJsonLru,
  writeJsonLru,
  sha256Text,
} from '../BgRemover/studioCache';

const IMG_GENERATE_ENDPOINT = '/api/img-generate';
const IMG_GEN_CACHE_NAME = 'wit-imggen-v2';
const IMG_GEN_META_BUCKET = 'imggen-meta-v2';

const inFlightRequests = new Map();

function loadBitmap(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = src;
  });
}

export async function fileToCompactReference(file, maxDim = 768) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadBitmap(objectUrl);
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    return {
      mimeType: 'image/jpeg',
      base64: dataUrl.slice(dataUrl.indexOf(',') + 1),
      previewUrl: dataUrl,
      name: file.name || 'reference.jpg',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function base64ToBlob(base64Data, mimeType = 'image/png') {
  const binary = atob(base64Data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

async function svgToPngBlob(svgMarkup, width, height) {
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);
  try {
    const img = await loadBitmap(svgUrl);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!pngBlob) {
      throw new Error('Could not render generated image.');
    }
    return pngBlob;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

async function postImgGenerate(body, signal) {
  const res = await fetch(IMG_GENERATE_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(payload?.error || `Generation failed (HTTP ${res.status}).`);
  }
  return payload;
}

export async function enhanceCreativeBrief({
  prompt,
  style = 'auto',
  aspectRatio = 'auto',
  workflow = '',
  reference,
  signal,
}) {
  return postImgGenerate(
    {
      action: 'enhance',
      prompt,
      style,
      aspectRatio,
      workflow,
      referenceImageBase64: reference?.base64 || null,
      referenceMimeType: reference?.mimeType || null,
    },
    signal
  );
}

export async function generateCreativeImage({
  prompt,
  aspectRatio = 'auto',
  style = 'auto',
  workflow = '',
  reference,
  seed,
  bypassCache = false,
  signal,
}) {
  const refSig = reference?.base64
    ? `${reference.base64.slice(0, 128)}:${reference.base64.length}`
    : 'none';
  const cacheHash = await sha256Text(
    `${prompt.trim().toLowerCase()}::${aspectRatio}::${style}::${workflow}::${refSig}::${seed ?? 'default'}`
  );

  if (!bypassCache) {
    const cachedMeta = readJsonLru(IMG_GEN_META_BUCKET, cacheHash);
    const cachedUrl = await getCachedBlobUrl(IMG_GEN_CACHE_NAME, cacheHash);
    if (cachedUrl && cachedMeta) {
      return {
        ...cachedMeta,
        imageUrl: cachedUrl,
        fromCache: true,
      };
    }
  }

  let pending = !bypassCache ? inFlightRequests.get(cacheHash) : null;
  if (!pending) {
    pending = postImgGenerate(
      {
        action: 'generate',
        prompt,
        aspectRatio,
        style,
        workflow,
        referenceImageBase64: reference?.base64 || null,
        referenceMimeType: reference?.mimeType || null,
        seed,
      },
      signal
    )
      .then(async (payload) => {
        let blob =
          payload.type === 'image' && payload.base64
            ? base64ToBlob(payload.base64, payload.mimeType || 'image/png')
            : await svgToPngBlob(payload.svg, payload.width || 1024, payload.height || 1024);

        if (payload.type === 'image' && payload.cropRatio && payload.cropRatio < 1) {
          const rawUrl = URL.createObjectURL(blob);
          try {
            const img = await loadBitmap(rawUrl);
            const targetW = payload.width || img.naturalWidth || 1024;
            const targetH = payload.height || Math.round((img.naturalHeight || 1024) * payload.cropRatio);
            const keepSrcH = Math.max(1, Math.round((img.naturalHeight || targetH) * payload.cropRatio));

            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(
              img,
              0,
              0,
              img.naturalWidth || targetW,
              keepSrcH,
              0,
              0,
              targetW,
              targetH
            );
            const cleanBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
            if (cleanBlob) blob = cleanBlob;
          } finally {
            URL.revokeObjectURL(rawUrl);
          }
        }

        const meta = {
          title: payload.title || 'AI Creation',
          enhancedPrompt: payload.enhancedPrompt || prompt,
          aspectRatio: payload.aspectRatio || aspectRatio,
          width: payload.width || 1024,
          height: payload.height || 1024,
          provider: payload.provider || 'studio',
          model: payload.model || 'AI Studio',
          svgMarkup: payload.type === 'svg' ? payload.svg : null,
        };

        await putCachedBlob(IMG_GEN_CACHE_NAME, cacheHash, blob);
        writeJsonLru(IMG_GEN_META_BUCKET, cacheHash, meta);

        return {
          ...meta,
          imageUrl: URL.createObjectURL(blob),
          fromCache: false,
        };
      })
      .finally(() => {
        inFlightRequests.delete(cacheHash);
      });

    if (!bypassCache) {
      inFlightRequests.set(cacheHash, pending);
    }
  }

  return pending;
}

export async function downloadGeneratedImage({ imageUrl, svgMarkup, format = 'png', filename = 'wit-creation' }) {
  const safeBase =
    filename.trim().replace(/[<>:"/\\|?*]+/g, '-').replace(/^-+|-+$/g, '') || 'wit-creation';

  if (format === 'svg' && svgMarkup) {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeBase}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  const img = await loadBitmap(imageUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || 1024;
  canvas.height = img.naturalHeight || 1024;
  const ctx = canvas.getContext('2d');
  if (format === 'jpg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const mimeMap = {
    png: 'image/png',
    webp: 'image/webp',
    jpg: 'image/jpeg',
  };
  const targetMime = mimeMap[format] || 'image/png';
  const quality = format === 'png' ? undefined : 0.95;

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, targetMime, quality));
  if (!blob) return;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeBase}.${format}`;
  a.click();
  URL.revokeObjectURL(url);
}
