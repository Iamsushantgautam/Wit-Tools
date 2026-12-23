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

function stripOuterMarkdownFence(text) {
  const trimmed = String(text || '').trim();
  const match = trimmed.match(/^```(?:markdown|md)\s*\r?\n([\s\S]*?)\r?\n```$/i);
  return match ? match[1].trim() : trimmed;
}

function normalizeAiMarkdownResponse(rawText, fallbackTitle = 'AI Section') {
  const cleanJson = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleanJson);
  const markdown = stripOuterMarkdownFence(parsed?.markdown || '');
  if (!markdown) {
    throw new Error('Gemini AI returned empty Markdown content.');
  }

  return {
    markdown,
    suggestedTitle:
      typeof parsed?.suggestedTitle === 'string' && parsed.suggestedTitle.trim()
        ? parsed.suggestedTitle.trim().slice(0, 60)
        : fallbackTitle,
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

function buildInstruction({
  action = 'write',
  prompt = '',
  currentMarkdown = '',
  sectionName = '',
  documentMarkdown = '',
}) {
  const cleanPrompt = String(prompt || '').trim();
  const cleanCurrent = String(currentMarkdown || '').trim();
  const cleanSection = String(sectionName || '').trim();
  const cleanDoc = String(documentMarkdown || '').trim().slice(0, 6000);

  const taskDirectiveMap = {
    complete:
      'Complete and finish the provided Markdown block naturally. Preserve existing lines at the top and fill in missing sections, code examples, list items, or closing details.',
    improve:
      'Improve and refine the provided Markdown block for clarity, grammar, clean GitHub-Flavored Markdown structure, formatting, and readability while keeping original facts intact.',
    fix:
      'Fix all Markdown syntax, broken fenced code blocks, malformed tables, broken HTML tags/attributes, and spacing/formatting issues in the provided content.',
    expand:
      'Expand the provided notes or short Markdown block into comprehensive, well-structured documentation with clear headings, bullets, and practical examples.',
    write:
      'Write clean, ready-to-use GitHub-Flavored Markdown directly following the user instruction below. If current block Markdown is provided alongside a command, transform or update it as requested.',
  };

  const taskDirective = taskDirectiveMap[action] || taskDirectiveMap.write;

  return [
    'You are an expert Markdown, GitHub README, and technical documentation assistant inside Wit Tools .MD EDITOR.',
    `TASK: ${taskDirective}`,
    'RULES:',
    '- Output valid GitHub-Flavored Markdown (or clean GitHub-supported HTML such as <div align="center">, <h1>, <p>, <hr/> when centered or styled layout is requested).',
    '- For graphs, charts, or diagrams, emit valid ```mermaid blocks (`pie title ...`, `xychart-beta` with `bar`/`line`, or `flowchart LR`/`flowchart TD`) or ```chart blocks (`title: ...`, `type: bar|line`, `Label: Value`).',
    '- Return the final usable Markdown inside JSON field "markdown" WITHOUT wrapping the entire answer in ```markdown ... ``` outer fences.',
    '- NEVER invent personal contact details, real phone numbers, or real emails; use neutral placeholders like username/project-name or you@example.com unless given in the prompt.',
    '- Provide a concise 2-5 word block title in "suggestedTitle" and a short 1-sentence summary in "summary".',
    cleanSection ? `ACTIVE BLOCK TITLE: ${cleanSection}` : '',
    cleanPrompt ? `USER COMMAND:\n${cleanPrompt}` : '',
    cleanCurrent ? `CURRENT BLOCK MARKDOWN:\n${cleanCurrent}` : '',
    cleanDoc ? `FULL DOCUMENT CONTEXT (excerpt):\n${cleanDoc}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

export async function handleMdAiRequest(req, res, explicitKey) {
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
    const action = ['write', 'complete', 'improve', 'fix', 'expand'].includes(body?.action)
      ? body.action
      : 'write';
    const prompt = String(body?.prompt || '').trim();
    const currentMarkdown = String(body?.currentMarkdown || '');
    const sectionName = String(body?.sectionName || '');
    const documentMarkdown = String(body?.documentMarkdown || '');

    if (action === 'write' && !prompt) {
      sendJson(res, 400, { error: 'Please enter a command or prompt for Gemini AI.' });
      return;
    }

    if (action !== 'write' && !currentMarkdown.trim() && !prompt) {
      sendJson(res, 400, {
        error: 'Add or select some Markdown content first, or enter a prompt.',
      });
      return;
    }

    const instruction = buildInstruction({
      action,
      prompt,
      currentMarkdown,
      sectionName,
      documentMarkdown,
    });

    const rawText = await callGeminiTextModels(apiKey, {
      contents: [{ parts: [{ text: instruction }] }],
      generationConfig: {
        temperature: action === 'fix' ? 0.25 : 0.6,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            markdown: { type: 'STRING' },
            suggestedTitle: { type: 'STRING' },
            summary: { type: 'STRING' },
          },
          required: ['markdown', 'suggestedTitle', 'summary'],
        },
      },
    });

    const result = normalizeAiMarkdownResponse(
      rawText,
      sectionName || (prompt ? prompt.slice(0, 32) : 'AI Section')
    );
    sendJson(res, 200, result);
  } catch (err) {
    sendJson(res, 502, { error: err?.message || 'Gemini AI Markdown request failed.' });
  }
}

export default async function handler(req, res) {
  return handleMdAiRequest(req, res);
}
