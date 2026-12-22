import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';

function getCanvasFont(font, fontSize) {
  const safeSize = Math.max(6, Number(fontSize) || 48);
  switch (font) {
    case 'Times Roman':
      return `bold ${safeSize}px "Times New Roman", Times, serif`;
    case 'Courier':
      return `bold ${safeSize}px "Courier New", Courier, monospace`;
    case 'Helvetica':
    default:
      return `bold ${safeSize}px Helvetica, Arial, sans-serif`;
  }
}

function getStandardPdfFont(font) {
  switch (font) {
    case 'Times Roman':
      return StandardFonts.TimesRomanBold;
    case 'Courier':
      return StandardFonts.CourierBold;
    case 'Helvetica':
    default:
      return StandardFonts.HelveticaBold;
  }
}

export function drawWatermarkOnCanvas(canvas, bgImage, options) {
  if (!canvas || !bgImage) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const {
    wmType = 'text',
    wmText = '',
    wmImage = null,
    layout = 'single',
    x = 50,
    y = 50,
    opacity = 0.5,
    scale = 1,
    rotation = -45,
    color = '#000000',
    fontSize = 48,
    gapX = 180,
    gapY = 180,
    font = 'Helvetica',
    baseScale = 1,
    fillBackground = null,
  } = options;

  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  if (fillBackground) {
    ctx.fillStyle = fillBackground;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.drawImage(bgImage, 0, 0, width, height);

  const safeText = wmText || '';
  if (wmType === 'text' && !safeText.trim()) return;
  if (wmType === 'image' && !wmImage) return;

  const safeScale = Math.max(0.05, Number(scale) || 1);
  const effScale = safeScale * baseScale;
  const safeFontSize = Math.max(6, Number(fontSize) || 48);
  const safeOpacity = Math.max(
    0,
    Math.min(1, Number.isFinite(Number(opacity)) ? Number(opacity) : 0.5)
  );
  const safeRotation = Number(rotation) || 0;

  ctx.save();
  ctx.font = getCanvasFont(font, safeFontSize);

  let itemWidth = 0;
  let itemHeight = 0;
  if (wmType === 'text') {
    const metrics = ctx.measureText(safeText);
    itemWidth = metrics.width * effScale;
    itemHeight = safeFontSize * effScale;
  } else if (wmImage) {
    itemWidth = (wmImage.naturalWidth || wmImage.width || 120) * effScale;
    itemHeight = (wmImage.naturalHeight || wmImage.height || 120) * effScale;
  }

  const drawContent = (posX, posY) => {
    ctx.save();
    ctx.translate(posX, posY);
    ctx.rotate((safeRotation * Math.PI) / 180);
    ctx.globalAlpha = safeOpacity;
    ctx.scale(effScale, effScale);

    if (wmType === 'text') {
      ctx.font = getCanvasFont(font, safeFontSize);
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(safeText, 0, 0);
    } else if (wmImage) {
      const w = wmImage.naturalWidth || wmImage.width;
      const h = wmImage.naturalHeight || wmImage.height;
      ctx.drawImage(wmImage, -w / 2, -h / 2, w, h);
    }

    ctx.restore();
  };

  if (layout === 'single') {
    const posX = (width * x) / 100;
    const posY = (height * y) / 100;
    drawContent(posX, posY);
  } else {
    const stepX = Math.max(48 * baseScale, itemWidth + Math.max(16, Number(gapX) || 0) * baseScale);
    const stepY = Math.max(48 * baseScale, itemHeight + Math.max(16, Number(gapY) || 0) * baseScale);

    let rowIdx = 0;
    for (let currY = -stepY * 0.5; currY < height + stepY; currY += stepY) {
      const stagger = rowIdx % 2 !== 0 ? stepX / 2 : 0;
      for (let currX = -stepX; currX < width + stepX; currX += stepX) {
        drawContent(currX + stagger, currY);
      }
      rowIdx++;
    }
  }

  ctx.restore();
}

export async function renderPdfPagePreview(pdfProxy, pageNum, targetScale = 1.5) {
  const page = await pdfProxy.getPage(pageNum);
  const baseViewport = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: targetScale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d');

  await page.render({ canvasContext: ctx, viewport }).promise;
  return {
    dataUrl: canvas.toDataURL('image/png'),
    pdfWidth: baseViewport.width,
    pdfHeight: baseViewport.height,
    previewScale: viewport.width / baseViewport.width,
  };
}

export async function exportWatermarkedImageBlob(bgImage, options, mimeType = 'image/png') {
  const natW = bgImage.naturalWidth || bgImage.width;
  const natH = bgImage.naturalHeight || bgImage.height;

  const canvas = document.createElement('canvas');
  canvas.width = natW;
  canvas.height = natH;

  drawWatermarkOnCanvas(canvas, bgImage, {
    ...options,
    baseScale: 1,
    fillBackground: mimeType === 'image/jpeg' ? '#FFFFFF' : null,
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode watermarked image.'));
      },
      mimeType,
      mimeType === 'image/png' ? undefined : 0.92
    );
  });
}

async function imageElementToPngBytes(imgElement) {
  const w = imgElement.naturalWidth || imgElement.width || 256;
  const h = imgElement.naturalHeight || imgElement.height || 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imgElement, 0, 0, w, h);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not process watermark logo image.');
  return new Uint8Array(await blob.arrayBuffer());
}

function parseHexRgb(hex) {
  const clean = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
  if (!clean) return rgb(0, 0, 0);
  return rgb(
    parseInt(clean[1], 16) / 255,
    parseInt(clean[2], 16) / 255,
    parseInt(clean[3], 16) / 255
  );
}

export async function exportWatermarkedPdfBlob(pdfArrayBuffer, options) {
  const {
    wmType = 'text',
    wmText = '',
    wmImage = null,
    layout = 'single',
    x = 50,
    y = 50,
    opacity = 0.5,
    scale = 1,
    rotation = -45,
    color = '#000000',
    fontSize = 48,
    gapX = 180,
    gapY = 180,
    font = 'Helvetica',
    targetPageIndex = null, // null -> all pages, 0-based index -> single page
  } = options;

  const pdfDoc = await PDFDocument.load(pdfArrayBuffer);
  const allPages = pdfDoc.getPages();
  const targetPages =
    typeof targetPageIndex === 'number' && allPages[targetPageIndex]
      ? [allPages[targetPageIndex]]
      : allPages;

  const safeScale = Math.max(0.05, Number(scale) || 1);
  const safeFontSize = Math.max(6, Number(fontSize) || 48) * safeScale;
  const safeOpacity = Math.max(
    0,
    Math.min(1, Number.isFinite(Number(opacity)) ? Number(opacity) : 0.5)
  );
  const safeRotation = Number(rotation) || 0;
  // Canvas positive rotation is clockwise; pdf-lib degrees() is counter-clockwise
  const pdfDeg = -safeRotation;
  const theta = (pdfDeg * Math.PI) / 180;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  let embeddedFont = null;
  let embeddedImg = null;
  let imgDims = { width: 0, height: 0 };

  if (wmType === 'text') {
    embeddedFont = await pdfDoc.embedFont(getStandardPdfFont(font));
  } else if (wmType === 'image' && wmImage) {
    const pngBytes = await imageElementToPngBytes(wmImage);
    embeddedImg = await pdfDoc.embedPng(pngBytes);
    imgDims = embeddedImg.scale(safeScale);
  }

  const textColor = parseHexRgb(color);
  const textContent = (wmText || '').trim();

  for (const page of targetPages) {
    const { width, height } = page.getSize();

    let itemWidth = 0;
    let itemHeight = 0;

    if (wmType === 'text' && embeddedFont && textContent) {
      itemWidth = embeddedFont.widthOfTextAtSize(textContent, safeFontSize);
      itemHeight = embeddedFont.heightAtSize(safeFontSize, { descender: false });
    } else if (wmType === 'image' && embeddedImg) {
      itemWidth = imgDims.width;
      itemHeight = imgDims.height;
    } else {
      continue;
    }

    const drawCenteredPdfItem = (cx, cy) => {
      if (wmType === 'text' && embeddedFont) {
        // Shift origin so the text bounding center stays fixed at (cx, cy) after rotation
        const lx = itemWidth / 2;
        const ly = itemHeight * 0.36;
        const rx = lx * cosT - ly * sinT;
        const ry = lx * sinT + ly * cosT;

        page.drawText(textContent, {
          x: cx - rx,
          y: cy - ry,
          size: safeFontSize,
          font: embeddedFont,
          color: textColor,
          opacity: safeOpacity,
          rotate: degrees(pdfDeg),
        });
      } else if (wmType === 'image' && embeddedImg) {
        const lx = imgDims.width / 2;
        const ly = imgDims.height / 2;
        const rx = lx * cosT - ly * sinT;
        const ry = lx * sinT + ly * cosT;

        page.drawImage(embeddedImg, {
          x: cx - rx,
          y: cy - ry,
          width: imgDims.width,
          height: imgDims.height,
          opacity: safeOpacity,
          rotate: degrees(pdfDeg),
        });
      }
    };

    if (layout === 'single') {
      const cx = (width * x) / 100;
      const cy = height - (height * y) / 100;
      drawCenteredPdfItem(cx, cy);
    } else {
      const stepX = Math.max(48, itemWidth + Math.max(16, Number(gapX) || 0));
      const stepY = Math.max(48, itemHeight + Math.max(16, Number(gapY) || 0));

      let rowIdx = 0;
      for (let currY = -stepY * 0.5; currY < height + stepY; currY += stepY) {
        const stagger = rowIdx % 2 !== 0 ? stepX / 2 : 0;
        for (let currX = -stepX; currX < width + stepX; currX += stepX) {
          drawCenteredPdfItem(currX + stagger, height - currY);
        }
        rowIdx++;
      }
    }
  }

  const savedBytes = await pdfDoc.save();
  return new Blob([savedBytes], { type: 'application/pdf' });
}
