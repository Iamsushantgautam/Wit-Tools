/* global Buffer, process */
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const GEMINI_TEXT_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3.5-flash-lite',
];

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

function stripOuterCodeFence(text) {
  const trimmed = String(text || '').trim();
  const match = trimmed.match(/^```(?:liquid|html|shopify)?\s*\r?\n([\s\S]*?)\r?\n```$/i);
  return match ? match[1].trim() : trimmed;
}

function normalizeResponse(rawText) {
  const cleanJson = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleanJson);
  const liquidCode = stripOuterCodeFence(parsed?.code || '');
  if (!liquidCode) {
    throw new Error('Gemini AI returned empty Shopify Liquid code.');
  }

  return {
    code: liquidCode,
    summary:
      typeof parsed?.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : 'Generated with Google Gemini',
  };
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
      lastError = new Error('Gemini AI returned an empty response.');
      continue;
    }

    lastError = new Error(
      payload?.error?.message || `Gemini AI request failed (HTTP ${res.status}).`
    );
    if (![400, 404, 429, 500, 503].includes(res.status)) {
      throw lastError;
    }
  }

  throw lastError || new Error('Gemini AI request failed.');
}

function buildLiquidInstruction({
  action = 'generate',
  prompt = '',
  currentCode = '',
  diagnostics = [],
}) {
  const cleanPrompt = String(prompt || '').trim();
  const cleanCode = String(currentCode || '').trim().slice(0, 12000);
  const diagText = Array.isArray(diagnostics) && diagnostics.length > 0
    ? diagnostics
        .slice(0, 12)
        .map((d) => `- [${d.severity}${d.line ? ` line ${d.line}` : ''}] ${d.category}: ${d.message}`)
        .join('\n')
    : '';

  const directives = {
    generate:
      'Write a complete, production-quality Shopify Online Store 2.0 section (.liquid) following the user prompt. Include semantic HTML, scoped {%- style -%} CSS with responsive mobile breakpoints, isolated {% javascript %} if interactive, and valid {% schema %} JSON with settings, blocks (if repeating items fit), and presets.',
    complete:
      'Complete and finish the partial Shopify Liquid section code provided. Preserve existing code structure and add missing HTML markup, CSS styling, JavaScript behavior, or {% schema %} settings/presets.',
    improve:
      'Improve the provided Shopify Liquid section for responsive layout, accessibility, visual polish, and clean Shopify schema structure while preserving its existing intent.',
    fix:
      'Fix all Liquid syntax errors, invalid {% schema %} JSON, broken tags, or CSS/JS issues in the provided Shopify section code, addressing all reported diagnostics.',
  };

  return [
    'You are an expert Shopify Theme & Online Store 2.0 Liquid developer.',
    `TASK: ${directives[action] || directives.generate}`,
    'COMPATIBILITY RULES:',
    '- Use standard Shopify Liquid compatible with LiquidJS (e.g., {{ section.settings.* }}, {% for block in section.blocks %}, {{ block.shopify_attributes }}, {{ ... | image_url | image_tag }}, {{ "lifestyle-1" | placeholder_svg_tag }}, {{ product.price | money }}, {%- style -%}...{%- endstyle -%}, {% javascript %}...{% endjavascript %}, {% schema %}...{% endschema %}).',
    '- Avoid external CDN scripts or unbundled theme snippets ({% render "..." %}); keep icons as inline SVG when needed.',
    '- Ensure {% schema %} contains strict valid JSON (no trailing commas or comments) and provide sensible "default" values on every setting and preset block.',
    '- Return JSON with "code" (raw complete .liquid section string without ```liquid fences) and a brief 1-sentence "summary".',
    cleanPrompt ? `USER COMMAND:\n${cleanPrompt}` : '',
    diagText ? `CURRENT DIAGNOSTICS TO FIX:\n${diagText}` : '',
    cleanCode ? `CURRENT SECTION CODE:\n${cleanCode}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

export async function handleShopifyLiquidAiRequest(req, res, explicitKey) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const apiKey = explicitKey || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    sendJson(res, 500, { error: 'Server Gemini AI key is not configured.' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const action = ['generate', 'complete', 'improve', 'fix'].includes(body?.action)
      ? body.action
      : 'generate';
    const prompt = String(body?.prompt || '').trim();
    const currentCode = String(body?.currentCode || '');
    const diagnostics = Array.isArray(body?.diagnostics) ? body.diagnostics : [];

    if (action === 'generate' && !prompt) {
      sendJson(res, 400, { error: 'Enter a section description for Gemini AI.' });
      return;
    }

    if (action !== 'generate' && !currentCode.trim() && !prompt) {
      sendJson(res, 400, { error: 'Add or select Liquid code first, or enter a prompt.' });
      return;
    }

    const instruction = buildLiquidInstruction({
      action,
      prompt,
      currentCode,
      diagnostics,
    });

    const rawText = await callGeminiTextModels(apiKey, {
      contents: [{ parts: [{ text: instruction }] }],
      generationConfig: {
        temperature: action === 'fix' ? 0.25 : 0.55,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            code: { type: 'STRING' },
            summary: { type: 'STRING' },
          },
          required: ['code', 'summary'],
        },
      },
    });

    const result = normalizeResponse(rawText);
    sendJson(res, 200, result);
  } catch (err) {
    sendJson(res, 502, { error: err?.message || 'Gemini AI Liquid request failed.' });
  }
}

export default async function handler(req, res) {
  return handleShopifyLiquidAiRequest(req, res);
}
