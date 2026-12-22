import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument, degrees } from 'pdf-lib';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

export function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export async function loadPdfPagesWithThumbnails(file, onProgress, isCancelled) {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const total = pdf.numPages;
  const items = [];

  for (let i = 1; i <= total; i++) {
    if (isCancelled?.()) return [];
    const page = await pdf.getPage(i);
    const baseViewport = page.getViewport({ scale: 1 });
    const targetScale = Math.min(0.45, 220 / Math.max(baseViewport.width, baseViewport.height));
    const viewport = page.getViewport({ scale: Math.max(0.2, targetScale) });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;
    const thumbnail = canvas.toDataURL('image/jpeg', 0.82);

    items.push({
      id: `pg-${i}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      originalIndex: i - 1,
      originalNumber: i,
      rotation: 0,
      thumbnail,
    });

    onProgress?.(Math.round((i / total) * 100), i, total);
  }

  return items;
}

export async function buildArrangedPdf(file, arrangedPages) {
  const buffer = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(buffer);
  const outDoc = await PDFDocument.create();

  const indices = arrangedPages.map((p) => p.originalIndex);
  const copiedPages = await outDoc.copyPages(srcDoc, indices);

  copiedPages.forEach((page, idx) => {
    const addedRotation = arrangedPages[idx]?.rotation || 0;
    if (addedRotation !== 0) {
      const currentAngle = page.getRotation()?.angle || 0;
      page.setRotation(degrees((currentAngle + addedRotation) % 360));
    }
    outDoc.addPage(page);
  });

  const savedBytes = await outDoc.save();
  return new Blob([savedBytes], { type: 'application/pdf' });
}
