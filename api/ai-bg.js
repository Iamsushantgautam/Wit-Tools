/* global Buffer, process */
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const GEMINI_TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
const GEMINI_IMAGE_MODELS = ['gemini-2.5-flash-image', 'gemini-3.1-flash-image-preview'];

const ASPECT_DIMENSIONS = {
  '16:9': { width: 1280, height: 720 },
  '4:3': { width: 1024, height: 768 },
  '9:16': { width: 720, height: 1280 },
  '3:4': { width: 768, height: 1024 },
  '1:1': { width: 1024, height: 1024 },
};

let rasterModelsBlocked = false;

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

function normalizePromptResponse(rawText) {
  const cleanJson = rawText
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  const parsed = JSON.parse(cleanJson);

  const rawList = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.suggestions)
      ? parsed.suggestions
      : [];

  const suggestions = rawList
    .filter((item) => item && typeof item.prompt === 'string' && item.prompt.trim())
    .slice(0, 4)
    .map((item, idx) => ({
      label: (item.label || `Idea ${idx + 1}`).trim(),
      prompt: item.prompt.trim(),
    }));

  const bestPrompt =
    typeof parsed?.bestPrompt === 'string' && parsed.bestPrompt.trim()
      ? parsed.bestPrompt.trim()
      : suggestions[0]?.prompt || '';

  const subject =
    typeof parsed?.subject === 'string' && parsed.subject.trim()
      ? parsed.subject.trim()
      : '';

  return { subject, bestPrompt, suggestions };
}

function sanitizeAndPrepareSvg(rawText, width, height) {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:svg|xml|html)?/i, '')
    .replace(/```$/i, '')
    .trim();

  const match = cleaned.match(/<svg[\s\S]*<\/svg>/i);
  if (!match) {
    throw new Error('Could not generate a valid scene backdrop.');
  }

  let svg = match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|xlink:href)\s*=\s*["']https?:\/\/[^"']*["']/gi, '');

  if (!/xmlns\s*=/i.test(svg)) {
    svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/viewBox\s*=/i.test(svg)) {
    svg = svg.replace('<svg', `<svg viewBox="0 0 ${width} ${height}"`);
  }
  svg = svg.replace(/<svg([^>]*)>/i, (_, attrs) => {
    const stripped = attrs.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '');
    return `<svg${stripped} width="${width}" height="${height}">`;
  });
  return svg;
}

async function callGeminiTextModels(apiKey, body) {
  let lastError = null;
  for (const modelName of GEMINI_TEXT_MODELS) {
    const res = await fetch(`${GEMINI_API_BASE}/models/${modelName}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
    });

    const payload = await res.json().catch(() => null);
    if (res.ok) {
      const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
      lastError = new Error('AI service returned an empty response.');
      continue;
    }

    lastError = new Error(
      payload?.error?.message || `AI service request failed (HTTP ${res.status})`
    );
    if (res.status !== 503 && res.status !== 500 && res.status !== 429) {
      throw lastError;
    }
  }
  throw lastError || new Error('AI service request failed.');
}

async function handleSuggest(apiKey, { imageBase64, mimeType, userHint = '' }) {
  const hintClause = userHint.trim()
    ? `User mood/direction to incorporate: "${userHint.trim()}". `
    : '';

  const instruction =
    `Look at this foreground subject/product. ${hintClause}` +
    'Suggest realistic, aesthetically matching background scene prompts (lighting, surface, camera angle, depth of field) so the subject looks naturally photographed there. ' +
    'Return 4 distinct background ideas: each with a concise 1-3 word "label" and a vivid 10-18 word "prompt" describing ONLY the background setting (never alter the subject). Also include "subject" (2-4 word description) and "bestPrompt" (the single best background prompt).';

  const parts =
    imageBase64 && mimeType
      ? [{ inline_data: { mime_type: mimeType, data: imageBase64 } }, { text: instruction }]
      : [{ text: instruction }];

  const rawText = await callGeminiTextModels(apiKey, {
    contents: [{ parts }],
    generationConfig: {
      temperature: 0.75,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          subject: { type: 'STRING' },
          bestPrompt: { type: 'STRING' },
          suggestions: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                label: { type: 'STRING' },
                prompt: { type: 'STRING' },
              },
              required: ['label', 'prompt'],
            },
          },
        },
        required: ['subject', 'bestPrompt', 'suggestions'],
      },
    },
  });

  const normalized = normalizePromptResponse(rawText);
  if (!normalized.suggestions.length) {
    throw new Error('No prompt suggestions returned for this image.');
  }
  return normalized;
}

async function handleGenerate(apiKey, { prompt, aspectRatio = '1:1' }) {
  const cleanPrompt = prompt?.trim();
  if (!cleanPrompt) {
    throw new Error('Please enter a prompt to generate a background image.');
  }

  if (!rasterModelsBlocked) {
    const fullPrompt =
      `Generate a realistic, empty background scene photograph only (no people, no cars, no central foreground object, ${aspectRatio} composition): ${cleanPrompt}`;

    for (const modelName of GEMINI_IMAGE_MODELS) {
      const res = await fetch(`${GEMINI_API_BASE}/models/${modelName}:generateContent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: fullPrompt }] }],
          generationConfig: {
            responseModalities: ['IMAGE'],
          },
        }),
      });

      const payload = await res.json().catch(() => null);
      if (res.ok) {
        const parts = payload?.candidates?.[0]?.content?.parts || [];
        const imagePart = parts.find((p) => p?.inlineData?.data || p?.inline_data?.data);
        const inline = imagePart?.inlineData || imagePart?.inline_data;
        if (inline?.data) {
          return {
            type: 'image',
            base64: inline.data,
            mimeType: inline.mimeType || inline.mime_type || 'image/png',
          };
        }
        continue;
      }

      const apiMsg = payload?.error?.message || '';
      if (res.status === 429 && /limit:\s*0|FreeTier/i.test(apiMsg)) {
        rasterModelsBlocked = true;
        break;
      }
    }
  }

  const { width, height } = ASPECT_DIMENSIONS[aspectRatio] || ASPECT_DIMENSIONS['1:1'];
  const svgInstruction =
    `Return ONLY raw valid SVG markup (no markdown code fences, no explanation) with viewBox="0 0 ${width} ${height}" and xmlns="http://www.w3.org/2000/svg". ` +
    'Do not include any <text>, <script>, <foreignObject>, or external image URLs. ' +
    'Create a rich, layered, photorealistic-style atmospheric studio or environment backdrop using multi-stop <linearGradient>/<radialGradient>, <feGaussianBlur> depth bokeh, lighting rays, horizon/ground perspective surface, and subtle surface reflections matching this background description: ' +
    `"${cleanPrompt}"`;

  const rawSvgText = await callGeminiTextModels(apiKey, {
    contents: [{ parts: [{ text: svgInstruction }] }],
    generationConfig: { temperature: 0.7 },
  });

  const svg = sanitizeAndPrepareSvg(rawSvgText, width, height);
  return { type: 'svg', svg, width, height };
}

/**
 * Shared Node request handler used by both Vercel serverless and Vite dev server
 * so GEMINI_API_KEY stays strictly server-side and never appears in browser DevTools.
 */
export async function handleAiBgRequest(req, res, explicitKey) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const apiKey = explicitKey || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    sendJson(res, 500, { error: 'Server AI key is not configured.' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    if (body?.action === 'suggest') {
      const result = await handleSuggest(apiKey, body);
      sendJson(res, 200, result);
      return;
    }
    if (body?.action === 'generate') {
      const result = await handleGenerate(apiKey, body);
      sendJson(res, 200, result);
      return;
    }
    sendJson(res, 400, { error: 'Unsupported action.' });
  } catch (err) {
    sendJson(res, 502, { error: err?.message || 'AI background request failed.' });
  }
}

export default async function handler(req, res) {
  return handleAiBgRequest(req, res);
}
