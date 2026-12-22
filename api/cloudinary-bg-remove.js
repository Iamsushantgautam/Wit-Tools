/* global Buffer, process */
import crypto from 'node:crypto';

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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Signed Cloudinary AI background removal handler (secondary model for BgRemover).
 * Runs in both Vercel Serverless Functions and Vite Dev Server middleware.
 */
export async function handleCloudinaryBgRemoveRequest(req, res, explicitCreds) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const cloudName = explicitCreds?.cloudName || process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = explicitCreds?.apiKey || process.env.CLOUDINARY_API_KEY;
  const apiSecret = explicitCreds?.apiSecret || process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    sendJson(res, 500, { error: 'Secondary background removal credentials are not configured.' });
    return;
  }

  try {
    const { imageDataUrl } = await readJsonBody(req);
    if (!imageDataUrl || typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      sendJson(res, 400, { error: 'Valid image data is required.' });
      return;
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'wit-bg-remove';
    const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(signaturePayload).digest('hex');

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
      const msg = uploadData?.error?.message || `Upload failed (HTTP ${uploadRes.status}).`;
      sendJson(res, uploadRes.status >= 400 ? uploadRes.status : 502, { error: msg });
      return;
    }

    const versionSegment = uploadData.version ? `v${uploadData.version}/` : '';
    const cutoutUrl = `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/e_background_removal/f_png/${versionSegment}${uploadData.public_id}.png`;

    let cutoutRes = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      cutoutRes = await fetch(cutoutUrl);
      if (cutoutRes.ok) break;
      // Cloudinary returns 423 while e_background_removal finishes asynchronous processing
      if (cutoutRes.status === 423 && attempt < 4) {
        await sleep(1400);
        continue;
      }
      break;
    }

    if (!cutoutRes?.ok) {
      const cldErr = cutoutRes?.headers?.get('x-cld-error') || '';
      sendJson(res, cutoutRes?.status >= 400 ? cutoutRes.status : 502, {
        error: cldErr || `Secondary background removal failed (HTTP ${cutoutRes?.status || 502}).`,
      });
      return;
    }

    const buf = Buffer.from(await cutoutRes.arrayBuffer());
    if (!buf.byteLength) {
      sendJson(res, 502, { error: 'Secondary model returned an empty image.' });
      return;
    }

    sendJson(res, 200, {
      imageDataUrl: `data:image/png;base64,${buf.toString('base64')}`,
    });
  } catch (err) {
    sendJson(res, 502, { error: err?.message || 'Secondary background removal failed.' });
  }
}

export default async function handler(req, res) {
  return handleCloudinaryBgRemoveRequest(req, res);
}
