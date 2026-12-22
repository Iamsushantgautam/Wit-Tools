import * as pdfjsLib from 'pdfjs-dist';
import JSZip from 'jszip';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

const EMU_PER_PIXEL = 9525;
const MAX_DOC_IMG_WIDTH_EMU = 5943600; // 6.5 inches (fits standard Letter/A4 margins)
const MAX_DOC_IMG_HEIGHT_EMU = 8229600; // 9.0 inches

function sanitizeXmlText(str) {
  if (!str) return '';
  let out = '';
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (
      code === 0x9 ||
      code === 0xa ||
      code === 0xd ||
      (code >= 0x20 && code <= 0xd7ff) ||
      (code >= 0xe000 && code <= 0xfffd)
    ) {
      out += str[i];
    }
  }
  return out
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function parsePageSelection(rangeText, totalPages) {
  if (!rangeText || !rangeText.trim()) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const chosen = new Set();
  const segments = rangeText.split(',');
  for (const seg of segments) {
    const part = seg.trim();
    if (!part) continue;
    if (part.includes('-')) {
      const [rawStart, rawEnd] = part.split('-').map((v) => parseInt(v.trim(), 10));
      if (Number.isFinite(rawStart) && Number.isFinite(rawEnd)) {
        const start = Math.max(1, Math.min(rawStart, rawEnd));
        const end = Math.min(totalPages, Math.max(rawStart, rawEnd));
        for (let p = start; p <= end; p += 1) {
          chosen.add(p);
        }
      }
    } else {
      const pageNum = parseInt(part, 10);
      if (Number.isFinite(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
        chosen.add(pageNum);
      }
    }
  }

  return Array.from(chosen).sort((a, b) => a - b);
}

export async function inspectPdfDocument(file) {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  return {
    numPages: pdf.numPages,
    pdf,
  };
}

function detectRunStyles(item, styles) {
  const styleMeta = styles?.[item.fontName] || {};
  const descriptor = `${item.fontName || ''} ${styleMeta.fontFamily || ''}`.toLowerCase();
  return {
    bold: /bold|black|heavy|semibold|demi|700|800|900/.test(descriptor),
    italic: /italic|oblique/.test(descriptor),
  };
}

export function groupTextItemsIntoLines(textContent) {
  const styles = textContent.styles || {};
  const spans = [];

  for (const item of textContent.items || []) {
    if (!item || typeof item.str !== 'string') continue;
    const text = item.str;
    if (!text.length) continue;

    const tx = item.transform || [1, 0, 0, 12, 0, 0];
    const fontSize = Math.max(6, Math.round((Math.hypot(tx[0], tx[1]) || Math.abs(tx[3]) || 11) * 10) / 10);
    const x = tx[4] || 0;
    const y = tx[5] || 0;
    const width = item.width || 0;
    const { bold, italic } = detectRunStyles(item, styles);

    spans.push({ str: text, x, y, width, fontSize, bold, italic, hasEOL: Boolean(item.hasEOL) });
  }

  if (!spans.length) return [];

  spans.sort((a, b) => {
    const dy = b.y - a.y;
    if (Math.abs(dy) > Math.max(a.fontSize, b.fontSize) * 0.45) {
      return dy;
    }
    return a.x - b.x;
  });

  const lines = [];
  for (const span of spans) {
    const current = lines[lines.length - 1];
    const tol = current ? Math.max(current.avgSize, span.fontSize) * 0.48 : 0;

    if (current && Math.abs(current.y - span.y) <= tol) {
      current.spans.push(span);
      current.avgSize = (current.avgSize + span.fontSize) / 2;
      current.maxSize = Math.max(current.maxSize, span.fontSize);
    } else {
      lines.push({
        y: span.y,
        avgSize: span.fontSize,
        maxSize: span.fontSize,
        spans: [span],
      });
    }
  }

  return lines.map((line) => {
    line.spans.sort((a, b) => a.x - b.x);
    const mergedRuns = [];
    let prevEndX = null;

    for (const sp of line.spans) {
      const gap = prevEndX !== null ? sp.x - prevEndX : 0;
      const needsSpace =
        prevEndX !== null &&
        gap > sp.fontSize * 0.18 &&
        !sp.str.startsWith(' ') &&
        mergedRuns.length > 0 &&
        !mergedRuns[mergedRuns.length - 1].text.endsWith(' ');

      const prefix = needsSpace ? ' ' : '';
      const last = mergedRuns[mergedRuns.length - 1];
      if (last && last.bold === sp.bold && last.italic === sp.italic) {
        last.text += `${prefix}${sp.str}`;
      } else {
        mergedRuns.push({
          text: `${prefix}${sp.str}`,
          bold: sp.bold,
          italic: sp.italic,
          fontSize: sp.fontSize,
        });
      }
      prevEndX = sp.x + sp.width;
    }

    const fullText = mergedRuns.map((r) => r.text).join('').replace(/\s+/g, ' ').trim();
    const minX = line.spans[0]?.x ?? 0;
    return {
      y: line.y,
      minX,
      fontSize: line.avgSize,
      runs: mergedRuns,
      text: fullText,
    };
  }).filter((line) => line.text.length > 0);
}

function getMedianFontSize(lines) {
  if (!lines.length) return 11;
  const sizes = lines.map((l) => l.fontSize).sort((a, b) => a - b);
  return sizes[Math.floor(sizes.length / 2)] || 11;
}

export function buildStructuredParagraphs(lines) {
  if (!lines.length) return [];
  const bodySize = getMedianFontSize(lines);
  const blocks = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const isBullet = /^([•●◦▪\-*]|(\d+[.)]))\s+/.test(line.text);
    const kind =
      line.fontSize >= bodySize * 1.42
        ? 'heading1'
        : line.fontSize >= bodySize * 1.16
          ? 'heading2'
          : isBullet
            ? 'list'
            : 'paragraph';

    const prevLine = lines[i - 1];
    const prevBlock = blocks[blocks.length - 1];
    const verticalGap = prevLine ? prevLine.y - line.y : 0;
    const sameFlow =
      prevBlock &&
      prevBlock.kind === 'paragraph' &&
      kind === 'paragraph' &&
      verticalGap > 0 &&
      verticalGap <= bodySize * 1.75 &&
      !/[.!?:]$/.test(prevBlock.text);

    if (sameFlow) {
      prevBlock.runs.push({ text: ' ', bold: false, italic: false, fontSize: bodySize });
      prevBlock.runs.push(...line.runs);
      prevBlock.text = `${prevBlock.text} ${line.text}`.trim();
    } else {
      blocks.push({
        kind,
        text: line.text,
        fontSize: line.fontSize,
        runs: line.runs.map((r) => ({ ...r })),
      });
    }
  }

  return blocks;
}

async function renderPageToPngBytes(page, scale = 1.85) {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) {
    throw new Error('Could not render PDF page image.');
  }
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const previewUrl = canvas.toDataURL('image/jpeg', 0.82);

  return {
    bytes,
    width: canvas.width,
    height: canvas.height,
    previewUrl,
  };
}

function buildContentTypesXml(hasImages) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  ${hasImages ? '<Default Extension="png" ContentType="image/png"/>' : ''}
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;
}

function buildRootRelsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
}

function buildDocumentRelsXml(mediaEntries) {
  const imageRels = mediaEntries
    .map(
      (entry) =>
        `  <Relationship Id="${entry.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${entry.filename}"/>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
${imageRels}
</Relationships>`;
}

function buildStylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
        <w:sz w:val="22"/>
        <w:szCs w:val="22"/>
        <w:color w:val="1F2430"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="140" w:line="276" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:spacing w:before="240" w:after="120"/>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:sz w:val="36"/>
      <w:szCs w:val="36"/>
      <w:color w:val="111827"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:spacing w:before="180" w:after="100"/>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:sz w:val="28"/>
      <w:szCs w:val="28"/>
      <w:color w:val="1F2937"/>
    </w:rPr>
  </w:style>
</w:styles>`;
}

function buildRunXml(run, overrideSizeHalfPts = null) {
  const safe = sanitizeXmlText(run.text);
  if (!safe) return '';
  const rPrParts = [];
  if (run.bold) rPrParts.push('<w:b/>');
  if (run.italic) rPrParts.push('<w:i/>');
  if (overrideSizeHalfPts) {
    rPrParts.push(`<w:sz w:val="${overrideSizeHalfPts}"/><w:szCs w:val="${overrideSizeHalfPts}"/>`);
  }
  const rPr = rPrParts.length ? `<w:rPr>${rPrParts.join('')}</w:rPr>` : '';
  return `<w:r>${rPr}<w:t xml:space="preserve">${safe}</w:t></w:r>`;
}

function buildParagraphXml(block) {
  if (block.kind === 'heading1') {
    const runsXml = block.runs.map((r) => buildRunXml({ ...r, bold: true }, 36)).join('');
    return `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr>${runsXml}</w:p>`;
  }
  if (block.kind === 'heading2') {
    const runsXml = block.runs.map((r) => buildRunXml({ ...r, bold: true }, 28)).join('');
    return `<w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr>${runsXml}</w:p>`;
  }
  if (block.kind === 'list') {
    const runsXml = block.runs.map((r) => buildRunXml(r)).join('');
    return `<w:p><w:pPr><w:ind w:left="360"/></w:pPr>${runsXml}</w:p>`;
  }
  const runsXml = block.runs.map((r) => buildRunXml(r)).join('');
  return `<w:p>${runsXml}</w:p>`;
}

function buildImageParagraphXml({ rId, widthPx, heightPx, docPrId, name }) {
  const scaleToFit = Math.min(
    MAX_DOC_IMG_WIDTH_EMU / (widthPx * EMU_PER_PIXEL),
    MAX_DOC_IMG_HEIGHT_EMU / (heightPx * EMU_PER_PIXEL)
  );
  const cx = Math.max(1, Math.round(widthPx * EMU_PER_PIXEL * scaleToFit));
  const cy = Math.max(1, Math.round(heightPx * EMU_PER_PIXEL * scaleToFit));

  return `<w:p>
  <w:pPr><w:jc w:val="center"/><w:spacing w:after="80"/></w:pPr>
  <w:r>
    <w:drawing>
      <wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
        <wp:extent cx="${cx}" cy="${cy}"/>
        <wp:docPr id="${docPrId}" name="${sanitizeXmlText(name)}"/>
        <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
          <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
            <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
              <pic:nvPicPr>
                <pic:cNvPr id="${docPrId}" name="${sanitizeXmlText(name)}"/>
                <pic:cNvPicPr/>
              </pic:nvPicPr>
              <pic:blipFill>
                <a:blip r:embed="${rId}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/>
                <a:stretch><a:fillRect/></a:stretch>
              </pic:blipFill>
              <pic:spPr>
                <a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>
                <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
              </pic:spPr>
            </pic:pic>
          </a:graphicData>
        </a:graphic>
      </wp:inline>
    </w:drawing>
  </w:r>
</w:p>`;
}

function buildDocumentXml(bodyChunks) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document
  xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
  xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <w:body>
${bodyChunks.join('\n')}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/>
    </w:sectPr>
  </w:body>
</w:document>`;
}

/**
 * Converts selected PDF pages into an OOXML .docx Blob plus structured preview data.
 */
export async function convertPdfToWordDocx({
  file,
  mode = 'editable', // 'editable' | 'layout'
  pageNumbers,
  includePageBreaks = true,
  onProgress,
}) {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const pagesToProcess =
    pageNumbers && pageNumbers.length
      ? pageNumbers
      : Array.from({ length: pdf.numPages }, (_, i) => i + 1);

  const bodyChunks = [];
  const mediaEntries = [];
  const previewPages = [];
  let totalWords = 0;
  let scannedFallbackPages = 0;

  for (let idx = 0; idx < pagesToProcess.length; idx += 1) {
    const pageNum = pagesToProcess[idx];
    const page = await pdf.getPage(pageNum);

    if (idx > 0 && includePageBreaks) {
      bodyChunks.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    }

    if (mode === 'layout') {
      const rendered = await renderPageToPngBytes(page, 2.0);
      const rId = `rIdImg${idx + 1}`;
      const filename = `page-${pageNum}.png`;
      mediaEntries.push({ rId, filename, bytes: rendered.bytes });

      bodyChunks.push(
        buildImageParagraphXml({
          rId,
          widthPx: rendered.width,
          heightPx: rendered.height,
          docPrId: idx + 1,
          name: filename,
        })
      );
      previewPages.push({
        pageNumber: pageNum,
        kind: 'image',
        previewUrl: rendered.previewUrl,
        blocks: [],
      });
    } else {
      const textContent = await page.getTextContent();
      const lines = groupTextItemsIntoLines(textContent);
      const blocks = buildStructuredParagraphs(lines);
      const rawChars = blocks.reduce((acc, b) => acc + b.text.length, 0);

      if (rawChars < 12) {
        // Scanned / image-only PDF page: embed rendered image so no page comes out blank
        scannedFallbackPages += 1;
        const rendered = await renderPageToPngBytes(page, 1.85);
        const rId = `rIdImg${mediaEntries.length + 1}`;
        const filename = `page-${pageNum}.png`;
        mediaEntries.push({ rId, filename, bytes: rendered.bytes });

        bodyChunks.push(
          buildImageParagraphXml({
            rId,
            widthPx: rendered.width,
            heightPx: rendered.height,
            docPrId: mediaEntries.length,
            name: filename,
          })
        );
        previewPages.push({
          pageNumber: pageNum,
          kind: 'image',
          previewUrl: rendered.previewUrl,
          blocks: [],
        });
      } else {
        for (const block of blocks) {
          bodyChunks.push(buildParagraphXml(block));
          totalWords += block.text.split(/\s+/).filter(Boolean).length;
        }
        previewPages.push({
          pageNumber: pageNum,
          kind: 'text',
          blocks,
        });
      }
    }

    onProgress?.(Math.round(((idx + 1) / pagesToProcess.length) * 100), pageNum, pagesToProcess.length);
  }

  if (!bodyChunks.length) {
    bodyChunks.push('<w:p><w:r><w:t></w:t></w:r></w:p>');
  }

  const zip = new JSZip();
  zip.file('[Content_Types].xml', buildContentTypesXml(mediaEntries.length > 0));
  zip.file('_rels/.rels', buildRootRelsXml());
  zip.file('word/_rels/document.xml.rels', buildDocumentRelsXml(mediaEntries));
  zip.file('word/styles.xml', buildStylesXml());
  zip.file('word/document.xml', buildDocumentXml(bodyChunks));

  for (const media of mediaEntries) {
    zip.file(`word/media/${media.filename}`, media.bytes);
  }

  const docxBlob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  const plainText = previewPages
    .filter((p) => p.kind === 'text')
    .map((p) => p.blocks.map((b) => b.text).join('\n\n'))
    .join('\n\n---\n\n');

  return {
    docxBlob,
    previewPages,
    plainText,
    totalPages: pagesToProcess.length,
    totalWords,
    scannedFallbackPages,
  };
}
