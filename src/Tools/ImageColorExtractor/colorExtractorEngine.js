export function rgbToHex(r, g, b) {
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

export function getContrastTextColor(r, g, b) {
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#0F172A' : '#FFFFFF';
}

export function buildColorRecord(r, g, b, sharePct = null) {
  const rr = Math.round(r);
  const gg = Math.round(g);
  const bb = Math.round(b);
  return {
    r: rr,
    g: gg,
    b: bb,
    hex: rgbToHex(rr, gg, bb),
    rgb: `rgb(${rr}, ${gg}, ${bb})`,
    hsl: rgbToHsl(rr, gg, bb),
    contrast: getContrastTextColor(rr, gg, bb),
    sharePct,
  };
}

function colorDistanceSq(a, b) {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

function medianCut(buckets, targetCount) {
  const queue = [buckets];

  while (queue.length < targetCount) {
    // Pick largest non-trivial bucket to split
    let bestIdx = -1;
    let bestRange = -1;

    for (let i = 0; i < queue.length; i++) {
      const box = queue[i];
      if (box.length < 2) continue;

      let minR = 255, maxR = 0;
      let minG = 255, maxG = 0;
      let minB = 255, maxB = 0;
      for (let j = 0; j < box.length; j++) {
        const p = box[j];
        if (p[0] < minR) minR = p[0];
        if (p[0] > maxR) maxR = p[0];
        if (p[1] < minG) minG = p[1];
        if (p[1] > maxG) maxG = p[1];
        if (p[2] < minB) minB = p[2];
        if (p[2] > maxB) maxB = p[2];
      }

      const range = Math.max(maxR - minR, maxG - minG, maxB - minB);
      if (range > bestRange) {
        bestRange = range;
        bestIdx = i;
      }
    }

    if (bestIdx === -1 || bestRange <= 8) break;

    const target = queue.splice(bestIdx, 1)[0];
    let minR = 255, maxR = 0;
    let minG = 255, maxG = 0;
    let minB = 255, maxB = 0;

    for (let i = 0; i < target.length; i++) {
      const p = target[i];
      if (p[0] < minR) minR = p[0];
      if (p[0] > maxR) maxR = p[0];
      if (p[1] < minG) minG = p[1];
      if (p[1] > maxG) maxG = p[1];
      if (p[2] < minB) minB = p[2];
      if (p[2] > maxB) maxB = p[2];
    }

    const rSpan = maxR - minR;
    const gSpan = maxG - minG;
    const bSpan = maxB - minB;
    const channel = rSpan >= gSpan && rSpan >= bSpan ? 0 : gSpan >= bSpan ? 1 : 2;

    target.sort((a, b) => a[channel] - b[channel]);
    const mid = Math.floor(target.length / 2);
    queue.push(target.slice(0, mid));
    queue.push(target.slice(mid));
  }

  return queue;
}

export function extractDominantColors(imgElement, region = null) {
  const maxDim = 180;
  const natW = imgElement.naturalWidth || imgElement.width || 180;
  const natH = imgElement.naturalHeight || imgElement.height || 180;

  const sx = region ? Math.max(0, Math.min(natW - 1, Math.round(region.x))) : 0;
  const sy = region ? Math.max(0, Math.min(natH - 1, Math.round(region.y))) : 0;
  const sw = region ? Math.max(1, Math.min(natW - sx, Math.round(region.width))) : natW;
  const sh = region ? Math.max(1, Math.min(natH - sy, Math.round(region.height))) : natH;

  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imgElement, sx, sy, sw, sh, 0, 0, w, h);

  const { data } = ctx.getImageData(0, 0, w, h);
  const pixels = [];
  for (let i = 0; i < data.length; i += 4) {
    // Ignore mostly-transparent pixels
    if (data[i + 3] < 128) continue;
    pixels.push([data[i], data[i + 1], data[i + 2]]);
  }

  if (pixels.length === 0) return [];

  // Extract all significant color clusters across the image or selected region
  const boxes = medianCut(pixels, 48);
  const totalPixels = pixels.length;

  const rawColors = boxes
    .map((box) => {
      if (!box.length) return null;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      for (let i = 0; i < box.length; i++) {
        rSum += box[i][0];
        gSum += box[i][1];
        bSum += box[i][2];
      }
      return {
        r: rSum / box.length,
        g: gSum / box.length,
        b: bSum / box.length,
        count: box.length,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.count - a.count);

  // Merge very similar buckets so swatches remain visually distinct
  const merged = [];
  const minDistSq = 25 * 25;
  for (const candidate of rawColors) {
    const existing = merged.find((item) => colorDistanceSq(item, candidate) < minDistSq);
    if (existing) {
      const combined = existing.count + candidate.count;
      existing.r = (existing.r * existing.count + candidate.r * candidate.count) / combined;
      existing.g = (existing.g * existing.count + candidate.g * candidate.count) / combined;
      existing.b = (existing.b * existing.count + candidate.b * candidate.count) / combined;
      existing.count = combined;
    } else {
      merged.push({ ...candidate });
    }
  }

  const sorted = merged.sort((a, b) => b.count - a.count);
  const significant = sorted.filter((c, idx) => idx < 6 || (c.count / totalPixels) * 100 >= 0.3);

  return significant.map((c) =>
    buildColorRecord(c.r, c.g, c.b, Number(((c.count / totalPixels) * 100).toFixed(1)))
  );
}

export async function exportPaletteCardBlob(imgElement, palette) {
  const cardW = 1200;
  const pad = 44;
  const innerW = cardW - pad * 2;
  const imgW = imgElement.naturalWidth || imgElement.width || 800;
  const imgH = imgElement.naturalHeight || imgElement.height || 600;
  const displayImgH = Math.min(560, Math.round((innerW * imgH) / imgW));

  const colsPerRow = Math.min(8, Math.max(1, palette.length));
  const rowCount = palette.length > 0 ? Math.ceil(palette.length / colsPerRow) : 0;
  const rowH = 118;
  const rowGap = 16;
  const swatchesTotalH = rowCount > 0 ? rowCount * rowH + (rowCount - 1) * rowGap : 0;
  const cardH = pad + displayImgH + (rowCount > 0 ? 28 + swatchesTotalH : 0) + pad;

  const canvas = document.createElement('canvas');
  canvas.width = cardW;
  canvas.height = cardH;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, cardW, cardH);

  // Draw image centered inside innerW x displayImgH
  const fitRatio = Math.min(innerW / imgW, displayImgH / imgH);
  const drawW = Math.round(imgW * fitRatio);
  const drawH = Math.round(imgH * fitRatio);
  const drawX = Math.round((cardW - drawW) / 2);
  const drawY = pad + Math.round((displayImgH - drawH) / 2);
  ctx.drawImage(imgElement, drawX, drawY, drawW, drawH);

  // Draw palette swatches in clean wrapped rows along bottom
  if (palette.length > 0) {
    const gap = 12;
    const baseY = pad + displayImgH + 28;

    for (let row = 0; row < rowCount; row++) {
      const slice = palette.slice(row * colsPerRow, (row + 1) * colsPerRow);
      const swW = (innerW - gap * (slice.length - 1)) / slice.length;
      const y = baseY + row * (rowH + rowGap);

      slice.forEach((col, i) => {
        const x = pad + i * (swW + gap);
        ctx.fillStyle = col.hex;
        ctx.fillRect(x, y, swW, rowH - 32);

        ctx.strokeStyle = '#E2E2E8';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, swW, rowH - 32);

        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(col.hex, x + swW / 2, y + rowH - 10);
      });
    }
  }

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}
