import {
  getCachedBlobUrl,
  putCachedBlob,
  readJsonLru,
  writeJsonLru,
  sha256Text,
} from './studioCache';

const AI_BG_ENDPOINT = '/api/ai-bg';
const AI_BG_CACHE_NAME = 'wit-bgr-aibg-v1';
const PROMPT_STORAGE_BUCKET = 'prompts-v1';

const inFlightSuggests = new Map();
const inFlightGenerates = new Map();

function loadBitmapImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('blob:') && !src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = src;
  });
}

async function imageUrlToCompactBase64(src, maxDim = 768) {
  const img = await loadBitmapImage(src);
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const width = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
  const height = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  return {
    mimeType: 'image/jpeg',
    data: dataUrl.slice(dataUrl.indexOf(',') + 1),
  };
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
    const img = await loadBitmapImage(svgUrl);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!pngBlob) {
      throw new Error('Could not render background image.');
    }
    return pngBlob;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

async function postAiBg(body, signal) {
  const res = await fetch(AI_BG_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(payload?.error || `AI request failed (HTTP ${res.status}).`);
  }
  return payload;
}

/**
 * Generates 4 subject-matched background prompts via /api/ai-bg, cached persistently
 * per image/URL so reloads and repeat selections make 0 duplicate API calls.
 */
export async function suggestBackgroundPrompts({
  previewUrl,
  resultUrl,
  userHint = '',
  bypassCache = false,
  signal,
}) {
  const cleanHint = userHint.trim();
  const isRemoteUrl = /^https?:\/\//i.test(previewUrl || '');
  const urlKey = isRemoteUrl
    ? await sha256Text(`url:${previewUrl}::${cleanHint.toLowerCase()}`)
    : null;

  if (!bypassCache && urlKey) {
    const cached = readJsonLru(PROMPT_STORAGE_BUCKET, urlKey);
    if (cached?.suggestions?.length) {
      return cached;
    }
  }

  let inlineImage = null;
  for (const src of [resultUrl, previewUrl].filter(Boolean)) {
    try {
      inlineImage = await imageUrlToCompactBase64(src);
      break;
    } catch {
      // Try next URL if CORS blocks one source
    }
  }

  const imageKey = inlineImage?.data
    ? await sha256Text(`img:${inlineImage.data.slice(0, 4096)}:${inlineImage.data.length}::${cleanHint.toLowerCase()}`)
    : urlKey || (await sha256Text(`hint:${cleanHint.toLowerCase()}`));

  if (!bypassCache) {
    const cached = readJsonLru(PROMPT_STORAGE_BUCKET, imageKey);
    if (cached?.suggestions?.length) {
      if (urlKey) writeJsonLru(PROMPT_STORAGE_BUCKET, urlKey, cached);
      return cached;
    }
  }

  const dedupeKey = `${bypassCache ? 'fresh:' : ''}${urlKey || imageKey}`;
  let pending = inFlightSuggests.get(dedupeKey);
  if (!pending) {
    pending = postAiBg({
      action: 'suggest',
      imageBase64: inlineImage?.data || null,
      mimeType: inlineImage?.mimeType || null,
      userHint: cleanHint,
    })
      .then((result) => {
        writeJsonLru(PROMPT_STORAGE_BUCKET, imageKey, result);
        if (urlKey) writeJsonLru(PROMPT_STORAGE_BUCKET, urlKey, result);
        return result;
      })
      .finally(() => {
        inFlightSuggests.delete(dedupeKey);
      });
    inFlightSuggests.set(dedupeKey, pending);
  }

  const result = await pending;
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  return result;
}

/**
 * Requests a background scene via /api/ai-bg, cached persistently in Cache API
 * by prompt + aspect ratio so repeat prompts make 0 duplicate API calls.
 */
export async function generateBackgroundImageWithGoogle({
  prompt,
  aspectRatio = '1:1',
  signal,
}) {
  const cleanPrompt = prompt?.trim();
  if (!cleanPrompt) {
    throw new Error('Please enter a prompt to generate a background image.');
  }

  const cacheKey = await sha256Text(`${aspectRatio}::${cleanPrompt.toLowerCase()}`);
  const cachedUrl = await getCachedBlobUrl(AI_BG_CACHE_NAME, cacheKey);
  if (cachedUrl) {
    return { url: cachedUrl };
  }

  let pending = inFlightGenerates.get(cacheKey);
  if (!pending) {
    pending = (async () => {
      const data = await postAiBg({
        action: 'generate',
        prompt: cleanPrompt,
        aspectRatio,
      });

      let outputBlob = null;
      if (data?.type === 'image' && data.base64) {
        outputBlob = base64ToBlob(data.base64, data.mimeType || 'image/png');
      } else if (data?.type === 'svg' && data.svg) {
        outputBlob = await svgToPngBlob(data.svg, data.width || 1024, data.height || 1024);
      } else {
        throw new Error('Unexpected response from background generator.');
      }

      await putCachedBlob(AI_BG_CACHE_NAME, cacheKey, outputBlob);
      return outputBlob;
    })().finally(() => {
      inFlightGenerates.delete(cacheKey);
    });
    inFlightGenerates.set(cacheKey, pending);
  }

  const blob = await pending;
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  return { url: URL.createObjectURL(blob) };
}
