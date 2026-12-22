/* global Buffer, process */
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const GEMINI_TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
const GEMINI_IMAGE_MODELS = ['gemini-2.5-flash-image', 'gemini-3.1-flash-image-preview'];

const ASPECT_DIMENSIONS = {
  auto: { width: 1024, height: 1024, ratio: '1:1' },
  '1:1': { width: 1024, height: 1024, ratio: '1:1' },
  '16:9': { width: 1280, height: 720, ratio: '16:9' },
  '9:16': { width: 720, height: 1280, ratio: '9:16' },
  '4:3': { width: 1024, height: 768, ratio: '4:3' },
  '3:4': { width: 768, height: 1024, ratio: '3:4' },
};

const STYLE_HINTS = {
  auto: 'crisp studio-grade composition, balanced natural lighting, high visual clarity',
  photorealistic: 'photorealistic photography, 85mm lens, shallow depth of field, natural skin and material textures, realistic lighting',
  'ad-creative': 'high-converting modern commercial advertisement creative, bold focal subject, studio product lighting, editorial layout',
  'product-studio': 'clean commercial product photography on sculptural studio plinth, soft diffused rim lighting, crisp reflections',
  '3d-render': 'stylized high-detail 3D Octane render, smooth subsurface materials, global illumination, clean studio depth',
  'vector-art': 'clean contemporary vector illustration, layered geometric shapes, harmonious color gradients, crisp minimalist forms',
};

let geminiRasterBlocked = false;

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

function sanitizeSvg(rawText, width, height) {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:svg|xml|html)?/i, '')
    .replace(/```$/i, '')
    .trim();

  const match = cleaned.match(/<svg[\s\S]*<\/svg>/i);
  if (!match) {
    throw new Error('Could not build visual output from this prompt.');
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

async function callGeminiText(apiKey, body) {
  let lastError = null;
  for (const model of GEMINI_TEXT_MODELS) {
    const res = await fetch(`${GEMINI_API_BASE}/models/${model}:generateContent`, {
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

async function enhancePromptWithGemini(apiKey, {
  prompt,
  style = 'auto',
  workflow = '',
  referenceImageBase64 = null,
  referenceMimeType = null,
}) {
  const styleDesc = STYLE_HINTS[style] || STYLE_HINTS.auto;
  const workflowNote = workflow ? `Workflow preset: "${workflow}". ` : '';
  const refNote = referenceImageBase64
    ? 'A reference image is attached; inspect its subject, palette, materials, and lighting and weave them seamlessly into the enhanced prompt. '
    : '';

  const instruction =
    `You are an art director for an AI creative studio. ${workflowNote}${refNote}` +
    `Take the user's brief: "${prompt.trim()}" and apply style guidance: "${styleDesc}". ` +
    'Return clean JSON with: "title" (3-6 words naming the creation) and "enhancedPrompt" (one vivid, cohesive 22-45 word image generation prompt describing subject, composition, lighting, colors, and mood—no buzzwords like 8k or masterpiece).';

  const parts =
    referenceImageBase64 && referenceMimeType
      ? [{ inline_data: { mime_type: referenceMimeType, data: referenceImageBase64 } }, { text: instruction }]
      : [{ text: instruction }];

  const rawText = await callGeminiText(apiKey, {
    contents: [{ parts }],
    generationConfig: {
      temperature: 0.7,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          enhancedPrompt: { type: 'STRING' },
        },
        required: ['title', 'enhancedPrompt'],
      },
    },
  });

  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned);
  return {
    title: (parsed?.title || 'AI Creation').trim(),
    enhancedPrompt: (parsed?.enhancedPrompt || prompt).trim(),
  };
}

async function tryGeminiRaster(apiKey, { prompt, ratio, referenceImageBase64, referenceMimeType }) {
  if (geminiRasterBlocked || !apiKey) return null;

  const fullPrompt = `${prompt} (Composition aspect ratio ${ratio})`;
  const parts =
    referenceImageBase64 && referenceMimeType
      ? [{ inline_data: { mime_type: referenceMimeType, data: referenceImageBase64 } }, { text: fullPrompt }]
      : [{ text: fullPrompt }];

  for (const modelName of GEMINI_IMAGE_MODELS) {
    try {
      const res = await fetch(`${GEMINI_API_BASE}/models/${modelName}:generateContent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseModalities: ['IMAGE'],
          },
        }),
      });

      const payload = await res.json().catch(() => null);
      if (res.ok) {
        const resParts = payload?.candidates?.[0]?.content?.parts || [];
        const imagePart = resParts.find((p) => p?.inlineData?.data || p?.inline_data?.data);
        const inline = imagePart?.inlineData || imagePart?.inline_data;
        if (inline?.data) {
          return {
            type: 'image',
            base64: inline.data,
            mimeType: inline.mimeType || inline.mime_type || 'image/png',
            provider: 'gemini-image',
            model: modelName.includes('3.1') ? 'Gemini 3.1 Flash Image' : 'Gemini 2.5 Flash Image',
          };
        }
        continue;
      }

      const apiMsg = payload?.error?.message || '';
      if (res.status === 429 && /limit:\s*0|FreeTier/i.test(apiMsg)) {
        geminiRasterBlocked = true;
        break;
      }
    } catch {
      // Try next engine gracefully
    }
  }

  return null;
}

async function tryPollinationsRaster({ prompt, width, height, seed }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22000);
  try {
    const safeSeed = Number.isFinite(seed) ? seed : Math.floor(Math.random() * 999999);
    // Request extra vertical headroom and trim the bottom strip client-side so no corner badge remains.
    const extraBottomPx = Math.max(112, Math.round(height * 0.14));
    const reqHeight = height + extraBottomPx;
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${reqHeight}&seed=${safeSeed}&nologo=true&model=flux`;
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'image/*',
      },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return null;

    const arrayBuf = await res.arrayBuffer();
    if (!arrayBuf || arrayBuf.byteLength < 2048) return null;

    return {
      type: 'image',
      base64: Buffer.from(arrayBuf).toString('base64'),
      mimeType: contentType.split(';')[0] || 'image/jpeg',
      provider: 'flux',
      model: 'Flux',
      cropRatio: height / reqHeight,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function generateVectorWithGemini(apiKey, { prompt, width, height }) {
  if (!apiKey) {
    throw new Error('Server AI key is not configured.');
  }

  const svgInstruction =
    `Return ONLY raw valid SVG markup (no markdown fences, no prose) with viewBox="0 0 ${width} ${height}" and xmlns="http://www.w3.org/2000/svg". ` +
    'Do not include <script>, <foreignObject>, or external image URLs. ' +
    'Illustrate the full requested scene with rich layered shapes, gradients, depth shadows, atmospheric lighting, highlights, and clean focal composition matching: ' +
    `"${prompt}"`;

  const rawSvg = await callGeminiText(apiKey, {
    contents: [{ parts: [{ text: svgInstruction }] }],
    generationConfig: { temperature: 0.7 },
  });

  const svg = sanitizeSvg(rawSvg, width, height);
  return {
    type: 'svg',
    svg,
    width,
    height,
    provider: 'vector-studio',
    model: 'Gemini 3.5 Flash Lite',
  };
}

/**
 * Unified server handler for AI prompt enhancement and image creation.
 * Runs in both Vercel Serverless Functions and Vite Dev Server middleware.
 */
export async function handleImgGenerateRequest(req, res, explicitKey) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const apiKey = explicitKey || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;

  try {
    const body = await readJsonBody(req);
    const {
      action = 'generate',
      prompt = '',
      aspectRatio = 'auto',
      style = 'auto',
      workflow = '',
      referenceImageBase64 = null,
      referenceMimeType = null,
      seed,
    } = body || {};

    if (!prompt.trim() && !referenceImageBase64) {
      sendJson(res, 400, { error: 'Please enter a prompt or upload a reference image.' });
      return;
    }

    const basePrompt = prompt.trim() || 'Create a refined editorial product visual inspired by the uploaded reference image.';

    if (action === 'enhance') {
      if (!apiKey) {
        sendJson(res, 500, { error: 'Server AI key is not configured.' });
        return;
      }
      const enhanced = await enhancePromptWithGemini(apiKey, {
        prompt: basePrompt,
        style,
        workflow,
        referenceImageBase64,
        referenceMimeType,
      });
      sendJson(res, 200, enhanced);
      return;
    }

    if (action !== 'generate') {
      sendJson(res, 400, { error: 'Unsupported action.' });
      return;
    }

    const dims = ASPECT_DIMENSIONS[aspectRatio] || ASPECT_DIMENSIONS.auto;
    let title = 'AI Creation';
    let finalPrompt = basePrompt;

    if (apiKey) {
      try {
        const enhanced = await enhancePromptWithGemini(apiKey, {
          prompt: basePrompt,
          style,
          workflow,
          referenceImageBase64,
          referenceMimeType,
        });
        title = enhanced.title;
        finalPrompt = enhanced.enhancedPrompt;
      } catch {
        const styleSuffix = STYLE_HINTS[style];
        finalPrompt = style !== 'auto' && styleSuffix ? `${basePrompt}, ${styleSuffix}` : basePrompt;
      }
    }

    const geminiImage = await tryGeminiRaster(apiKey, {
      prompt: finalPrompt,
      ratio: dims.ratio,
      referenceImageBase64,
      referenceMimeType,
    });
    if (geminiImage) {
      sendJson(res, 200, {
        ...geminiImage,
        width: dims.width,
        height: dims.height,
        aspectRatio: dims.ratio,
        title,
        enhancedPrompt: finalPrompt,
      });
      return;
    }

    const fluxImage = await tryPollinationsRaster({
      prompt: finalPrompt,
      width: dims.width,
      height: dims.height,
      seed,
    });
    if (fluxImage) {
      sendJson(res, 200, {
        ...fluxImage,
        width: dims.width,
        height: dims.height,
        aspectRatio: dims.ratio,
        title,
        enhancedPrompt: finalPrompt,
      });
      return;
    }

    const vectorResult = await generateVectorWithGemini(apiKey, {
      prompt: finalPrompt,
      width: dims.width,
      height: dims.height,
    });
    sendJson(res, 200, {
      ...vectorResult,
      aspectRatio: dims.ratio,
      title,
      enhancedPrompt: finalPrompt,
    });
  } catch (err) {
    sendJson(res, 502, { error: err?.message || 'Image generation failed.' });
  }
}

export default async function handler(req, res) {
  return handleImgGenerateRequest(req, res);
}
