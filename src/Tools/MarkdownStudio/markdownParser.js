function slugifyHeading(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function isSafeUrl(url) {
  const clean = String(url || '').trim();
  if (!clean) return false;
  if (/^(https?:|mailto:|#|\/|\.)/i.test(clean)) return true;
  return !clean.includes(':');
}

const HTML_ENTITY_MAP = {
  nbsp: '\u00A0',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  middot: '·',
  bull: '•',
  ndash: '–',
  mdash: '—',
  copy: '©',
  reg: '®',
  trade: '™',
  hellip: '…',
};

function decodeHtmlEntities(text) {
  return String(text || '').replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (full, entity) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : full;
    }
    if (entity.startsWith('#')) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : full;
    }
    return Object.prototype.hasOwnProperty.call(HTML_ENTITY_MAP, entity)
      ? HTML_ENTITY_MAP[entity]
      : full;
  });
}

function extractSafeBlockStyle(styleAttr) {
  if (!styleAttr) return undefined;
  const out = {};
  const isSafeColor = (v) =>
    /^(#[0-9a-fA-F]{3,8}|rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)|[a-zA-Z]{3,20})$/.test(v);
  const colorMatch = styleAttr.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
  if (colorMatch && isSafeColor(colorMatch[1].trim())) {
    out.color = colorMatch[1].trim();
  }
  const bgMatch = styleAttr.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i);
  if (bgMatch && isSafeColor(bgMatch[1].trim())) {
    out.backgroundColor = bgMatch[1].trim();
    out.padding = '12px 16px';
    out.borderRadius = '6px';
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function parseHtmlAttributes(attrText) {
  const attrs = {};
  if (!attrText) return attrs;
  for (const m of attrText.matchAll(/([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/g)) {
    const rawVal = m[2] ?? m[3] ?? m[4] ?? '';
    attrs[m[1].toLowerCase()] = decodeHtmlEntities(rawVal);
  }
  return attrs;
}

function extractImageSize(attrs) {
  let width = attrs.width || null;
  let height = attrs.height || null;
  if (attrs.style) {
    const styleW = attrs.style.match(/(?:^|;)\s*width\s*:\s*([^;]+)/i);
    const styleH = attrs.style.match(/(?:^|;)\s*height\s*:\s*([^;]+)/i);
    if (!width && styleW) width = styleW[1].trim();
    if (!height && styleH) height = styleH[1].trim();
  }
  return { width, height };
}

export function parseInlineMarkdown(text) {
  const input = String(text || '');
  const tokens = [];
  let i = 0;

  const pushText = (str) => {
    if (!str) return;
    if (tokens.length > 0 && tokens[tokens.length - 1].type === 'text') {
      tokens[tokens.length - 1].value += str;
    } else {
      tokens.push({ type: 'text', value: str });
    }
  };

  while (i < input.length) {
    // Escaped char
    if (input[i] === '\\' && i + 1 < input.length) {
      pushText(input[i + 1]);
      i += 2;
      continue;
    }

    // HTML entity (&nbsp;, &amp;, &#39;, etc.)
    if (input[i] === '&') {
      const entMatch = input.slice(i).match(/^&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/);
      if (entMatch) {
        pushText(decodeHtmlEntities(entMatch[0]));
        i += entMatch[0].length;
        continue;
      }
    }

    // Inline <br> / <br/>
    if (/^<br\s*\/?>/i.test(input.slice(i))) {
      const m = input.slice(i).match(/^<br\s*\/?>/i);
      tokens.push({ type: 'br' });
      i += m[0].length;
      continue;
    }

    // HTML <picture>...</picture> (prefer its inner <img>)
    if (/^<picture\b/i.test(input.slice(i))) {
      const picMatch = input.slice(i).match(/^<picture\b[^>]*>([\s\S]*?)<\/picture>/i);
      if (picMatch) {
        const innerImgTag = picMatch[1].match(/<img\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>/i);
        if (innerImgTag) {
          const attrs = parseHtmlAttributes(innerImgTag[1]);
          if (isSafeUrl(attrs.src)) {
            const { width, height } = extractImageSize(attrs);
            tokens.push({
              type: 'image',
              alt: attrs.alt || '',
              src: attrs.src,
              width,
              height,
            });
          }
        }
        i += picMatch[0].length;
        continue;
      }
    }

    // HTML <a ...><img .../></a> or <a ...>text</a>
    if (/^<a\b/i.test(input.slice(i))) {
      const aMatch = input.slice(i).match(/^<a\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/a>/i);
      if (aMatch) {
        const aAttrs = parseHtmlAttributes(aMatch[1]);
        const href = aAttrs.href || '';
        const inner = aMatch[2].trim();
        const innerImg = inner.match(/^<img\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>$/i);
        if (innerImg && isSafeUrl(href)) {
          const imgAttrs = parseHtmlAttributes(innerImg[1]);
          if (isSafeUrl(imgAttrs.src)) {
            const { width, height } = extractImageSize(imgAttrs);
            tokens.push({
              type: 'linkedImage',
              alt: imgAttrs.alt || '',
              src: imgAttrs.src,
              href,
              width,
              height,
            });
            i += aMatch[0].length;
            continue;
          }
        }
        if (isSafeUrl(href)) {
          tokens.push({
            type: 'link',
            children: parseInlineMarkdown(inner),
            href,
          });
          i += aMatch[0].length;
          continue;
        }
      }
    }

    // HTML <img ...>
    if (/^<img\b/i.test(input.slice(i))) {
      const imgTag = input.slice(i).match(/^<img\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>/i);
      if (imgTag) {
        const attrs = parseHtmlAttributes(imgTag[1]);
        if (isSafeUrl(attrs.src)) {
          const { width, height } = extractImageSize(attrs);
          tokens.push({
            type: 'image',
            alt: attrs.alt || '',
            src: attrs.src,
            width,
            height,
          });
          i += imgTag[0].length;
          continue;
        }
      }
    }

    // Inline HTML tags: <b>, <strong>, <i>, <em>, <code>, <kbd>, <span>, <sub>, <sup>, <s>, <u>
    const inlineHtml = input
      .slice(i)
      .match(/^<(strong|b|em|i|code|kbd|span|sub|sup|s|u)\b[^>]*>([\s\S]*?)<\/\1>/i);
    if (inlineHtml) {
      const tag = inlineHtml[1].toLowerCase();
      if (tag === 'code') {
        tokens.push({ type: 'code', value: inlineHtml[2] });
      } else if (tag === 'strong' || tag === 'b') {
        tokens.push({ type: 'strong', children: parseInlineMarkdown(inlineHtml[2]) });
      } else if (tag === 'em' || tag === 'i') {
        tokens.push({ type: 'em', children: parseInlineMarkdown(inlineHtml[2]) });
      } else if (tag === 's') {
        tokens.push({ type: 'del', children: parseInlineMarkdown(inlineHtml[2]) });
      } else {
        tokens.push(...parseInlineMarkdown(inlineHtml[2]));
      }
      i += inlineHtml[0].length;
      continue;
    }

    // Linked image badge: [![alt](img)](href)
    if (input.startsWith('[![', i)) {
      const badgeMatch = input
        .slice(i)
        .match(/^\[!\[([^\]]*)\]\(([^)\s]+(?:\s+"[^"]*")?)\)\]\(([^)\s]+)\)/);
      if (badgeMatch) {
        const imgUrl = badgeMatch[2].replace(/\s+"[^"]*"$/, '');
        if (isSafeUrl(imgUrl) && isSafeUrl(badgeMatch[3])) {
          tokens.push({
            type: 'linkedImage',
            alt: badgeMatch[1],
            src: imgUrl,
            href: badgeMatch[3],
          });
          i += badgeMatch[0].length;
          continue;
        }
      }
    }

    // Inline image: ![alt](url)
    if (input.startsWith('![', i)) {
      const imgMatch = input.slice(i).match(/^!\[([^\]]*)\]\(([^)\s]+(?:\s+"[^"]*")?)\)/);
      if (imgMatch) {
        const imgUrl = imgMatch[2].replace(/\s+"[^"]*"$/, '');
        if (isSafeUrl(imgUrl)) {
          tokens.push({ type: 'image', alt: imgMatch[1], src: imgUrl });
          i += imgMatch[0].length;
          continue;
        }
      }
    }

    // Link: [label](url)
    if (input[i] === '[') {
      const linkMatch = input.slice(i).match(/^\[([^\]]+)\]\(([^)\s]+(?:\s+"[^"]*")?)\)/);
      if (linkMatch) {
        const href = linkMatch[2].replace(/\s+"[^"]*"$/, '');
        if (isSafeUrl(href)) {
          tokens.push({
            type: 'link',
            children: parseInlineMarkdown(linkMatch[1]),
            href,
          });
          i += linkMatch[0].length;
          continue;
        }
      }
    }

    // Inline code: `code`
    if (input[i] === '`') {
      const endTick = input.indexOf('`', i + 1);
      if (endTick > i) {
        tokens.push({ type: 'code', value: input.slice(i + 1, endTick) });
        i = endTick + 1;
        continue;
      }
    }

    // Bold: **text** or __text__
    if (input.startsWith('**', i) || input.startsWith('__', i)) {
      const delim = input.slice(i, i + 2);
      const closeIdx = input.indexOf(delim, i + 2);
      if (closeIdx > i + 2) {
        tokens.push({
          type: 'strong',
          children: parseInlineMarkdown(input.slice(i + 2, closeIdx)),
        });
        i = closeIdx + 2;
        continue;
      }
    }

    // Strikethrough: ~~text~~
    if (input.startsWith('~~', i)) {
      const closeIdx = input.indexOf('~~', i + 2);
      if (closeIdx > i + 2) {
        tokens.push({
          type: 'del',
          children: parseInlineMarkdown(input.slice(i + 2, closeIdx)),
        });
        i = closeIdx + 2;
        continue;
      }
    }

    // Italic: *text* or _text_
    if ((input[i] === '*' || input[i] === '_') && input[i + 1] !== ' ') {
      const delim = input[i];
      const closeIdx = input.indexOf(delim, i + 1);
      if (closeIdx > i + 1 && input[closeIdx - 1] !== ' ') {
        tokens.push({
          type: 'em',
          children: parseInlineMarkdown(input.slice(i + 1, closeIdx)),
        });
        i = closeIdx + 1;
        continue;
      }
    }

    pushText(input[i]);
    i++;
  }

  return tokens;
}

function splitTableCells(rowLine) {
  let trimmed = rowLine.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((c) => c.trim());
}

function isTableDivider(line) {
  const cells = splitTableCells(line);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

export function parseMarkdownBlocks(rawText) {
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Ignore HTML comments (e.g. <!-- ... -->)
    if (trimmed.startsWith('<!--')) {
      while (i < lines.length && !lines[i].includes('-->')) i++;
      i++;
      continue;
    }

    // Standalone HTML <hr> / <hr/>
    if (/^<hr\s*\/?>$/i.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // HTML Heading / Paragraph / Aligned Div block: <h1..h6>, <p>, <div align="...">
    const htmlBlockOpen = trimmed.match(/^<(h[1-6]|p|div)\b([^>]*)>([\s\S]*)$/i);
    if (htmlBlockOpen) {
      const tagName = htmlBlockOpen[1].toLowerCase();
      const attrs = parseHtmlAttributes(htmlBlockOpen[2]);
      const align = /^(center|right|left)$/i.test(attrs.align || '') ? attrs.align.toLowerCase() : undefined;
      const blockStyle = extractSafeBlockStyle(attrs.style);

      let collected = htmlBlockOpen[3];
      const findBalancedClose = (text) => {
        let depth = 1;
        const combined = new RegExp(`<(/?)${tagName}\\b[^>]*>`, 'gi');
        for (const m of text.matchAll(combined)) {
          if (m[1] === '/') depth--;
          else depth++;
          if (depth === 0) return m.index;
        }
        return -1;
      };

      let closeIdx = findBalancedClose(collected);
      while (closeIdx === -1 && i + 1 < lines.length) {
        i++;
        collected += `\n${lines[i]}`;
        closeIdx = findBalancedClose(collected);
      }
      const innerHtml = closeIdx !== -1 ? collected.slice(0, closeIdx).trim() : collected.trim();
      i++;

      if (tagName.startsWith('h')) {
        const level = Number(tagName[1]);
        const plain = innerHtml.replace(/<[^>]+>/g, '').trim();
        blocks.push({
          type: 'heading',
          level,
          align,
          style: blockStyle,
          id: slugifyHeading(plain),
          text: plain,
          tokens: parseInlineMarkdown(innerHtml),
        });
      } else if (tagName === 'div') {
        const innerBlocks = parseMarkdownBlocks(innerHtml);
        if (blockStyle) {
          blocks.push({
            type: 'styledBox',
            align,
            style: blockStyle,
            children: innerBlocks,
          });
        } else {
          if (align) {
            innerBlocks.forEach((b) => {
              if (!b.align) b.align = align;
            });
          }
          blocks.push(...innerBlocks);
        }
      } else {
        blocks.push({
          type: 'paragraph',
          align,
          style: blockStyle,
          tokens: parseInlineMarkdown(innerHtml.replace(/\n+/g, ' ')),
        });
      }
      continue;
    }

    // Fenced code block
    const fenceMatch = trimmed.match(/^```([A-Za-z0-9_+-]*)/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || '';
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push({ type: 'code', lang, value: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^([-*_])\1{2,}$/.test(trimmed.replace(/\s+/g, ''))) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Heading (# to ######)
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      blocks.push({
        type: 'heading',
        level,
        id: slugifyHeading(text),
        text,
        tokens: parseInlineMarkdown(text),
      });
      i++;
      continue;
    }

    // Table (header + separator row)
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      lines[i + 1].includes('|') &&
      isTableDivider(lines[i + 1])
    ) {
      const headers = splitTableCells(line).map((c) => parseInlineMarkdown(c));
      const alignments = splitTableCells(lines[i + 1]).map((c) => {
        if (c.startsWith(':') && c.endsWith(':')) return 'center';
        if (c.endsWith(':')) return 'right';
        return 'left';
      });
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        rows.push(splitTableCells(lines[i]).map((c) => parseInlineMarkdown(c)));
        i++;
      }
      blocks.push({ type: 'table', headers, alignments, rows });
      continue;
    }

    // Blockquote / GitHub Alert
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      const firstLine = (quoteLines[0] || '').trim();
      const alertMatch = firstLine.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i);
      if (alertMatch) {
        const alertType = alertMatch[1].toUpperCase();
        const rest = [firstLine.replace(alertMatch[0], '').trim(), ...quoteLines.slice(1)]
          .filter(Boolean)
          .join('\n');
        blocks.push({
          type: 'alert',
          alertType,
          children: parseMarkdownBlocks(rest),
        });
      } else {
        blocks.push({
          type: 'blockquote',
          children: parseMarkdownBlocks(quoteLines.join('\n')),
        });
      }
      continue;
    }

    // Unordered or Task List
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        const content = lines[i].replace(/^\s*[-*+]\s+/, '');
        const taskMatch = content.match(/^\[( |x|X)\]\s+(.*)$/);
        if (taskMatch) {
          items.push({
            checked: taskMatch[1].toLowerCase() === 'x',
            isTask: true,
            tokens: parseInlineMarkdown(taskMatch[2]),
          });
        } else {
          items.push({
            isTask: false,
            tokens: parseInlineMarkdown(content),
          });
        }
        i++;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered List
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const content = lines[i].replace(/^\s*\d+\.\s+/, '');
        items.push({ isTask: false, tokens: parseInlineMarkdown(content) });
        i++;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^```/.test(lines[i].trim()) &&
      !/^#{1,6}\s+/.test(lines[i].trim()) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith('>') &&
      !/^([-*_])\1{2,}$/.test(lines[i].trim().replace(/\s+/g, '')) &&
      !/^<(h[1-6]|p|div|hr\b|!--)/i.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', tokens: parseInlineMarkdown(paraLines.join(' ')) });
    }
  }

  return blocks;
}

export function extractHeadings(markdownText) {
  return parseMarkdownBlocks(markdownText)
    .filter((b) => b.type === 'heading' && b.level <= 3)
    .map((b) => ({ id: b.id, level: b.level, text: b.text }));
}

function parseListLiteral(raw) {
  return raw
    .split(',')
    .map((item) => item.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);
}

function parsePieGraph(lines) {
  let title = 'Distribution Chart';
  const slices = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /^%%/.test(line)) continue;
    const inlinePieTitle = line.match(/^pie(?:\s+showData)?\s+title\s+(.+)$/i);
    if (inlinePieTitle) {
      title = inlinePieTitle[1].replace(/^["']|["']$/g, '').trim();
      continue;
    }
    if (/^pie(?:\s+showData)?$/i.test(line)) continue;
    if (/^title\s+/i.test(line)) {
      title = line.replace(/^title\s+:?\s*/i, '').replace(/^["']|["']$/g, '').trim();
      continue;
    }

    const sliceMatch = line.match(/^"?([^":]+?)"?\s*:\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (sliceMatch) {
      const val = Number.parseFloat(sliceMatch[2]);
      if (Number.isFinite(val) && val > 0) {
        slices.push({ label: sliceMatch[1].trim(), value: val });
      }
    }
  }

  if (slices.length === 0) return null;
  return { kind: 'pie', title, slices };
}

function parseXYGraph(lines, defaultKind = 'bar') {
  let kind = defaultKind === 'line' ? 'line' : 'bar';
  let title = '';
  let labels = [];
  const series = [];
  const kvPairs = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /^%%/.test(line) || /^xychart(?:-beta)?$/i.test(line)) continue;

    const typeMatch = line.match(/^type\s*:\s*(bar|line|pie)\s*$/i);
    if (typeMatch) {
      kind = typeMatch[1].toLowerCase();
      continue;
    }

    const titleMatch = line.match(/^title\s*:?\s*(.+)$/i);
    if (titleMatch) {
      title = titleMatch[1].replace(/^["']|["']$/g, '').trim();
      continue;
    }

    const xAxisMatch = line.match(/^x-axis\s*\[([^\]]+)\]/i);
    if (xAxisMatch) {
      labels = parseListLiteral(xAxisMatch[1]);
      continue;
    }

    const seriesMatch = line.match(/^(bar|line)(?:\s+"([^"]+)")?\s*\[([^\]]+)\]/i);
    if (seriesMatch) {
      const sType = seriesMatch[1].toLowerCase();
      const sName = seriesMatch[2] || (sType === 'line' ? 'Trend' : 'Values');
      const values = parseListLiteral(seriesMatch[3])
        .map((v) => Number.parseFloat(v))
        .filter((v) => Number.isFinite(v));
      if (values.length > 0) {
        series.push({ type: sType, name: sName, values });
        kind = sType;
      }
      continue;
    }

    const kvMatch = line.match(/^"?([^":]+?)"?\s*:\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (kvMatch) {
      const val = Number.parseFloat(kvMatch[2]);
      if (Number.isFinite(val)) {
        kvPairs.push({ label: kvMatch[1].trim(), value: val });
      }
    }
  }

  if (series.length > 0) {
    const count = Math.max(labels.length, ...series.map((s) => s.values.length));
    const finalLabels = Array.from({ length: count }, (_, idx) => labels[idx] || `#${idx + 1}`);
    return {
      kind,
      title: title || (kind === 'line' ? 'Line Graph' : 'Bar Graph'),
      labels: finalLabels,
      series,
    };
  }

  if (kvPairs.length > 0) {
    return {
      kind: kind === 'pie' ? 'bar' : kind,
      title: title || (kind === 'line' ? 'Line Graph' : 'Bar Graph'),
      labels: kvPairs.map((p) => p.label),
      series: [{ type: kind === 'line' ? 'line' : 'bar', name: 'Value', values: kvPairs.map((p) => p.value) }],
    };
  }

  return null;
}

function parseNodeToken(rawToken) {
  const token = rawToken.trim();
  const patterns = [
    /^([a-zA-Z0-9_-]+)\s*\[\((.+)\)\]$/,
    /^([a-zA-Z0-9_-]+)\s*\[\[(.+)\]\]$/,
    /^([a-zA-Z0-9_-]+)\s*\(\((.+)\)\)$/,
    /^([a-zA-Z0-9_-]+)\s*\[(.+)\]$/,
    /^([a-zA-Z0-9_-]+)\s*\((.+)\)$/,
    /^([a-zA-Z0-9_-]+)\s*\{(.+)\}$/,
  ];

  for (const re of patterns) {
    const m = token.match(re);
    if (m) {
      return {
        id: m[1].trim(),
        label: m[2].trim().replace(/^["']|["']$/g, ''),
      };
    }
  }

  const cleanId = token.replace(/^["']|["']$/g, '').split(/\s+/)[0] || token;
  return { id: cleanId, label: cleanId };
}

function parseFlowchartGraph(lines) {
  const firstLine = (lines[0] || '').trim();
  const dirMatch = firstLine.match(/^(?:flowchart|graph)\s+(LR|RL|TD|TB|BT)\b/i);
  const direction = dirMatch ? dirMatch[1].toUpperCase() : 'LR';
  const isVertical = direction === 'TD' || direction === 'TB' || direction === 'BT';

  const nodesMap = new Map();
  const edges = [];

  const ensureNode = (rawTok) => {
    const parsed = parseNodeToken(rawTok);
    if (!parsed.id) return null;
    if (!nodesMap.has(parsed.id)) {
      nodesMap.set(parsed.id, { id: parsed.id, label: parsed.label });
    } else if (parsed.label !== parsed.id) {
      nodesMap.get(parsed.id).label = parsed.label;
    }
    return parsed.id;
  };

  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx].trim();
    if (!line || /^%%/.test(line)) continue;
    if (idx === 0 && /^(?:flowchart|graph)\b/i.test(line)) continue;
    if (/^(?:subgraph|end|style|classDef|class|linkStyle)\b/i.test(line)) continue;

    const edgeRe = /\s+(-->|-.->|==>|--[^>]+-->)\s*(?:\|([^|]+)\|)?\s*/g;
    if (edgeRe.test(line)) {
      edgeRe.lastIndex = 0;
      const parts = [];
      let lastIdx = 0;
      let match;
      while ((match = edgeRe.exec(line)) !== null) {
        const nodeText = line.slice(lastIdx, match.index).trim();
        let edgeLabel = (match[2] || '').trim();
        if (!edgeLabel && /^--\s+(.+?)\s+-->$/.test(match[1])) {
          edgeLabel = match[1].replace(/^--\s+|\s+-->$/g, '').trim();
        }
        parts.push({ nodeText, edgeLabel });
        lastIdx = match.index + match[0].length;
      }
      const tailText = line.slice(lastIdx).trim();
      if (tailText) {
        parts.push({ nodeText: tailText, edgeLabel: '' });
      }

      for (let p = 0; p < parts.length - 1; p += 1) {
        const fromId = ensureNode(parts[p].nodeText);
        const toId = ensureNode(parts[p + 1].nodeText);
        if (fromId && toId) {
          edges.push({ from: fromId, to: toId, label: parts[p].edgeLabel });
        }
      }
      continue;
    }

    if (/^[a-zA-Z0-9_-]+\s*[[({]/.test(line)) {
      ensureNode(line);
    }
  }

  const nodes = Array.from(nodesMap.values());
  if (nodes.length === 0 || (edges.length === 0 && nodes.length < 2)) {
    return null;
  }

  const inDegree = new Map(nodes.map((n) => [n.id, 0]));
  const adj = new Map(nodes.map((n) => [n.id, []]));
  for (const edge of edges) {
    if (adj.has(edge.from) && inDegree.has(edge.to)) {
      adj.get(edge.from).push(edge.to);
      inDegree.set(edge.to, inDegree.get(edge.to) + 1);
    }
  }

  const levelMap = new Map(nodes.map((n) => [n.id, 0]));
  const queue = nodes.filter((n) => inDegree.get(n.id) === 0).map((n) => n.id);
  if (queue.length === 0 && nodes[0]) queue.push(nodes[0].id);

  const visitedCount = new Map();
  while (queue.length > 0) {
    const curr = queue.shift();
    const currLv = levelMap.get(curr) || 0;
    for (const nxt of adj.get(curr) || []) {
      const seen = (visitedCount.get(`${curr}->${nxt}`) || 0) + 1;
      if (seen > 2) continue;
      visitedCount.set(`${curr}->${nxt}`, seen);
      if ((levelMap.get(nxt) || 0) < currLv + 1) {
        levelMap.set(nxt, currLv + 1);
        queue.push(nxt);
      }
    }
  }

  return {
    kind: 'flowchart',
    title: 'Flowchart Diagram',
    isVertical,
    nodes: nodes.map((n) => ({ ...n, level: levelMap.get(n.id) || 0 })),
    edges,
  };
}

export function parseGraphSpec(lang, value) {
  const cleanLang = String(lang || '').trim().toLowerCase();
  const lines = String(value || '').split(/\r?\n/);
  const firstNonEmpty = (lines.find((l) => l.trim() && !/^%%/.test(l.trim())) || '').trim();

  if (!['mermaid', 'chart', 'graph', 'bar', 'line', 'pie'].includes(cleanLang)) {
    return null;
  }

  if (cleanLang === 'pie' || /^pie\b/i.test(firstNonEmpty)) {
    return parsePieGraph(lines);
  }

  if (
    /^xychart(?:-beta)?\b/i.test(firstNonEmpty) ||
    cleanLang === 'chart' ||
    cleanLang === 'bar' ||
    cleanLang === 'line'
  ) {
    if (lines.some((l) => /^type\s*:\s*pie/i.test(l.trim()))) {
      return parsePieGraph(lines);
    }
    return parseXYGraph(lines, cleanLang === 'line' ? 'line' : 'bar');
  }

  if (cleanLang === 'graph' || /^(?:flowchart|graph)\b/i.test(firstNonEmpty)) {
    return parseFlowchartGraph(lines);
  }

  return null;
}
