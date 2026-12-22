/* global Buffer, process */
import crypto from 'node:crypto';

const ALLOWED_FORMATS = new Set(['png', 'jpg', 'webp']);

function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

function buildUpscaleTransform({ scale, enhance, format, origW, origH }) {
  const parts = ['e_upscale'];
  if (scale === 2 && origW > 0 && origH > 0) {
    parts.push(`c_scale,w_${origW * 2},h_${origH * 2}`);
  }
  if (enhance) {
    parts.push('e_improve');
  }
  const safeFormat = ALLOWED_FORMATS.has(format) ? format : 'png';
  parts.push(safeFormat === 'png' ? 'f_png' : `f_${safeFormat},q_95`);
  return { transform: parts.join('/'), ext: safeFormat };
}

/**
 * Signed Cloudinary AI upscale handler (runs in both Vercel serverless and Vite dev).
 * Keeps API keys and secrets strictly server-side.
 */
export async function handleImgUpscaleRequest(req, res, explicitCreds) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const cloudName =
    explicitCreds?.cloudName ||
    process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey =
    explicitCreds?.apiKey ||
    process.env.CLOUDINARY_API_KEY;
  const apiSecret =
    explicitCreds?.apiSecret ||
    process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    sendJson(res, 500, { error: 'Server image upscaler credentials are not configured.' });
    return;
  }

  try {
    const { imageDataUrl, scale = 4, enhance = false, format = 'png' } =
      await readJsonBody(req);

    if (!imageDataUrl || typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      sendJson(res, 400, { error: 'Valid image data is required.' });
      return;
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'wit-upscale';
    const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto
      .createHash('sha1')
      .update(signaturePayload)
      .digest('hex');

    const formData = new FormData();
    formData.append('file', imageDataUrl);
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('folder', folder);
    formData.append('signature', signature);

    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    const uploadData = await uploadRes.json().catch(() => null);
    if (!uploadRes.ok || !uploadData?.public_id) {
      const msg =
        uploadData?.error?.message || `Upload failed (HTTP ${uploadRes.status}).`;
      sendJson(res, uploadRes.status >= 400 ? uploadRes.status : 502, { error: msg });
      return;
    }

    const origW = Number(uploadData.width) || 0;
    const origH = Number(uploadData.height) || 0;
    const { transform, ext } = buildUpscaleTransform({
      scale: scale === 2 ? 2 : 4,
      enhance: Boolean(enhance),
      format,
      origW,
      origH,
    });

    const versionSegment = uploadData.version ? `v${uploadData.version}/` : '';
    const upscaledUrl = `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/${transform}/${versionSegment}${uploadData.public_id}.${ext}`;

    sendJson(res, 200, {
      upscaledUrl,
      originalWidth: origW,
      originalHeight: origH,
      format: ext,
    });
  } catch (err) {
    sendJson(res, 502, {
      error: err?.message || 'Image upscale request failed.',
    });
  }
}

export default async function handler(req, res) {
  return handleImgUpscaleRequest(req, res);
}
