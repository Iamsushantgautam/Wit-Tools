/* global Buffer, process */
export const config = {
  api: {
    bodyParser: false,
  },
};

/**
 * Server-side proxy for background removal uploads so CLEARBACKDROP_API_KEY
 * never leaves the server or appears in browser Network requests.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const apiKey =
    process.env.CLEARBACKDROP_API_KEY || process.env.VITE_CLEARBACKDROP_API_KEY;
  if (!apiKey) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Server background removal key is not configured.' }));
    return;
  }

  try {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    const bodyBuffer = Buffer.concat(chunks);

    const headers = {
      'Content-Length': String(bodyBuffer.length),
      'X-API-Key': String(apiKey),
    };
    if (req.headers['content-type']) {
      headers['Content-Type'] = req.headers['content-type'];
    }

    const upstreamRes = await fetch('https://clearbackdrop.com/api/v1/remove-background', {
      method: 'POST',
      headers,
      body: bodyBuffer,
    });

    const responseBuffer = Buffer.from(await upstreamRes.arrayBuffer());
    res.statusCode = upstreamRes.status;
    res.setHeader(
      'Content-Type',
      upstreamRes.headers.get('content-type') || 'application/octet-stream'
    );
    res.end(responseBuffer);
  } catch (err) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err?.message || 'Background removal request failed.' }));
  }
}
