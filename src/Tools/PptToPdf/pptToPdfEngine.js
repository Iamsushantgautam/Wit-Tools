import JSZip from 'jszip';
import { jsPDF } from 'jspdf';

const EMU_PER_POINT = 12700;

const DEFAULT_THEME_COLORS = {
  dk1: '#111827',
  tx1: '#111827',
  lt1: '#ffffff',
  bg1: '#ffffff',
  dk2: '#1f2937',
  tx2: '#374151',
  lt2: '#f3f4f6',
  bg2: '#f3f4f6',
  accent1: '#2563eb',
  accent2: '#e5322d',
  accent3: '#10b981',
  accent4: '#8b5cf6',
  accent5: '#f59e0b',
  accent6: '#0ea5e9',
};

function parseXml(xmlText) {
  const parser = new DOMParser();
  return parser.parseFromString(xmlText, 'application/xml');
}

function getElementsByLocalName(root, localName) {
  if (!root) return [];
  const all = root.getElementsByTagName('*');
  const matches = [];
  for (let i = 0; i < all.length; i += 1) {
    if (all[i].localName === localName) {
      matches.push(all[i]);
    }
  }
  return matches;
}

function getFirstDirectChild(parent, localName) {
  if (!parent?.children) return null;
  for (let i = 0; i < parent.children.length; i += 1) {
    if (parent.children[i].localName === localName) {
      return parent.children[i];
    }
  }
  return null;
}

function getDirectChildren(parent, localName) {
  if (!parent?.children) return [];
  const res = [];
  for (let i = 0; i < parent.children.length; i += 1) {
    if (parent.children[i].localName === localName) {
      res.push(parent.children[i]);
    }
  }
  return res;
}

function resolveZipPath(baseDir, target) {
  if (!target) return '';
  if (target.startsWith('/')) return target.slice(1);
  const stack = baseDir ? baseDir.split('/').filter(Boolean) : [];
  for (const part of target.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') stack.pop();
    else stack.push(part);
  }
  return stack.join('/');
}

async function readRelsMap(zip, relsPath, baseDir) {
  const file = zip.file(relsPath);
  const map = {};
  if (!file) return map;
  const doc = parseXml(await file.async('string'));
  const rels = getElementsByLocalName(doc, 'Relationship');
  for (const rel of rels) {
    const id = rel.getAttribute('Id');
    const target = rel.getAttribute('Target');
    if (id && target) {
      map[id] = resolveZipPath(baseDir, target);
    }
  }
  return map;
}

async function readThemeColors(zip) {
  const palette = { ...DEFAULT_THEME_COLORS };
  const themeFile = zip.file('ppt/theme/theme1.xml');
  if (!themeFile) return palette;

  const doc = parseXml(await themeFile.async('string'));
  const clrScheme = getElementsByLocalName(doc, 'clrScheme')[0];
  if (!clrScheme) return palette;

  for (let i = 0; i < clrScheme.children.length; i += 1) {
    const node = clrScheme.children[i];
    const key = node.localName;
    const srgb = getElementsByLocalName(node, 'srgbClr')[0];
    const sys = getElementsByLocalName(node, 'sysClr')[0];
    const hex = srgb?.getAttribute('val') || sys?.getAttribute('lastClr');
    if (hex && /^[0-9a-f]{6}$/i.test(hex)) {
      palette[key] = `#${hex}`;
    }
  }
  palette.tx1 = palette.dk1;
  palette.tx2 = palette.dk2;
  palette.bg1 = palette.lt1;
  palette.bg2 = palette.lt2;
  return palette;
}

function hexToRgb(hex) {
  const clean = (hex || '#111827').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function resolveColorNode(container, themeColors) {
  if (!container) return null;
  if (getFirstDirectChild(container, 'noFill')) return null;

  const solid = getFirstDirectChild(container, 'solidFill');
  const target = solid || container;

  const srgb = getFirstDirectChild(target, 'srgbClr');
  if (srgb) {
    const val = srgb.getAttribute('val');
    if (val && /^[0-9a-f]{6}$/i.test(val)) return `#${val}`;
  }

  const scheme = getFirstDirectChild(target, 'schemeClr');
  if (scheme) {
    const val = scheme.getAttribute('val');
    if (val && themeColors[val]) return themeColors[val];
  }

  const grad = getFirstDirectChild(container, 'gradFill');
  if (grad) {
    const firstGs = getElementsByLocalName(grad, 'gs')[0];
    if (firstGs) return resolveColorNode(firstGs, themeColors);
  }
  return null;
}

function extractXfrm(node) {
  const spPr = getFirstDirectChild(node, 'spPr');
  const xfrm = getFirstDirectChild(spPr, 'xfrm') || getFirstDirectChild(node, 'xfrm');
  if (!xfrm) return null;

  const off = getFirstDirectChild(xfrm, 'off');
  const ext = getFirstDirectChild(xfrm, 'ext');
  if (!off || !ext) return null;

  const x = Number(off.getAttribute('x') || 0) / EMU_PER_POINT;
  const y = Number(off.getAttribute('y') || 0) / EMU_PER_POINT;
  const w = Number(ext.getAttribute('cx') || 0) / EMU_PER_POINT;
  const h = Number(ext.getAttribute('cy') || 0) / EMU_PER_POINT;
  if (w <= 0 || h <= 0) return null;
  return { x, y, w, h };
}

function getPlaceholderInfo(spNode) {
  const nvSpPr = getFirstDirectChild(spNode, 'nvSpPr');
  const nvPr = getFirstDirectChild(nvSpPr, 'nvPr');
  const ph = getFirstDirectChild(nvPr, 'ph');
  if (!ph) return null;
  return {
    type: ph.getAttribute('type') || 'body',
    idx: ph.getAttribute('idx') || '',
  };
}

function buildFallbackLayoutBoxes(slideW, slideH) {
  return {
    ctrTitle: { x: slideW * 0.1, y: slideH * 0.25, w: slideW * 0.8, h: slideH * 0.22 },
    title: { x: slideW * 0.06, y: slideH * 0.06, w: slideW * 0.88, h: slideH * 0.14 },
    subTitle: { x: slideW * 0.14, y: slideH * 0.5, w: slideW * 0.72, h: slideH * 0.18 },
    body: { x: slideW * 0.06, y: slideH * 0.22, w: slideW * 0.88, h: slideH * 0.68 },
  };
}

async function readLayoutPlaceholders(zip, slideRels) {
  const placeholders = {};
  let layoutBg = null;

  const layoutTarget = Object.values(slideRels).find((p) => p.includes('slideLayout'));
  if (!layoutTarget) return { placeholders, layoutBg };

  const layoutFile = zip.file(layoutTarget);
  if (!layoutFile) return { placeholders, layoutBg };

  const layoutDoc = parseXml(await layoutFile.async('string'));
  const bgNode = getElementsByLocalName(layoutDoc, 'bg')[0];
  const bgPr = getFirstDirectChild(bgNode, 'bgPr');
  if (bgPr) layoutBg = bgPr;

  for (const sp of getElementsByLocalName(layoutDoc, 'sp')) {
    const ph = getPlaceholderInfo(sp);
    const box = extractXfrm(sp);
    if (ph && box) {
      const key = `${ph.type}:${ph.idx}`;
      placeholders[key] = box;
      if (!placeholders[ph.type]) placeholders[ph.type] = box;
    }
  }
  return { placeholders, layoutBg };
}

async function imageBytesToPdfDataUrl(bytes, ext) {
  const cleanExt = (ext || 'png').toLowerCase();
  const mime =
    cleanExt === 'jpg' || cleanExt === 'jpeg'
      ? 'image/jpeg'
      : cleanExt === 'webp'
        ? 'image/webp'
        : cleanExt === 'svg'
          ? 'image/svg+xml'
          : 'image/png';

  const blob = new Blob([bytes], { type: mime });
  const blobUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unsupported slide image'));
      el.src = blobUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, img.naturalWidth || 800);
    canvas.height = Math.max(1, img.naturalHeight || 600);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    if (mime === 'image/jpeg') {
      return { dataUrl: canvas.toDataURL('image/jpeg', 0.92), format: 'JPEG' };
    }
    return { dataUrl: canvas.toDataURL('image/png'), format: 'PNG' };
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

function drawTextBody(pdf, txBody, box, phType, themeColors) {
  if (!txBody) return;
  const paragraphs = getDirectChildren(txBody, 'p');
  if (!paragraphs.length) return;

  const isTitle = phType === 'title' || phType === 'ctrTitle';
  const defaultSize = isTitle ? 28 : phType === 'subTitle' ? 18 : 15;
  const paddingX = 6;
  const paddingY = 6;
  const maxWidth = Math.max(24, box.w - paddingX * 2);

  let cursorY = box.y + paddingY;

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx += 1) {
    const pNode = paragraphs[pIdx];
    const pPr = getFirstDirectChild(pNode, 'pPr');
    const algn = pPr?.getAttribute('algn') || (phType === 'ctrTitle' || phType === 'subTitle' ? 'ctr' : 'l');
    const buCharNode = getFirstDirectChild(pPr, 'buChar');
    const buAutoNode = getFirstDirectChild(pPr, 'buAutoNum');
    const hasBullet = Boolean(buCharNode || buAutoNode);
    const bulletChar = buCharNode?.getAttribute('char') || (buAutoNode ? `${pIdx + 1}.` : '');

    const runNodes = getDirectChildren(pNode, 'r');
    const fieldNodes = getDirectChildren(pNode, 'fld');
    const allRuns = [...runNodes, ...fieldNodes];

    let fullText = '';
    let firstSize = defaultSize;
    let isBold = isTitle;
    let isItalic = false;
    let textColor = themeColors.tx1 || '#111827';
    let capturedStyle = false;

    for (const rNode of allRuns) {
      const rPr = getFirstDirectChild(rNode, 'rPr');
      const tNode = getFirstDirectChild(rNode, 't');
      const chunk = tNode?.textContent || '';
      if (!chunk) continue;

      if (!capturedStyle) {
        capturedStyle = true;
        const szAttr = rPr?.getAttribute('sz');
        if (szAttr) firstSize = Math.max(7, Math.min(72, Number(szAttr) / 100));
        if (rPr?.getAttribute('b') === '1') isBold = true;
        if (rPr?.getAttribute('b') === '0') isBold = false;
        if (rPr?.getAttribute('i') === '1') isItalic = true;
        const rColor = resolveColorNode(rPr, themeColors);
        if (rColor) textColor = rColor;
      }
      fullText += chunk;
    }

    if (hasBullet && fullText.trim()) {
      fullText = `${bulletChar} ${fullText}`;
    }

    const cleanText = fullText.replace(/\r/g, '').trimEnd();
    if (!cleanText) {
      cursorY += firstSize * 0.7;
      continue;
    }

    const fontStyle = isBold && isItalic ? 'bolditalic' : isBold ? 'bold' : isItalic ? 'italic' : 'normal';
    pdf.setFont('helvetica', fontStyle);
    pdf.setFontSize(firstSize);
    const [r, g, b] = hexToRgb(textColor);
    pdf.setTextColor(r, g, b);

    const wrapped = pdf.splitTextToSize(cleanText, maxWidth);
    const lineHeight = firstSize * 1.24;

    for (const line of wrapped) {
      if (cursorY + firstSize > box.y + box.h + 12) break;
      const baselineY = cursorY + firstSize * 0.85;
      let textX = box.x + paddingX;
      let alignOpt;

      if (algn === 'ctr') {
        textX = box.x + box.w / 2;
        alignOpt = { align: 'center' };
      } else if (algn === 'r') {
        textX = box.x + box.w - paddingX;
        alignOpt = { align: 'right' };
      }

      pdf.text(line, textX, baselineY, alignOpt);
      cursorY += lineHeight;
    }

    cursorY += firstSize * 0.35;
  }
}

export async function inspectPptxFile(file) {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);

  const presFile = zip.file('ppt/presentation.xml');
  if (!presFile) {
    throw new Error('This file is not a valid .PPTX presentation.');
  }

  const presDoc = parseXml(await presFile.async('string'));
  const presRels = await readRelsMap(zip, 'ppt/_rels/presentation.xml.rels', 'ppt');

  const sldSz = getElementsByLocalName(presDoc, 'sldSz')[0];
  const slideW = Number(sldSz?.getAttribute('cx') || 12192000) / EMU_PER_POINT;
  const slideH = Number(sldSz?.getAttribute('cy') || 6858000) / EMU_PER_POINT;

  const sldIds = getElementsByLocalName(presDoc, 'sldId');
  const slidePaths = [];
  for (const sldId of sldIds) {
    const rId =
      sldId.getAttribute('r:id') ||
      sldId.getAttributeNS(
        'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
        'id'
      );
    if (rId && presRels[rId]) {
      slidePaths.push(presRels[rId]);
    }
  }

  if (!slidePaths.length) {
    const fallbackSlides = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    slidePaths.push(...fallbackSlides);
  }

  if (!slidePaths.length) {
    throw new Error('No slides were found inside this presentation.');
  }

  return {
    zip,
    slidePaths,
    slideCount: slidePaths.length,
    slideW,
    slideH,
  };
}

export async function convertPptxToPdf({ file, onProgress }) {
  const { zip, slidePaths, slideCount, slideW, slideH } = await inspectPptxFile(file);
  const themeColors = await readThemeColors(zip);
  const fallbackBoxes = buildFallbackLayoutBoxes(slideW, slideH);

  const orientation = slideW >= slideH ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'pt',
    format: [slideW, slideH],
    compress: true,
  });

  for (let idx = 0; idx < slideCount; idx += 1) {
    if (idx > 0) {
      pdf.addPage([slideW, slideH], orientation);
    }

    const slidePath = slidePaths[idx];
    const slideFile = zip.file(slidePath);
    if (!slideFile) continue;

    const slideDir = slidePath.slice(0, slidePath.lastIndexOf('/'));
    const slideName = slidePath.slice(slidePath.lastIndexOf('/') + 1);
    const slideRelsPath = `${slideDir}/_rels/${slideName}.rels`;
    const slideRels = await readRelsMap(zip, slideRelsPath, slideDir);

    const slideDoc = parseXml(await slideFile.async('string'));
    const { placeholders, layoutBg } = await readLayoutPlaceholders(zip, slideRels);

    // 1. Background fill
    const slideBgNode = getElementsByLocalName(slideDoc, 'bg')[0];
    const slideBgPr = getFirstDirectChild(slideBgNode, 'bgPr');
    const bgColor =
      resolveColorNode(slideBgPr, themeColors) ||
      resolveColorNode(layoutBg, themeColors) ||
      '#ffffff';
    const [br, bg, bb] = hexToRgb(bgColor);
    pdf.setFillColor(br, bg, bb);
    pdf.rect(0, 0, slideW, slideH, 'F');

    // 2. Render shapes and pictures in DOM order
    const spTree = getElementsByLocalName(slideDoc, 'spTree')[0];
    if (spTree) {
      for (let i = 0; i < spTree.children.length; i += 1) {
        const child = spTree.children[i];

        if (child.localName === 'pic') {
          const box = extractXfrm(child);
          const blip = getElementsByLocalName(child, 'blip')[0];
          const embedId =
            blip?.getAttribute('r:embed') ||
            blip?.getAttributeNS(
              'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
              'embed'
            );
          const mediaPath = embedId ? slideRels[embedId] : null;
          const mediaFile = mediaPath ? zip.file(mediaPath) : null;

          if (box && mediaFile) {
            try {
              const bytes = await mediaFile.async('uint8array');
              const ext = mediaPath.split('.').pop();
              const { dataUrl, format } = await imageBytesToPdfDataUrl(bytes, ext);
              pdf.addImage(dataUrl, format, box.x, box.y, box.w, box.h);
            } catch {
              // Skip unreadable image formats gracefully
            }
          }
        } else if (child.localName === 'sp') {
          const ph = getPlaceholderInfo(child);
          const directBox = extractXfrm(child);
          const phBox = ph
            ? placeholders[`${ph.type}:${ph.idx}`] || placeholders[ph.type] || fallbackBoxes[ph.type] || fallbackBoxes.body
            : null;
          const box = directBox || phBox;
          if (!box) continue;

          const spPr = getFirstDirectChild(child, 'spPr');
          const fillHex = resolveColorNode(spPr, themeColors);
          const lnNode = getFirstDirectChild(spPr, 'ln');
          const strokeHex = resolveColorNode(lnNode, themeColors);

          if (fillHex || strokeHex) {
            if (fillHex) {
              const [fr, fg, fb] = hexToRgb(fillHex);
              pdf.setFillColor(fr, fg, fb);
            }
            if (strokeHex) {
              const [sr, sg, sb] = hexToRgb(strokeHex);
              pdf.setDrawColor(sr, sg, sb);
              const lw = Math.max(0.5, Number(lnNode?.getAttribute('w') || 12700) / EMU_PER_POINT);
              pdf.setLineWidth(lw);
            }
            const paintStyle = fillHex && strokeHex ? 'FD' : fillHex ? 'F' : 'S';
            pdf.rect(box.x, box.y, box.w, box.h, paintStyle);
          }

          const txBody = getFirstDirectChild(child, 'txBody');
          drawTextBody(pdf, txBody, box, ph?.type, themeColors);
        }
      }
    }

    onProgress?.(Math.round(((idx + 1) / slideCount) * 100), idx + 1, slideCount);
  }

  const pdfBlob = pdf.output('blob');
  return {
    pdfBlob,
    slideCount,
  };
}
