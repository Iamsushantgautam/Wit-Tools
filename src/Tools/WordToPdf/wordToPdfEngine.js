import JSZip from 'jszip';
import { jsPDF } from 'jspdf';

const TWIPS_PER_POINT = 20;
const EMU_PER_POINT = 12700;

function parseXml(xmlText) {
  return new DOMParser().parseFromString(xmlText, 'application/xml');
}

function getElementsByLocalName(root, localName) {
  if (!root) return [];
  const all = root.getElementsByTagName('*');
  const out = [];
  for (let i = 0; i < all.length; i += 1) {
    if (all[i].localName === localName) out.push(all[i]);
  }
  return out;
}

function getFirstDirectChild(parent, localName) {
  if (!parent?.children) return null;
  for (let i = 0; i < parent.children.length; i += 1) {
    if (parent.children[i].localName === localName) return parent.children[i];
  }
  return null;
}

function getDirectChildren(parent, localName) {
  if (!parent?.children) return [];
  const out = [];
  for (let i = 0; i < parent.children.length; i += 1) {
    if (parent.children[i].localName === localName) out.push(parent.children[i]);
  }
  return out;
}

function attr(node, name) {
  if (!node) return null;
  return (
    node.getAttribute(`w:${name}`) ||
    node.getAttribute(name) ||
    node.getAttribute(`r:${name}`) ||
    null
  );
}

function hexToRgb(hex) {
  const clean = (hex || '111827').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return [17, 24, 39];
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

async function readRelsMap(zip) {
  const relsFile = zip.file('word/_rels/document.xml.rels');
  const map = {};
  if (!relsFile) return map;
  const doc = parseXml(await relsFile.async('string'));
  for (const rel of getElementsByLocalName(doc, 'Relationship')) {
    const id = rel.getAttribute('Id');
    const target = rel.getAttribute('Target');
    if (id && target) {
      map[id] = target.startsWith('/') ? target.slice(1) : `word/${target.replace(/^\.\//, '')}`;
    }
  }
  return map;
}

async function readStylesMap(zip) {
  const stylesFile = zip.file('word/styles.xml');
  const map = {};
  if (!stylesFile) return map;
  const doc = parseXml(await stylesFile.async('string'));
  for (const st of getElementsByLocalName(doc, 'style')) {
    const id = attr(st, 'styleId');
    if (!id) continue;
    const rPr = getFirstDirectChild(st, 'rPr');
    const szNode = getFirstDirectChild(rPr, 'sz');
    const bNode = getFirstDirectChild(rPr, 'b');
    const iNode = getFirstDirectChild(rPr, 'i');
    const colorNode = getFirstDirectChild(rPr, 'color');
    const nameNode = getFirstDirectChild(st, 'name');

    map[id] = {
      name: (attr(nameNode, 'val') || id).toLowerCase(),
      fontSize: szNode && attr(szNode, 'val') ? Number(attr(szNode, 'val')) / 2 : null,
      bold: Boolean(bNode && attr(bNode, 'val') !== '0'),
      italic: Boolean(iNode && attr(iNode, 'val') !== '0'),
      color: attr(colorNode, 'val'),
    };
  }
  return map;
}

async function readNumberingTypes(zip) {
  const numFile = zip.file('word/numbering.xml');
  const abstractMap = {};
  const numIdToFormat = {};
  if (!numFile) return numIdToFormat;

  const doc = parseXml(await numFile.async('string'));
  for (const abs of getElementsByLocalName(doc, 'abstractNum')) {
    const absId = attr(abs, 'abstractNumId');
    const lvl = getElementsByLocalName(abs, 'lvl')[0];
    const numFmt = getFirstDirectChild(lvl, 'numFmt');
    if (absId) {
      abstractMap[absId] = attr(numFmt, 'val') || 'bullet';
    }
  }
  for (const num of getElementsByLocalName(doc, 'num')) {
    const numId = attr(num, 'numId');
    const absRef = getFirstDirectChild(num, 'abstractNumId');
    const absId = attr(absRef, 'val');
    if (numId && absId) {
      numIdToFormat[numId] = abstractMap[absId] || 'bullet';
    }
  }
  return numIdToFormat;
}

async function mediaToPdfImage(bytes, ext) {
  const clean = (ext || 'png').toLowerCase();
  const mime =
    clean === 'jpg' || clean === 'jpeg'
      ? 'image/jpeg'
      : clean === 'webp'
        ? 'image/webp'
        : clean === 'svg'
          ? 'image/svg+xml'
          : 'image/png';

  const blob = new Blob([bytes], { type: mime });
  const blobUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unsupported image'));
      el.src = blobUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, img.naturalWidth || 600);
    canvas.height = Math.max(1, img.naturalHeight || 400);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    if (mime === 'image/jpeg') {
      return {
        dataUrl: canvas.toDataURL('image/jpeg', 0.92),
        format: 'JPEG',
        natW: canvas.width,
        natH: canvas.height,
      };
    }
    return {
      dataUrl: canvas.toDataURL('image/png'),
      format: 'PNG',
      natW: canvas.width,
      natH: canvas.height,
    };
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

function getParagraphHeadingDefaults(styleInfo) {
  const name = styleInfo?.name || '';
  if (name === 'title') return { size: 22, bold: true, spaceBefore: 6, spaceAfter: 10 };
  if (name === 'subtitle') return { size: 14, bold: false, spaceBefore: 2, spaceAfter: 10 };
  if (name.includes('heading 1') || name === 'heading1') return { size: 18, bold: true, spaceBefore: 10, spaceAfter: 6 };
  if (name.includes('heading 2') || name === 'heading2') return { size: 14.5, bold: true, spaceBefore: 8, spaceAfter: 5 };
  if (name.includes('heading 3') || name === 'heading3') return { size: 12.5, bold: true, spaceBefore: 6, spaceAfter: 4 };
  return {
    size: styleInfo?.fontSize || 11,
    bold: Boolean(styleInfo?.bold),
    spaceBefore: 0,
    spaceAfter: 6,
  };
}

function extractParagraphModel(pNode, stylesMap, numFormats) {
  const pPr = getFirstDirectChild(pNode, 'pPr');
  const pStyleId = attr(getFirstDirectChild(pPr, 'pStyle'), 'val');
  const styleInfo = pStyleId ? stylesMap[pStyleId] : null;
  const headingDefaults = getParagraphHeadingDefaults(styleInfo);

  const alignVal = attr(getFirstDirectChild(pPr, 'jc'), 'val') || 'left';
  const numPr = getFirstDirectChild(pPr, 'numPr');
  const numId = attr(getFirstDirectChild(numPr, 'numId'), 'val');
  const ilvl = Number(attr(getFirstDirectChild(numPr, 'ilvl'), 'val') || 0);
  const numFmt = numId ? numFormats[numId] || 'bullet' : null;

  let hasPageBreak = false;
  let fullText = '';
  let primarySize = headingDefaults.size;
  let primaryBold = headingDefaults.bold;
  let primaryItalic = Boolean(styleInfo?.italic);
  let primaryColor = styleInfo?.color || '111827';
  let capturedStyle = false;
  const drawings = [];

  const runNodes = getDirectChildren(pNode, 'r');
  for (const rNode of runNodes) {
    const rPr = getFirstDirectChild(rNode, 'rPr');
    for (const br of getDirectChildren(rNode, 'br')) {
      if (attr(br, 'type') === 'page') hasPageBreak = true;
      else fullText += '\n';
    }

    for (const dr of getDirectChildren(rNode, 'drawing')) {
      const blip = getElementsByLocalName(dr, 'blip')[0];
      const rId =
        blip?.getAttribute('r:embed') ||
        blip?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed');
      const extent = getElementsByLocalName(dr, 'extent')[0];
      if (rId) {
        drawings.push({
          rId,
          widthPt: extent ? Number(extent.getAttribute('cx') || 0) / EMU_PER_POINT : null,
          heightPt: extent ? Number(extent.getAttribute('cy') || 0) / EMU_PER_POINT : null,
        });
      }
    }

    if (getDirectChildren(rNode, 'tab').length > 0) {
      fullText += '    ';
    }

    for (const tNode of getDirectChildren(rNode, 't')) {
      const chunk = tNode.textContent || '';
      if (!chunk) continue;
      if (!capturedStyle) {
        capturedStyle = true;
        const szVal = attr(getFirstDirectChild(rPr, 'sz'), 'val');
        if (szVal) primarySize = Math.max(7, Math.min(48, Number(szVal) / 2));
        const bNode = getFirstDirectChild(rPr, 'b');
        if (bNode) primaryBold = attr(bNode, 'val') !== '0';
        const iNode = getFirstDirectChild(rPr, 'i');
        if (iNode) primaryItalic = attr(iNode, 'val') !== '0';
        const cVal = attr(getFirstDirectChild(rPr, 'color'), 'val');
        if (cVal && cVal !== 'auto') primaryColor = cVal;
      }
      fullText += chunk;
    }
  }

  return {
    text: fullText.replace(/\r/g, ''),
    fontSize: primarySize,
    bold: primaryBold,
    italic: primaryItalic,
    color: primaryColor,
    align: alignVal,
    numFmt,
    numId,
    ilvl,
    spaceBefore: headingDefaults.spaceBefore,
    spaceAfter: headingDefaults.spaceAfter,
    hasPageBreak,
    drawings,
  };
}

export async function inspectDocxFile(file) {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('This file is not a valid Word (.docx) document.');
  }

  const docXml = parseXml(await docFile.async('string'));
  const body = getElementsByLocalName(docXml, 'body')[0];
  if (!body) {
    throw new Error('Could not read document body from this .docx file.');
  }

  return { zip, docXml, body };
}

export async function convertWordToPdf({ file, onProgress }) {
  const { zip, body } = await inspectDocxFile(file);
  const relsMap = await readRelsMap(zip);
  const stylesMap = await readStylesMap(zip);
  const numFormats = await readNumberingTypes(zip);

  const sectPr = getFirstDirectChild(body, 'sectPr');
  const pgSz = getFirstDirectChild(sectPr, 'pgSz');
  const pgMar = getFirstDirectChild(sectPr, 'pgMar');

  const pageW = pgSz && attr(pgSz, 'w') ? Number(attr(pgSz, 'w')) / TWIPS_PER_POINT : 612;
  const pageH = pgSz && attr(pgSz, 'h') ? Number(attr(pgSz, 'h')) / TWIPS_PER_POINT : 792;
  const marginTop = pgMar && attr(pgMar, 'top') ? Number(attr(pgMar, 'top')) / TWIPS_PER_POINT : 56;
  const marginBottom = pgMar && attr(pgMar, 'bottom') ? Number(attr(pgMar, 'bottom')) / TWIPS_PER_POINT : 56;
  const marginLeft = pgMar && attr(pgMar, 'left') ? Number(attr(pgMar, 'left')) / TWIPS_PER_POINT : 56;
  const marginRight = pgMar && attr(pgMar, 'right') ? Number(attr(pgMar, 'right')) / TWIPS_PER_POINT : 56;

  const contentW = Math.max(120, pageW - marginLeft - marginRight);
  const orientation = pageW > pageH ? 'landscape' : 'portrait';

  const pdf = new jsPDF({
    orientation,
    unit: 'pt',
    format: [pageW, pageH],
    compress: true,
  });

  let cursorY = marginTop;
  let pageTotal = 1;
  const listCounters = {};

  const ensureSpace = (neededHeight) => {
    if (cursorY + neededHeight > pageH - marginBottom) {
      pdf.addPage([pageW, pageH], orientation);
      pageTotal += 1;
      cursorY = marginTop;
    }
  };

  const children = Array.from(body.children || []).filter(
    (node) => node.localName === 'p' || node.localName === 'tbl'
  );
  const totalNodes = Math.max(1, children.length);

  for (let i = 0; i < children.length; i += 1) {
    const node = children[i];

    if (node.localName === 'p') {
      const pModel = extractParagraphModel(node, stylesMap, numFormats);

      if (pModel.hasPageBreak && cursorY > marginTop + 2) {
        pdf.addPage([pageW, pageH], orientation);
        pageTotal += 1;
        cursorY = marginTop;
      }

      // Embedded images
      for (const drawing of pModel.drawings) {
        const mediaPath = relsMap[drawing.rId];
        const mediaFile = mediaPath ? zip.file(mediaPath) : null;
        if (!mediaFile) continue;

        try {
          const bytes = await mediaFile.async('uint8array');
          const ext = mediaPath.split('.').pop();
          const imgData = await mediaToPdfImage(bytes, ext);

          let drawW = drawing.widthPt || imgData.natW * 0.75;
          let drawH = drawing.heightPt || imgData.natH * 0.75;
          const maxImgH = pageH - marginTop - marginBottom - 12;
          const fitScale = Math.min(1, contentW / drawW, maxImgH / drawH);
          drawW *= fitScale;
          drawH *= fitScale;

          ensureSpace(drawH + 8);
          const imgX = marginLeft + (contentW - drawW) / 2;
          pdf.addImage(imgData.dataUrl, imgData.format, imgX, cursorY, drawW, drawH);
          cursorY += drawH + 10;
        } catch {
          // Skip unsupported embedded media gracefully
        }
      }

      if (!pModel.text.trim()) {
        cursorY += 8;
      } else {
        let prefix = '';
        let indentPt = 0;
        if (pModel.numFmt) {
          indentPt = (pModel.ilvl + 1) * 16;
          if (pModel.numFmt === 'bullet') {
            prefix = '• ';
          } else {
            const key = `${pModel.numId}:${pModel.ilvl}`;
            listCounters[key] = (listCounters[key] || 0) + 1;
            prefix = `${listCounters[key]}. `;
          }
        }

        const fontStyle =
          pModel.bold && pModel.italic
            ? 'bolditalic'
            : pModel.bold
              ? 'bold'
              : pModel.italic
                ? 'italic'
                : 'normal';

        pdf.setFont('helvetica', fontStyle);
        pdf.setFontSize(pModel.fontSize);
        const [r, g, b] = hexToRgb(pModel.color);
        pdf.setTextColor(r, g, b);

        cursorY += pModel.spaceBefore;
        const lineHeight = pModel.fontSize * 1.38;
        const availW = Math.max(80, contentW - indentPt);
        const wrappedLines = pdf.splitTextToSize(`${prefix}${pModel.text.trimEnd()}`, availW);

        for (const line of wrappedLines) {
          ensureSpace(lineHeight);
          const baselineY = cursorY + pModel.fontSize * 0.85;
          let x = marginLeft + indentPt;
          let alignOpt;

          if (pModel.align === 'center') {
            x = marginLeft + contentW / 2;
            alignOpt = { align: 'center' };
          } else if (pModel.align === 'right') {
            x = pageW - marginRight;
            alignOpt = { align: 'right' };
          }

          pdf.text(line, x, baselineY, alignOpt);
          cursorY += lineHeight;
        }

        cursorY += pModel.spaceAfter;
      }
    } else if (node.localName === 'tbl') {
      const rows = getDirectChildren(node, 'tr');
      for (let rIdx = 0; rIdx < rows.length; rIdx += 1) {
        const cells = getDirectChildren(rows[rIdx], 'tc');
        if (!cells.length) continue;

        const colW = contentW / cells.length;
        const cellTexts = cells.map((cell) => {
          const cellParas = getDirectChildren(cell, 'p');
          return cellParas
            .map((cp) => extractParagraphModel(cp, stylesMap, numFormats).text)
            .filter(Boolean)
            .join('\n')
            .trim();
        });

        pdf.setFont('helvetica', rIdx === 0 ? 'bold' : 'normal');
        pdf.setFontSize(10.5);
        pdf.setTextColor(17, 24, 39);

        const cellLineHeight = 14;
        const wrappedCells = cellTexts.map((txt) =>
          pdf.splitTextToSize(txt || ' ', Math.max(24, colW - 10))
        );
        const maxLines = Math.max(1, ...wrappedCells.map((arr) => arr.length));
        const rowH = maxLines * cellLineHeight + 10;

        ensureSpace(rowH + 4);

        pdf.setDrawColor(210, 214, 224);
        pdf.setLineWidth(0.6);
        for (let cIdx = 0; cIdx < cells.length; cIdx += 1) {
          const cellX = marginLeft + cIdx * colW;
          if (rIdx === 0) {
            pdf.setFillColor(245, 246, 250);
            pdf.rect(cellX, cursorY, colW, rowH, 'FD');
          } else {
            pdf.rect(cellX, cursorY, colW, rowH, 'S');
          }
          const lines = wrappedCells[cIdx];
          for (let lIdx = 0; lIdx < lines.length; lIdx += 1) {
            pdf.text(lines[lIdx], cellX + 5, cursorY + 13 + lIdx * cellLineHeight);
          }
        }
        cursorY += rowH;
      }
      cursorY += 10;
    }

    onProgress?.(Math.round(((i + 1) / totalNodes) * 100));
  }

  const pdfBlob = pdf.output('blob');
  return {
    pdfBlob,
    pageCount: pageTotal,
  };
}
