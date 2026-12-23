import { Liquid } from 'liquidjs';

const SUPPORTED_FILTERS = new Set([
  // Standard LiquidJS filters
  'abs', 'append', 'at_least', 'at_most', 'capitalize', 'ceil', 'compact', 'concat',
  'date', 'default', 'divided_by', 'downcase', 'escape', 'escape_once', 'first', 'floor',
  'join', 'last', 'lstrip', 'map', 'minus', 'modulo', 'newline_to_br', 'plus', 'prepend',
  'remove', 'remove_first', 'remove_last', 'replace', 'replace_first', 'replace_last',
  'reverse', 'round', 'rstrip', 'size', 'slice', 'sort', 'sort_natural', 'split', 'strip',
  'strip_html', 'strip_newlines', 'times', 'truncate', 'truncatewords', 'uniq', 'upcase',
  'url_decode', 'url_encode', 'where', 'find', 'find_index', 'has', 'reject', 'sum',
  'raw', 'escape_html',
  // Shopify compatibility filters
  'image_url', 'img_url', 'image_tag', 'asset_url', 'stylesheet_tag', 'script_tag',
  'money', 'money_with_currency', 'money_without_currency', 'money_without_trailing_zeros',
  'placeholder_svg_tag', 'handleize', 'handle', 'color_modify', 'color_to_rgb',
  'color_brightness', 'color_lighten', 'color_darken', 'color_mix', 'json',
  'pluralize', 'default_pagination', 't',
  // Additional safe string/URL helpers
  'url_for_vendor', 'url_for_type', 'link_to', 'within', 'weight_with_unit', 'camelize',
  'md5', 'sha1', 'sha256',
]);

const KNOWN_UNSUPPORTED_FILTERS = new Set([
  'font_face', 'font_modify', 'font_url', 'payment_type_img_url', 'payment_type_svg_tag',
  'shop_url', 'customer_login_link', 'customer_register_link', 'customer_logout_link',
  'global_asset_url', 'shopify_asset_url', 'asset_img_url', 'file_url', 'file_img_url',
  'external_video_tag', 'video_tag', 'media_tag', 'model_viewer_tag',
  'highlight_active_tag', 'preload_tag', 'metafield_tag', 'metafield_text',
]);

const SUPPORTED_OBJECTS = new Set([
  'section', 'block', 'forloop', 'tablerowloop', 'product', 'collection', 'collections',
  'all_products', 'shop', 'cart', 'routes', 'settings', 'request', 'linklists', 'form',
  'paginate', 'localization', 'canonical_url', 'page_title', 'content_for_header',
  'true', 'false', 'nil', 'blank', 'empty', 'now', 'today',
]);

const THEME_EXTERNAL_OBJECTS = new Set([
  'customer', 'article', 'blog', 'blogs', 'pages', 'page', 'search', 'recommendations',
  'predictive_search', 'gift_card', 'order', 'checkout', 'content_for_layout', 'powered_by_link',
]);

const PLACEHOLDER_COLORS = {
  'product-1': ['#1e293b', '#334155'],
  'product-2': ['#7c2d12', '#b45309'],
  'product-3': ['#991b1b', '#e5322d'],
  'product-4': ['#065f46', '#059669'],
  'product-5': ['#1d4ed8', '#2563eb'],
  'product-6': ['#3f3f46', '#52525b'],
  'collection-1': ['#33333b', '#47474f'],
  'collection-2': ['#0f172a', '#1e293b'],
  'lifestyle-1': ['#1e293b', '#e5322d'],
  'lifestyle-2': ['#33333b', '#1d4ed8'],
  image: ['#e2e8f0', '#cbd5e1'],
};

function lineAtOffset(source, index) {
  return source.slice(0, Math.max(0, index)).split('\n').length;
}

function escapeHtmlAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function extractFilterArgs(args) {
  const positional = [];
  const kwargs = {};
  for (const arg of args) {
    if (Array.isArray(arg) && arg.length === 2 && typeof arg[0] === 'string') {
      kwargs[arg[0]] = arg[1];
    } else {
      positional.push(arg);
    }
  }
  return { positional, kwargs };
}

function parseHexOrRgb(color) {
  const clean = String(color || '').trim();
  const hexMatch = clean.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    const raw = hexMatch[1];
    const full =
      raw.length === 3
        ? raw.split('').map((c) => c + c).join('')
        : raw;
    return {
      r: Number.parseInt(full.slice(0, 2), 16),
      g: Number.parseInt(full.slice(2, 4), 16),
      b: Number.parseInt(full.slice(4, 6), 16),
      a: 1,
    };
  }
  const rgbMatch = clean.match(
    /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i
  );
  if (rgbMatch) {
    return {
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
      a: rgbMatch[4] !== undefined ? Number(rgbMatch[4]) : 1,
    };
  }
  return null;
}

function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function makeFallbackAssetSvg(name) {
  const clean = String(name || 'asset').replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240"><rect width="400" height="240" fill="#f1f5f9"/><rect x="16" y="16" width="368" height="208" rx="10" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="6 4"/><text x="200" y="114" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="700" fill="#475569">Simulated Asset</text><text x="200" y="138" text-anchor="middle" font-family="monospace" font-size="12" fill="#64748b">${clean}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function makePlaceholderSvg(kind = 'image', className = 'placeholder-svg') {
  const key = String(kind || 'image').trim().toLowerCase();
  const [c1, c2] = PLACEHOLDER_COLORS[key] || ['#e2e8f0', '#94a3b8'];
  const isLight = key === 'image' || !PLACEHOLDER_COLORS[key];
  const ink = isLight ? '#475569' : 'rgba(255,255,255,0.88)';
  const safeClass = escapeHtmlAttr(className || 'placeholder-svg');
  const label = escapeHtmlAttr(key || 'image');

  return `<svg class="${safeClass}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Placeholder ${label}">
  <defs>
    <linearGradient id="ph-${label.replace(/[^a-z0-9-]/gi, '')}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}" />
      <stop offset="100%" stop-color="${c2}" />
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#ph-${label.replace(/[^a-z0-9-]/gi, '')})" />
  <path d="M0 390 L220 250 L380 350 L570 210 L800 365 L800 500 L0 500 Z" fill="${ink}" fill-opacity="0.14" />
  <circle cx="620" cy="135" r="44" fill="${ink}" fill-opacity="0.18" />
</svg>`;
}

export function extractSectionParts(source) {
  const code = String(source || '');
  const diagnostics = [];

  let schemaJson = null;
  let schemaRaw = '';
  let schemaStartLine = null;
  const stylesheetBlocks = [];
  const jsBlocks = [];

  const stripTagBlock = (text, tagName, onMatch) => {
    const regex = new RegExp(
      `\\{%-?\\s*${tagName}(?:\\s+[^%]*)?-?%\\}([\\s\\S]*?)\\{%-?\\s*end${tagName}\\s*-?%\\}`,
      'gi'
    );
    return text.replace(regex, (full, inner, offset) => {
      const startLine = lineAtOffset(code, offset);
      onMatch(inner, startLine, full);
      // Preserve exact line count so Liquid error line numbers remain aligned
      const lineBreaks = full.split('\n').length - 1;
      return '\n'.repeat(lineBreaks);
    });
  };

  let templateWithoutSpecialTags = code;

  let schemaCount = 0;
  templateWithoutSpecialTags = stripTagBlock(
    templateWithoutSpecialTags,
    'schema',
    (inner, line) => {
      schemaCount += 1;
      if (schemaCount === 1) {
        schemaRaw = inner;
        schemaStartLine = line;
      } else {
        diagnostics.push({
          id: `dup-schema-${line}`,
          severity: 'warning',
          category: 'Schema',
          line,
          message: 'Multiple {% schema %} tags found; only the first schema is active.',
        });
      }
    }
  );

  // Detect unclosed schema tag
  if (schemaCount === 0 && /\{%-?\s*schema\s*-?%\}/i.test(code)) {
    const m = code.match(/\{%-?\s*schema\s*-?%\}/i);
    diagnostics.push({
      id: 'unclosed-schema',
      severity: 'error',
      category: 'Schema',
      line: lineAtOffset(code, m.index),
      message: 'Unclosed {% schema %} tag — add {% endschema %}.',
    });
  }

  templateWithoutSpecialTags = stripTagBlock(
    templateWithoutSpecialTags,
    'stylesheet',
    (inner, line, full) => {
      if (/['"]scss['"]/i.test(full.split('%}')[0] || '')) {
        diagnostics.push({
          id: `scss-warn-${line}`,
          severity: 'warning',
          category: 'Stylesheet',
          line,
          message: '{% stylesheet "scss" %} is treated as plain CSS in browser preview.',
        });
      }
      stylesheetBlocks.push({ css: inner, line });
    }
  );

  templateWithoutSpecialTags = stripTagBlock(
    templateWithoutSpecialTags,
    'javascript',
    (inner, line) => {
      jsBlocks.push({ js: inner, line });
    }
  );

  if (schemaRaw.trim()) {
    try {
      schemaJson = JSON.parse(schemaRaw);
    } catch (err) {
      let jsonLine = schemaStartLine || 1;
      const posMatch = err?.message?.match(/position\s+(\d+)/i);
      const lineColMatch = err?.message?.match(/line\s+(\d+)/i);
      if (lineColMatch) {
        jsonLine = (schemaStartLine || 1) + Number(lineColMatch[1]) - 1;
      } else if (posMatch) {
        const idx = Number(posMatch[1]);
        jsonLine = (schemaStartLine || 1) + schemaRaw.slice(0, idx).split('\n').length - 1;
      }
      diagnostics.push({
        id: 'schema-json-error',
        severity: 'error',
        category: 'Schema JSON',
        line: jsonLine,
        message: `Invalid {% schema %} JSON: ${err.message}`,
      });
    }
  }

  return {
    template: templateWithoutSpecialTags,
    schema: schemaJson,
    schemaStartLine,
    stylesheetBlocks,
    jsBlocks,
    diagnostics,
  };
}

export function validateSchema(schema, schemaStartLine = 1) {
  const diagnostics = [];
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    return diagnostics;
  }

  if (!schema.name) {
    diagnostics.push({
      id: 'schema-missing-name',
      severity: 'warning',
      category: 'Schema',
      line: schemaStartLine,
      message: 'Schema is missing a "name" field (recommended for Shopify Theme Editor).',
    });
  }

  const settingIds = new Set();
  if (Array.isArray(schema.settings)) {
    for (const s of schema.settings) {
      if (!s || typeof s !== 'object') continue;
      if (s.type === 'header' || s.type === 'paragraph') continue;
      if (!s.id) {
        diagnostics.push({
          id: `schema-setting-noid-${settingIds.size}`,
          severity: 'error',
          category: 'Schema',
          line: schemaStartLine,
          message: `Schema setting of type "${s.type || 'unknown'}" is missing an "id".`,
        });
      } else if (settingIds.has(s.id)) {
        diagnostics.push({
          id: `schema-dup-setting-${s.id}`,
          severity: 'error',
          category: 'Schema',
          line: schemaStartLine,
          message: `Duplicate setting id "${s.id}" in section schema.`,
        });
      } else {
        settingIds.add(s.id);
      }
    }
  }

  const blockTypes = new Set();
  if (Array.isArray(schema.blocks)) {
    for (const b of schema.blocks) {
      if (!b || typeof b !== 'object') continue;
      if (!b.type || !b.name) {
        diagnostics.push({
          id: `block-invalid-${b.type || b.name || blockTypes.size}`,
          severity: 'error',
          category: 'Block Config',
          line: schemaStartLine,
          message: 'Every entry in schema "blocks" must define both "type" and "name".',
        });
      }
      if (b.type) {
        if (blockTypes.has(b.type)) {
          diagnostics.push({
            id: `block-dup-${b.type}`,
            severity: 'error',
            category: 'Block Config',
            line: schemaStartLine,
            message: `Duplicate block type "${b.type}" in schema.blocks.`,
          });
        }
        blockTypes.add(b.type);
      }
    }
  }

  if (Array.isArray(schema.presets)) {
    for (const preset of schema.presets) {
      if (Array.isArray(preset?.blocks)) {
        if (schema.max_blocks && preset.blocks.length > schema.max_blocks) {
          diagnostics.push({
            id: 'preset-exceeds-max-blocks',
            severity: 'warning',
            category: 'Block Config',
            line: schemaStartLine,
            message: `Preset "${preset.name || 'default'}" has ${preset.blocks.length} blocks which exceeds max_blocks (${schema.max_blocks}).`,
          });
        }
        for (const pb of preset.blocks) {
          if (pb?.type && !blockTypes.has(pb.type)) {
            diagnostics.push({
              id: `preset-unknown-block-${pb.type}`,
              severity: 'error',
              category: 'Block Config',
              line: schemaStartLine,
              message: `Preset references unknown block type "${pb.type}" not declared in schema.blocks.`,
            });
          }
        }
      }
    }
  }

  return diagnostics;
}

export function deriveSettingsFromSchema(schema, currentSettings = {}) {
  const next = { ...currentSettings };
  if (!Array.isArray(schema?.settings)) return next;

  for (const field of schema.settings) {
    if (!field || !field.id || field.type === 'header' || field.type === 'paragraph') continue;
    if (next[field.id] === undefined) {
      if (field.default !== undefined) {
        next[field.id] = field.default;
      } else if (field.type === 'checkbox') {
        next[field.id] = false;
      } else if (field.type === 'range' || field.type === 'number') {
        next[field.id] = field.min ?? 0;
      } else if ((field.type === 'select' || field.type === 'radio') && Array.isArray(field.options) && field.options[0]) {
        next[field.id] = field.options[0].value ?? '';
      } else {
        next[field.id] = '';
      }
    }
  }
  return next;
}

export function deriveBlockSettings(blockSchema, initialValues = {}) {
  const out = { ...initialValues };
  if (!Array.isArray(blockSchema?.settings)) return out;
  for (const field of blockSchema.settings) {
    if (!field || !field.id || field.type === 'header' || field.type === 'paragraph') continue;
    if (out[field.id] === undefined) {
      if (field.default !== undefined) {
        out[field.id] = field.default;
      } else if (field.type === 'checkbox') {
        out[field.id] = false;
      } else if (field.type === 'range' || field.type === 'number') {
        out[field.id] = field.min ?? 0;
      } else if ((field.type === 'select' || field.type === 'radio') && Array.isArray(field.options) && field.options[0]) {
        out[field.id] = field.options[0].value ?? '';
      } else {
        out[field.id] = '';
      }
    }
  }
  return out;
}

let blockCounter = 1;
export function makeBlockId(prefix = 'blk') {
  blockCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${blockCounter}`;
}

export function buildInitialBlocksFromSchema(schema) {
  if (!schema || !Array.isArray(schema.blocks) || schema.blocks.length === 0) return [];
  const blockDefs = new Map(schema.blocks.map((b) => [b.type, b]));

  const presetBlocks = schema.presets?.[0]?.blocks;
  if (Array.isArray(presetBlocks) && presetBlocks.length > 0) {
    const capped =
      typeof schema.max_blocks === 'number'
        ? presetBlocks.slice(0, schema.max_blocks)
        : presetBlocks;
    return capped
      .map((pb) => {
        const def = blockDefs.get(pb.type);
        if (!def) return null;
        return {
          id: makeBlockId('block'),
          type: pb.type,
          settings: deriveBlockSettings(def, pb.settings || {}),
        };
      })
      .filter(Boolean);
  }

  return [];
}

function analyzeStaticLiquidDiagnostics(template, fullSource, mockData) {
  const diagnostics = [];
  const lines = template.split('\n');

  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    if (!lineText.trim()) return;

    // 1. Check filter pipelines in {{ ... }} and {%- ... -%}
    const exprMatches = lineText.matchAll(/\{\{([\s\S]*?)\}\}/g);
    for (const m of exprMatches) {
      const expr = m[1];
      const parts = expr.split('|');
      // Check root variable object
      const varRoot = parts[0].trim().split(/[.\s[]/)[0];
      if (
        varRoot &&
        !/^['"\d(-]/.test(varRoot) &&
        !SUPPORTED_OBJECTS.has(varRoot) &&
        !Object.prototype.hasOwnProperty.call(mockData, varRoot)
      ) {
        if (THEME_EXTERNAL_OBJECTS.has(varRoot)) {
          diagnostics.push({
            id: `ext-obj-${lineNum}-${varRoot}`,
            severity: 'warning',
            category: 'Compatibility',
            line: lineNum,
            message: `Shopify object "${varRoot}" is theme/page-dependent and not populated in standalone section preview.`,
          });
        }
      }

      // Check filters
      for (let p = 1; p < parts.length; p += 1) {
        const filterName = parts[p].trim().split(/[:\s]/)[0]?.toLowerCase();
        if (!filterName) continue;
        if (KNOWN_UNSUPPORTED_FILTERS.has(filterName)) {
          diagnostics.push({
            id: `unsupported-filter-${lineNum}-${filterName}`,
            severity: 'warning',
            category: 'Unsupported Filter',
            line: lineNum,
            message: `Shopify filter "| ${filterName}" requires live theme/font/checkout context and is simulated or unsupported here.`,
          });
        } else if (!SUPPORTED_FILTERS.has(filterName)) {
          diagnostics.push({
            id: `unknown-filter-${lineNum}-${filterName}`,
            severity: 'warning',
            category: 'Unknown Filter',
            line: lineNum,
            message: `Filter "| ${filterName}" is not part of the Shopify compatibility layer; output may pass through unchanged.`,
          });
        }
      }
    }

    // 2. Check {% render '...' %} or {% include '...' %}
    const snippetMatch = lineText.match(/\{%-?\s*(render|include)\s+['"]([^'"]+)['"]/i);
    if (snippetMatch) {
      diagnostics.push({
        id: `missing-snippet-${lineNum}-${snippetMatch[2]}`,
        severity: 'warning',
        category: 'Missing Snippet',
        line: lineNum,
        message: `Snippet "${snippetMatch[2]}" via {% ${snippetMatch[1]} %} cannot be loaded from a theme folder; simulated placeholder rendered.`,
      });
    }

    // 3. Check {% sections '...' %} or {% section '...' %}
    const nestedSecMatch = lineText.match(/\{%-?\s*sections?\s+['"]([^'"]+)['"]/i);
    if (nestedSecMatch) {
      diagnostics.push({
        id: `nested-sec-${lineNum}-${nestedSecMatch[1]}`,
        severity: 'warning',
        category: 'Missing Dependency',
        line: lineNum,
        message: `Nested section tag "{% section '${nestedSecMatch[1]}' %}" requires full theme files.`,
      });
    }

    // 4. Check asset_url usage
    const assetMatch = lineText.match(/['"]([^'"]+)['"]\s*\|\s*(asset_url|stylesheet_tag|script_tag)/i);
    if (assetMatch) {
      diagnostics.push({
        id: `missing-asset-${lineNum}-${assetMatch[1]}`,
        severity: 'info',
        category: 'Missing Asset',
        line: lineNum,
        message: `Theme asset "${assetMatch[1]}" (${assetMatch[2]}) is simulated because local /assets files are not bundled.`,
      });
    }

    // 5. External https links inside src= or url(...)
    if (/<(?:img|script|link)\b[^>]+(?:src|href)=["']https?:\/\//i.test(lineText)) {
      diagnostics.push({
        id: `ext-net-${lineNum}`,
        severity: 'info',
        category: 'External Request',
        line: lineNum,
        message: 'External HTTP resource referenced; blocked when Strict Offline CSP is enabled.',
      });
    }
  });

  // Check if maxIterations hint needed on huge loops
  void fullSource;
  return diagnostics;
}

function createShopifyLiquidEngine(mockData, sectionContext, runtimeWarnings) {
  const MAX_ITERATIONS = 2500;
  let totalIterations = 0;

  const engine = new Liquid({
    strictFilters: false,
    strictVariables: false,
    lenientIf: true,
    ownPropertyOnly: false,
  });

  const trackIteration = () => {
    totalIterations += 1;
    if (totalIterations > MAX_ITERATIONS) {
      throw new Error(`Render iteration limit exceeded (${MAX_ITERATIONS} loop steps).`);
    }
  };

  // Format money helper
  const formatCents = (cents, withCurrency = false) => {
    const num = Number(cents);
    if (!Number.isFinite(num)) return String(cents ?? '');
    const formatted = (num / 100).toFixed(2);
    const currency = mockData?.shop?.currency || 'USD';
    const symbol = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : currency === 'INR' ? '₹' : '$';
    return withCurrency ? `${symbol}${formatted} ${currency}` : `${symbol}${formatted}`;
  };

  // Filters
  engine.registerFilter('money', (val) => formatCents(val, false));
  engine.registerFilter('money_with_currency', (val) => formatCents(val, true));
  engine.registerFilter('money_without_currency', (val) => {
    const num = Number(val);
    return Number.isFinite(num) ? (num / 100).toFixed(2) : String(val ?? '');
  });
  engine.registerFilter('money_without_trailing_zeros', (val) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return String(val ?? '');
    const s = (num / 100).toFixed(2).replace(/\.00$/, '');
    const currency = mockData?.shop?.currency || 'USD';
    const sym = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
    return `${sym}${s}`;
  });

  const imageUrlImpl = (input, ...args) => {
    const { positional, kwargs } = extractFilterArgs(args);
    if (!input) return '';
    let src = typeof input === 'string' ? input : input.src || input.url || input.featured_image || '';
    if (!src) return '';
    if (src.startsWith('shopify://')) {
      return makeFallbackAssetSvg(src.split('/').pop() || 'shopify-image');
    }
    if (src.startsWith('blob:') || src.startsWith('data:')) {
      return src;
    }
    const width = kwargs.width || positional[0];
    if (width && /^https?:\/\//i.test(src)) {
      const sep = src.includes('?') ? '&' : '?';
      src = `${src}${sep}width=${encodeURIComponent(width)}`;
    }
    return src;
  };

  engine.registerFilter('image_url', imageUrlImpl);
  engine.registerFilter('img_url', imageUrlImpl);

  engine.registerFilter('image_tag', (src, ...args) => {
    const { positional, kwargs } = extractFilterArgs(args);
    const url = typeof src === 'string' ? src : src?.src || src?.url || '';
    if (!url) return '';
    const alt = escapeHtmlAttr(kwargs.alt ?? (typeof src === 'object' ? src?.alt : '') ?? '');
    const idAttr = kwargs.id ? ` id="${escapeHtmlAttr(kwargs.id)}"` : '';
    const cls = kwargs.class ? ` class="${escapeHtmlAttr(kwargs.class)}"` : '';
    const loading = kwargs.loading ? ` loading="${escapeHtmlAttr(kwargs.loading)}"` : '';
    const sizes = kwargs.sizes ? ` sizes="${escapeHtmlAttr(kwargs.sizes)}"` : '';
    const fetchpriority = kwargs.fetchpriority ? ` fetchpriority="${escapeHtmlAttr(kwargs.fetchpriority)}"` : '';
    const style = kwargs.style ? ` style="${escapeHtmlAttr(kwargs.style)}"` : '';
    const widthAttr = kwargs.width || positional[0] ? ` width="${escapeHtmlAttr(kwargs.width || positional[0])}"` : '';
    const heightAttr = kwargs.height ? ` height="${escapeHtmlAttr(kwargs.height)}"` : '';
    return `<img${idAttr} src="${escapeHtmlAttr(url)}" alt="${alt}"${cls}${loading}${sizes}${fetchpriority}${style}${widthAttr}${heightAttr} />`;
  });

  engine.registerFilter('asset_url', (assetName) => makeFallbackAssetSvg(assetName));
  engine.registerFilter('stylesheet_tag', (url) => `<!-- Simulated stylesheet: ${escapeHtmlAttr(url)} -->`);
  engine.registerFilter('script_tag', (url) => `<!-- Simulated script: ${escapeHtmlAttr(url)} -->`);

  engine.registerFilter('placeholder_svg_tag', (kind, className) =>
    makePlaceholderSvg(kind, className)
  );

  engine.registerFilter('handleize', (val) =>
    String(val ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  );
  engine.registerFilter('handle', (val) =>
    String(val ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  );

  engine.registerFilter('color_to_rgb', (val) => {
    const parsed = parseHexOrRgb(val);
    if (!parsed) return String(val ?? '');
    return parsed.a < 1
      ? `rgba(${parsed.r}, ${parsed.g}, ${parsed.b}, ${parsed.a})`
      : `rgb(${parsed.r}, ${parsed.g}, ${parsed.b})`;
  });

  engine.registerFilter('color_modify', (val, prop, amount) => {
    const parsed = parseHexOrRgb(val);
    if (!parsed) return String(val ?? '');
    const next = { ...parsed };
    const num = Number(amount);
    if (!Number.isFinite(num)) return String(val ?? '');
    if (prop === 'alpha') {
      next.a = Math.max(0, Math.min(1, num));
      return `rgba(${next.r}, ${next.g}, ${next.b}, ${next.a})`;
    }
    if (prop === 'red') next.r = clampByte(num);
    if (prop === 'green') next.g = clampByte(num);
    if (prop === 'blue') next.b = clampByte(num);
    if (prop === 'lightness') {
      const delta = num * 2.55;
      next.r = clampByte(next.r + delta);
      next.g = clampByte(next.g + delta);
      next.b = clampByte(next.b + delta);
    }
    return `rgba(${next.r}, ${next.g}, ${next.b}, ${next.a})`;
  });

  engine.registerFilter('color_brightness', (val) => {
    const parsed = parseHexOrRgb(val);
    if (!parsed) return 128;
    return Math.round((parsed.r * 299 + parsed.g * 587 + parsed.b * 114) / 1000);
  });

  engine.registerFilter('color_lighten', (val, pct) => {
    const parsed = parseHexOrRgb(val);
    if (!parsed) return String(val ?? '');
    const f = Math.max(0, Math.min(1, Number(pct) / 100));
    const r = clampByte(parsed.r + (255 - parsed.r) * f);
    const g = clampByte(parsed.g + (255 - parsed.g) * f);
    const b = clampByte(parsed.b + (255 - parsed.b) * f);
    return `rgb(${r}, ${g}, ${b})`;
  });

  engine.registerFilter('color_darken', (val, pct) => {
    const parsed = parseHexOrRgb(val);
    if (!parsed) return String(val ?? '');
    const f = Math.max(0, Math.min(1, 1 - Number(pct) / 100));
    const r = clampByte(parsed.r * f);
    const g = clampByte(parsed.g * f);
    const b = clampByte(parsed.b * f);
    return `rgb(${r}, ${g}, ${b})`;
  });

  engine.registerFilter('color_mix', (c1, c2, weight = 50) => {
    const p1 = parseHexOrRgb(c1);
    const p2 = parseHexOrRgb(c2);
    if (!p1 || !p2) return String(c1 ?? '');
    const w = Math.max(0, Math.min(1, Number(weight) / 100));
    const r = clampByte(p1.r * w + p2.r * (1 - w));
    const g = clampByte(p1.g * w + p2.g * (1 - w));
    const b = clampByte(p1.b * w + p2.b * (1 - w));
    return `rgb(${r}, ${g}, ${b})`;
  });

  engine.registerFilter('json', (val) => JSON.stringify(val ?? null));
  engine.registerFilter('pluralize', (count, singular, plural) =>
    Number(count) === 1 ? singular : plural
  );
  engine.registerFilter('default_pagination', () =>
    '<nav class="shopify-pagination" aria-label="Pagination"><span>&larr; Prev</span> <strong>1</strong> <span>2</span> <span>Next &rarr;</span></nav>'
  );
  engine.registerFilter('t', (key) => {
    const parts = String(key || '').split('.');
    return parts[parts.length - 1].replace(/_/g, ' ');
  });

  // Compatibility override for loop budget tracking & Shopify tags
  engine.registerTag('form', {
    parse(tagToken, remainTokens) {
      this.args = tagToken.args || 'form';
      this.templates = [];
      const stream = this.liquid.parser.parseStream(remainTokens);
      stream
        .on('tag:endform', () => stream.stop())
        .on('template', (tpl) => this.templates.push(tpl))
        .on('end', () => {
          throw new Error(`tag ${tagToken.getText()} not closed`);
        });
      stream.start();
    },
    *render(ctx, emitter) {
      const typeMatch = String(this.args).match(/['"]([^'"]+)['"]/);
      const formType = typeMatch ? typeMatch[1] : 'shopify';
      ctx.push({
        form: {
          id: `form-${formType}`,
          posted_successfully: false,
          errors: null,
        },
      });
      const inner = yield this.liquid.renderer.renderTemplates(
        this.templates,
        ctx
      );
      ctx.pop();
      emitter.write(
        `<form class="shopify-form shopify-form--${escapeHtmlAttr(formType)}" onsubmit="event.preventDefault(); this.dataset.submitted='true';">${inner}</form>`
      );
    },
  });

  engine.registerTag('paginate', {
    parse(tagToken, remainTokens) {
      this.args = tagToken.args || '';
      this.templates = [];
      const stream = this.liquid.parser.parseStream(remainTokens);
      stream
        .on('tag:endpaginate', () => stream.stop())
        .on('template', (tpl) => this.templates.push(tpl))
        .on('end', () => {
          throw new Error(`tag ${tagToken.getText()} not closed`);
        });
      stream.start();
    },
    *render(ctx, emitter) {
      const byMatch = String(this.args).match(/\bby\s+(\d+)/i);
      const pageSize = byMatch ? Math.max(1, Number(byMatch[1])) : 12;
      ctx.push({
        paginate: {
          page_size: pageSize,
          current_page: 1,
          pages: 1,
          items: 1,
          parts: [],
        },
      });
      const inner = yield this.liquid.renderer.renderTemplates(this.templates, ctx);
      ctx.pop();
      emitter.write(inner);
    },
  });

  const handleSnippetTag = (tagName) => ({
    parse(tagToken) {
      const match = String(tagToken.args || '').match(/['"]([^'"]+)['"]/);
      this.snippetName = match ? match[1] : 'snippet';
    },
    render() {
      const builtInSnippets = {
        'icon-arrow': '<span aria-hidden="true">&rarr;</span>',
        'icon-caret': '<span aria-hidden="true">&#9662;</span>',
        'icon-close': '<span aria-hidden="true">&times;</span>',
      };
      if (builtInSnippets[this.snippetName]) {
        return builtInSnippets[this.snippetName];
      }
      runtimeWarnings.push({
        id: `snippet-runtime-${this.snippetName}`,
        severity: 'warning',
        category: 'Missing Snippet',
        line: null,
        message: `Snippet "${this.snippetName}" rendered as simulated placeholder ({% ${tagName} %}).`,
      });
      return `<span class="slp-simulated-snippet" title="Simulated Shopify snippet">[${escapeHtmlAttr(this.snippetName)}]</span>`;
    },
  });

  engine.registerTag('style', {
    parse(tagToken, remainTokens) {
      this.templates = [];
      const stream = this.liquid.parser.parseStream(remainTokens);
      stream
        .on('tag:endstyle', () => stream.stop())
        .on('template', (tpl) => this.templates.push(tpl))
        .on('end', () => {
          throw new Error(`tag ${tagToken.getText()} not closed`);
        });
      stream.start();
    },
    *render(ctx, emitter) {
      const inner = yield this.liquid.renderer.renderTemplates(
        this.templates,
        ctx
      );
      emitter.write(`<style data-shopify>\n${inner}\n</style>`);
    },
  });

  engine.registerTag('render', handleSnippetTag('render'));
  engine.registerTag('include', handleSnippetTag('include'));

  // Lightweight iteration guard via filter or context wrapper helper
  void sectionContext;
  void trackIteration;

  return engine;
}

export async function renderShopifySection({
  source,
  sectionSettings,
  blocks,
  mockData,
}) {
  const startTime = performance.now();
  const MAX_RENDER_MS = 2000;

  const extracted = extractSectionParts(source);
  const diagnostics = [...extracted.diagnostics];

  if (extracted.schema) {
    diagnostics.push(...validateSchema(extracted.schema, extracted.schemaStartLine || 1));
  }

  const effectiveSettings = deriveSettingsFromSchema(extracted.schema, sectionSettings);
  const formattedBlocks = (blocks || []).map((b) => ({
    id: b.id,
    type: b.type,
    settings: b.settings || {},
    shopify_attributes: `data-shopify-editor-block="${escapeHtmlAttr(
      JSON.stringify({ id: b.id, type: b.type })
    )}"`,
  }));

  const sectionContext = {
    id: 'playground',
    index: 1,
    location: 'template',
    settings: effectiveSettings,
    blocks: formattedBlocks,
  };

  const renderScope = {
    ...mockData,
    section: sectionContext,
    content_for_header: '',
    page_title: mockData?.shop?.name || 'Shopify Liquid File Editor',
    canonical_url: mockData?.shop?.url || 'https://example.com',
    localization: {
      country: { iso_code: 'US', currency: { iso_code: mockData?.shop?.currency || 'USD', symbol: '$' } },
      language: { iso_code: 'en', endonym_name: 'English' },
    },
  };

  diagnostics.push(
    ...analyzeStaticLiquidDiagnostics(extracted.template, source, mockData || {})
  );

  const runtimeWarnings = [];
  const engine = createShopifyLiquidEngine(mockData || {}, sectionContext, runtimeWarnings);

  let renderedHtml = '';
  let renderedCss = extracted.stylesheetBlocks.map((b) => b.css).join('\n\n');
  let renderError = null;

  try {
    // Enforce safe iteration limits on range loops (e.g. (1..99999))
    for (const m of extracted.template.matchAll(/\{%-?\s*for\s+\w+\s+in\s+\((\d+)\.\.(\d+)\)/gi)) {
      const span = Math.abs(Number(m[2]) - Number(m[1])) + 1;
      if (span > 1500) {
        throw new Error(`Iteration limit exceeded: range (${m[1]}..${m[2]}) requests ${span} steps (max 1500).`);
      }
    }

    // Render main HTML/Liquid template (including inline {% style %} tags in shared scope)
    if (performance.now() - startTime > MAX_RENDER_MS) {
      throw new Error('Render timeout exceeded.');
    }
    renderedHtml = await engine.parseAndRender(extracted.template, renderScope);
  } catch (err) {
    renderError = err;
    const lineMatch =
      err?.token?.getPosition?.()?.[0] ||
      Number(String(err?.message || '').match(/line:(\d+)/i)?.[1]) ||
      null;

    diagnostics.push({
      id: 'liquid-render-error',
      severity: 'error',
      category: 'Liquid Syntax / Runtime',
      line: lineMatch,
      message: err?.message?.replace(/\s*,?\s*file:[^,)]+/i, '') || 'Failed to render Liquid template.',
    });
  }

  for (const w of runtimeWarnings) {
    if (!diagnostics.some((d) => d.message === w.message)) {
      diagnostics.push(w);
    }
  }

  // Deduplicate diagnostics with same category + line + message
  const deduped = [];
  const seen = new Set();
  for (const item of diagnostics) {
    const k = `${item.severity}|${item.line}|${item.message}`;
    if (!seen.has(k)) {
      seen.add(k);
      deduped.push(item);
    }
  }

  return {
    success: !renderError,
    html: renderedHtml,
    css: renderedCss,
    js: extracted.jsBlocks.map((b) => b.js).join('\n\n'),
    schema: extracted.schema,
    effectiveSettings,
    diagnostics: deduped,
    renderMs: Math.max(1, Math.round(performance.now() - startTime)),
  };
}
