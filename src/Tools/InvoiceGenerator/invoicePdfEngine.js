import { jsPDF } from 'jspdf';
import { getQrModules } from '../QrGenerator/qrMatrix.js';

export const INVOICE_TEMPLATES = [
  { id: 'simple', label: 'Simple B&W (Default)' },
  { id: 'boutique', label: 'Boutique Studio' },
  { id: 'gst-tax', label: 'GST Tax Invoice' },
  { id: 'classic', label: 'Classic' },
  { id: 'executive', label: 'Executive Banner' },
  { id: 'minimal', label: 'Minimal Swiss' },
];

export const COLOR_THEMES = [
  {
    id: 'black-white',
    label: 'Black & White',
    accentColor: '#111827',
    tableHeaderColor: '#111827',
    textColor: '#111827',
    pageBgColor: '#FFFFFF',
  },
  {
    id: 'wit-red',
    label: 'Wit Red',
    accentColor: '#EB241E',
    tableHeaderColor: '#0F172A',
    textColor: '#0F172A',
    pageBgColor: '#FFFFFF',
  },
  {
    id: 'midnight',
    label: 'Midnight Slate',
    accentColor: '#0F172A',
    tableHeaderColor: '#1E293B',
    textColor: '#0F172A',
    pageBgColor: '#FFFFFF',
  },
  {
    id: 'royal-blue',
    label: 'Royal Blue',
    accentColor: '#2563EB',
    tableHeaderColor: '#1E3A8A',
    textColor: '#0F172A',
    pageBgColor: '#FFFFFF',
  },
  {
    id: 'emerald',
    label: 'Emerald Green',
    accentColor: '#059669',
    tableHeaderColor: '#064E3B',
    textColor: '#0F172A',
    pageBgColor: '#FFFFFF',
  },
  {
    id: 'violet',
    label: 'Royal Purple',
    accentColor: '#7C3AED',
    tableHeaderColor: '#3B0764',
    textColor: '#0F172A',
    pageBgColor: '#FFFFFF',
  },
  {
    id: 'warm-ivory',
    label: 'Warm Amber & Ivory',
    accentColor: '#B45309',
    tableHeaderColor: '#451A03',
    textColor: '#1C1917',
    pageBgColor: '#FFFBEB',
  },
];

const ONES = [
  '', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE',
  'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN',
];
const TENS = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];

function intToWords(n) {
  const num = Math.floor(Math.max(0, n));
  if (num === 0) return 'ZERO';
  const convertBelow1000 = (v) => {
    let out = '';
    if (v >= 100) {
      out += `${ONES[Math.floor(v / 100)]} HUNDRED `;
      v %= 100;
    }
    if (v >= 20) {
      out += `${TENS[Math.floor(v / 10)]} `;
      v %= 10;
    }
    if (v > 0) {
      out += `${ONES[v]} `;
    }
    return out.trim();
  };
  const scales = [
    [1e9, 'BILLION'],
    [1e6, 'MILLION'],
    [1e3, 'THOUSAND'],
  ];
  let rem = num;
  const parts = [];
  for (const [unit, name] of scales) {
    if (rem >= unit) {
      parts.push(`${convertBelow1000(Math.floor(rem / unit))} ${name}`);
      rem %= unit;
    }
  }
  if (rem > 0) parts.push(convertBelow1000(rem));
  return parts.join(' ').trim();
}

export function amountToWords(amount, currencyCode = 'USD') {
  const safe = Math.max(0, Number(amount) || 0);
  const whole = Math.floor(safe);
  const cents = Math.round((safe - whole) * 100);
  const names = {
    INR: ['RUPEES', 'PAISA'],
    USD: ['DOLLARS', 'CENTS'],
    EUR: ['EUROS', 'CENTS'],
    GBP: ['POUNDS', 'PENCE'],
    AED: ['DIRHAMS', 'FILS'],
    CAD: ['DOLLARS', 'CENTS'],
    AUD: ['DOLLARS', 'CENTS'],
  };
  const [major, minor] = names[currencyCode] || ['DOLLARS', 'CENTS'];
  const wholeWords = `${intToWords(whole)} ${major}`;
  if (cents > 0) {
    return `${wholeWords} AND ${intToWords(cents)} ${minor} ONLY`;
  }
  return `${wholeWords} ONLY`;
}

export function isLightHex(hex) {
  const clean = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
  if (!clean) return false;
  const r = parseInt(clean[1], 16);
  const g = parseInt(clean[2], 16);
  const b = parseInt(clean[3], 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

export const CURRENCIES = [
  { code: 'USD', symbol: '$', pdfPrefix: '$', label: 'USD ($)' },
  { code: 'INR', symbol: '₹', pdfPrefix: 'Rs. ', label: 'INR (₹)' },
  { code: 'EUR', symbol: '€', pdfPrefix: 'EUR ', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', pdfPrefix: 'GBP ', label: 'GBP (£)' },
  { code: 'AED', symbol: 'AED ', pdfPrefix: 'AED ', label: 'AED' },
  { code: 'CAD', symbol: 'C$', pdfPrefix: 'C$', label: 'CAD (C$)' },
  { code: 'AUD', symbol: 'A$', pdfPrefix: 'A$', label: 'AUD (A$)' },
];

export function getCurrencyMeta(code) {
  return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
}

export function formatMoney(amount, currencyCode, forPdf = false) {
  const meta = getCurrencyMeta(currencyCode);
  const prefix = forPdf ? meta.pdfPrefix : meta.symbol;
  const num = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const sign = num < 0 ? '-' : '';
  const absFormatted = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${prefix}${absFormatted}`;
}

export function computeInvoiceTotals(invoice) {
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  const subtotal = items.reduce((sum, item) => {
    const qty = Math.max(0, Number(item?.qty) || 0);
    const rate = Math.max(0, Number(item?.rate) || 0);
    return sum + qty * rate;
  }, 0);

  const rawDiscount = Math.max(0, Number(invoice?.discountValue) || 0);
  const discountAmount =
    invoice?.discountType === 'percent'
      ? Math.min(subtotal, (subtotal * Math.min(100, rawDiscount)) / 100)
      : Math.min(subtotal, rawDiscount);

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxRate = Math.max(0, Number(invoice?.taxRate) || 0);
  const taxAmount = (taxableAmount * taxRate) / 100;

  const customTaxLines = (Array.isArray(invoice?.customCharges) ? invoice.customCharges : [])
    .map((c) => {
      const label = String(c?.label || '').trim();
      const val = Math.max(0, Number(c?.value) || 0);
      if (!label || val <= 0) return null;
      const mode = c?.type === 'percent' ? 'percent' : 'fixed';
      const amount =
        mode === 'percent' ? (taxableAmount * Math.min(100, val)) / 100 : val;
      return {
        id: c.id || label,
        label: mode === 'percent' ? `${label} (${val}%)` : label,
        amount,
      };
    })
    .filter(Boolean);

  const customChargesTotal = customTaxLines.reduce((sum, line) => sum + line.amount, 0);
  const shippingAmount = Math.max(0, Number(invoice?.shipping) || 0);
  const total = taxableAmount + taxAmount + customChargesTotal + shippingAmount;

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    customTaxLines,
    shippingAmount,
    total,
  };
}

function hexToRgbTuple(hex) {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
  if (!match) return [235, 36, 30];
  return [
    parseInt(match[1], 16),
    parseInt(match[2], 16),
    parseInt(match[3], 16),
  ];
}

function loadImageDimensions(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function generateInvoicePdfBlob(
  invoice,
  logoDataUrl = null,
  gstExtras = null
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentW = pageW - margin * 2;
  const [ar, ag, ab] = hexToRgbTuple(invoice.accentColor);
  const [hr, hg, hb] = hexToRgbTuple(invoice.tableHeaderColor || '#0F172A');
  const [tr, tg, tb] = hexToRgbTuple(invoice.textColor || '#0F172A');
  const [br, bg, bb] = hexToRgbTuple(invoice.pageBgColor || '#FFFFFF');
  const accentTextRgb = isLightHex(invoice.accentColor) ? [15, 23, 42] : [255, 255, 255];
  const headerTextRgb = isLightHex(invoice.tableHeaderColor || '#0F172A')
    ? [15, 23, 42]
    : [255, 255, 255];
  const template = invoice.template || 'simple';

  const paintPageBackground = () => {
    if (br !== 255 || bg !== 255 || bb !== 255) {
      doc.setFillColor(br, bg, bb);
      doc.rect(0, 0, pageW, pageH, 'F');
    }
  };
  paintPageBackground();

  const totals = computeInvoiceTotals(invoice);
  const currency = invoice.currency || 'USD';
  let curY = 16;

  if (template === 'gst-tax') {
    const items = Array.isArray(invoice.items) ? invoice.items : [];
    const totalQty = items.reduce((s, it) => s + Math.max(0, Number(it?.qty) || 0), 0);

    // Top business brand header + colored tagline bar
    doc.setTextColor(tr, tg, tb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.text((invoice.businessName?.trim() || 'YOUR BUSINESS NAME').toUpperCase(), margin, 16);

    doc.setFillColor(ar, ag, ab);
    doc.rect(margin, 19, contentW - 42, 6.5, 'F');
    doc.setTextColor(...accentTextRgb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(
      invoice.poNumber?.trim() || 'Sales & Professional Tax Invoice',
      margin + 3,
      23.5
    );

    if (logoDataUrl) {
      const dims = await loadImageDimensions(logoDataUrl);
      if (dims) {
        const ratio = Math.min(32 / dims.w, 20 / dims.h);
        const lw = dims.w * ratio;
        const lh = dims.h * ratio;
        try {
          doc.addImage(logoDataUrl, pageW - margin - lw, 9, lw, lh);
        } catch {
          // Ignore invalid logo
        }
      }
    }

    let infoY = 30.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(tr, tg, tb);
    if (invoice.businessAddress?.trim()) {
      const addrLines = doc.splitTextToSize(invoice.businessAddress.trim(), 92);
      doc.text(addrLines, margin, infoY);
      infoY += addrLines.length * 4;
    }
    const rightInfo = [invoice.businessPhone?.trim(), invoice.businessEmail?.trim()].filter(Boolean);
    rightInfo.forEach((line, i) => {
      doc.text(line, pageW - margin, 32 + i * 4.2, { align: 'right' });
    });

    curY = Math.max(infoY, 32 + rightInfo.length * 4.2) + 4;
    const boxLeft = margin;
    const boxW = contentW;
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.35);

    // Row 1: PAN / TAX INVOICE / ORIGINAL
    doc.rect(boxLeft, curY, boxW, 7.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(tr, tg, tb);
    if (invoice.businessTaxId?.trim()) {
      doc.text(`TAX / PAN : ${invoice.businessTaxId.trim()}`, boxLeft + 2.5, curY + 5);
    }
    doc.setFontSize(10.5);
    doc.text('TAX INVOICE', pageW / 2, curY + 5.2, { align: 'center' });
    doc.setFontSize(7.5);
    doc.text('ORIGINAL FOR RECIPIENT', pageW - margin - 2.5, curY + 5, { align: 'right' });
    curY += 7.5;

    // Row 2: Customer Detail | Invoice Meta
    const splitX = boxLeft + boxW * 0.5;
    const custTextMaxW = splitX - boxLeft - 21;
    const clientNameLines = doc.splitTextToSize(
      invoice.clientName?.trim() || 'Client Name',
      custTextMaxW
    );
    const clientAddrLines = invoice.clientAddress?.trim()
      ? doc.splitTextToSize(invoice.clientAddress.trim(), custTextMaxW)
      : [];
    const clientEmailLines = invoice.clientEmail?.trim()
      ? doc.splitTextToSize(invoice.clientEmail.trim(), custTextMaxW)
      : [];

    const metaPairs = [
      ['Invoice No.', invoice.invoiceNumber?.trim() || 'INV-1001'],
      ['Invoice Date', invoice.issueDate || '-'],
      ['Due Date', invoice.dueDate || '-'],
    ];
    if (invoice.poNumber?.trim()) metaPairs.push(['PO / Ref', invoice.poNumber.trim()]);

    const custContentH =
      8 +
      clientNameLines.length * 4.2 +
      (clientAddrLines.length ? clientAddrLines.length * 4.2 + 0.8 : 0) +
      (clientEmailLines.length ? clientEmailLines.length * 4.2 + 0.8 : 0) +
      4;
    const metaContentH = 6 + metaPairs.length * 5.4 + 4;
    const custBlockH = Math.max(26, custContentH, metaContentH);

    doc.rect(boxLeft, curY, boxW, custBlockH);
    doc.line(splitX, curY, splitX, curY + custBlockH);
    doc.line(boxLeft, curY + 6, splitX, curY + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('Customer Detail', (boxLeft + splitX) / 2, curY + 4.2, { align: 'center' });

    let custY = curY + 10;
    doc.setFontSize(8.2);
    doc.setFont('helvetica', 'bold');
    doc.text('M/S', boxLeft + 2.5, custY);
    doc.text(clientNameLines, boxLeft + 18, custY);
    custY += clientNameLines.length * 4.2 + 0.8;

    if (clientAddrLines.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.text('Address', boxLeft + 2.5, custY);
      doc.setFont('helvetica', 'normal');
      doc.text(clientAddrLines, boxLeft + 18, custY);
      custY += clientAddrLines.length * 4.2 + 0.8;
    }
    if (clientEmailLines.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.text('Email', boxLeft + 2.5, custY);
      doc.setFont('helvetica', 'normal');
      doc.text(clientEmailLines, boxLeft + 18, custY);
    }

    metaPairs.forEach(([lbl, val], idx) => {
      const y = curY + 6 + idx * 5.4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.text(lbl, splitX + 3, y);
      doc.setFont('helvetica', 'bold');
      const valLines = doc.splitTextToSize(String(val), boxLeft + boxW - splitX - 31);
      doc.text(valLines[0] || String(val), splitX + 29, y);
    });
    curY += custBlockH;

    // Row 3: Boxed Item Table with Vertical Lines
    const cSr = boxLeft;
    const cName = boxLeft + 13;
    const cQty = boxLeft + boxW - 60;
    const cRate = boxLeft + boxW - 34;
    const cTax = boxLeft + boxW - 26;
    const cAmt = boxLeft + boxW;

    const tableTop = curY;
    doc.setFillColor(hr, hg, hb);
    doc.rect(boxLeft, curY, boxW, 8, 'F');
    doc.rect(boxLeft, curY, boxW, 8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...headerTextRgb);
    doc.text('Sr.', cSr + 6.5, curY + 5.3, { align: 'center' });
    doc.text('Name of Product / Service', (cName + cQty) / 2, curY + 5.3, { align: 'center' });
    doc.text('Qty', (cQty + cRate) / 2, curY + 5.3, { align: 'center' });
    doc.text('Rate', (cRate + cTax) / 2 + 4, curY + 5.3, { align: 'center' });
    doc.text('Amount', cAmt - 3, curY + 5.3, { align: 'right' });
    curY += 8;

    items.forEach((item, idx) => {
      const qty = Math.max(0, Number(item.qty) || 0);
      const rate = Math.max(0, Number(item.rate) || 0);
      const amt = qty * rate;
      const wrapped = doc.splitTextToSize((item.description || '').trim() || 'Item', cQty - cName - 5);
      const rH = Math.max(7.5, wrapped.length * 4.2 + 3.4);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(tr, tg, tb);
      doc.text(String(idx + 1), cSr + 6.5, curY + 5, { align: 'center' });
      doc.text(wrapped, cName + 2.5, curY + 5);
      doc.text(String(qty), (cQty + cRate) / 2, curY + 5, { align: 'center' });
      doc.text(formatMoney(rate, currency, true), cTax - 2.5, curY + 5, { align: 'right' });
      doc.text(formatMoney(amt, currency, true), cAmt - 2.5, curY + 5, { align: 'right' });
      curY += rH;
    });

    // Summary charges inside table box
    const extraLines = [];
    if (totals.discountAmount > 0) {
      extraLines.push(['Discount', `-${formatMoney(totals.discountAmount, currency, true)}`]);
    }
    if (Number(invoice.taxRate) > 0) {
      extraLines.push([`Tax (${invoice.taxRate}%)`, formatMoney(totals.taxAmount, currency, true)]);
    }
    totals.customTaxLines.forEach((l) =>
      extraLines.push([l.label, formatMoney(l.amount, currency, true)])
    );
    if (totals.shippingAmount > 0) {
      extraLines.push(['Shipping', formatMoney(totals.shippingAmount, currency, true)]);
    }
    if (extraLines.length > 0) {
      doc.line(boxLeft, curY, cAmt, curY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('Subtotal', cQty - 3.5, curY + 4.8, { align: 'right' });
      doc.text(formatMoney(totals.subtotal, currency, true), cAmt - 2.5, curY + 4.8, {
        align: 'right',
      });
      curY += 5.8;
      extraLines.forEach(([lbl, val]) => {
        doc.setFont('helvetica', 'bold');
        doc.text(lbl, cQty - 3.5, curY + 4.6, { align: 'right' });
        doc.setFont('helvetica', 'normal');
        doc.text(val, cAmt - 2.5, curY + 4.6, { align: 'right' });
        curY += 5.2;
      });
    }

    const bodyBottom = Math.max(curY + 4, tableTop + 56);
    doc.rect(boxLeft, tableTop, boxW, bodyBottom - tableTop);
    [cName, cQty, cRate, cTax].forEach((vx) => doc.line(vx, tableTop, vx, bodyBottom));
    curY = bodyBottom;

    // Total Row
    doc.rect(boxLeft, curY, boxW, 8);
    [cQty, cRate, cTax].forEach((vx) => doc.line(vx, curY, vx, curY + 8));
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('Total', cQty - 3.5, curY + 5.2, { align: 'right' });
    doc.text(String(totalQty), (cQty + cRate) / 2, curY + 5.2, { align: 'center' });
    doc.text(formatMoney(totals.total, currency, true), cAmt - 2.5, curY + 5.2, { align: 'right' });
    curY += 8;

    // Amount in words
    const wordsText = amountToWords(totals.total, currency);
    const wrappedWords = doc.splitTextToSize(wordsText, boxW - 24);
    const wordsH = 7.5 + wrappedWords.length * 4.4;
    doc.rect(boxLeft, curY, boxW, wordsH);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Total in words', boxLeft + 2.5, curY + 4.8);
    doc.text('(E & O.E.)', cAmt - 2.5, curY + 4.8, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(wrappedWords, boxLeft + 2.5, curY + 9.5);
    curY += wordsH;

    // Footer 2-col Bank & Signature Grid (+ optional Payment QR & Signature/Stamp Image)
    const fSplit = boxLeft + boxW * 0.56;
    const footerNotes = [
      ...(invoice.paymentDetails?.trim() ? [`Payment: ${invoice.paymentDetails.trim()}`] : []),
      ...(invoice.notes?.trim() ? [`Terms: ${invoice.notes.trim()}`] : []),
      ...(Array.isArray(invoice.customNotes)
        ? invoice.customNotes
            .filter((n) => n?.label?.trim() && n?.value?.trim())
            .map((n) => `${n.label.trim()}: ${n.value.trim()}`)
        : []),
    ];

    const qrImageDataUrl = gstExtras?.qrImageDataUrl || null;
    const signatureDataUrl = gstExtras?.signatureDataUrl || null;
    const qrTextValue = (invoice.gstQrText || '').trim();
    const hasQr = Boolean(qrImageDataUrl || qrTextValue);
    const qrBoxW = hasQr ? 26 : 0;

    const bankTextW = fSplit - boxLeft - (hasQr ? qrBoxW + 8 : 6);
    const fLines = doc.splitTextToSize(
      footerNotes.join('\n') || 'Payment due as agreed.',
      Math.max(40, bankTextW)
    );
    const leftBlockH = Math.max(hasQr ? 36 : 30, 12 + fLines.length * 4.3);
    const sigBlockH = signatureDataUrl ? 44 : 36;
    const footH = Math.max(leftBlockH, sigBlockH);

    if (curY + footH > pageH - 14) {
      doc.addPage();
      paintPageBackground();
      curY = 18;
    }

    doc.rect(boxLeft, curY, boxW, footH);
    doc.line(fSplit, curY, fSplit, curY + footH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.text('Bank & Terms Details', boxLeft + 3, curY + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(fLines, boxLeft + 3, curY + 10.5);

    if (hasQr) {
      const qrSize = 22;
      const qrX = fSplit - qrSize - 3.5;
      const qrY = curY + 4;
      if (qrImageDataUrl) {
        const qDims = await loadImageDimensions(qrImageDataUrl);
        if (qDims) {
          try {
            doc.addImage(qrImageDataUrl, qrX, qrY, qrSize, qrSize);
          } catch {
            // Ignore non-embeddable QR format
          }
        }
      } else if (qrTextValue) {
        const modules = getQrModules(qrTextValue, 'M');
        if (modules.length > 0) {
          const cell = qrSize / modules.length;
          doc.setFillColor(255, 255, 255);
          doc.rect(qrX, qrY, qrSize, qrSize, 'F');
          doc.setFillColor(15, 23, 42);
          for (let r = 0; r < modules.length; r++) {
            for (let c = 0; c < modules.length; c++) {
              if (modules[r][c]) {
                doc.rect(qrX + c * cell, qrY + r * cell, cell + 0.05, cell + 0.05, 'F');
              }
            }
          }
        }
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(tr, tg, tb);
      doc.text(
        (invoice.gstQrLabel || 'Pay using QR').trim() || 'Pay using QR',
        qrX + qrSize / 2,
        qrY + qrSize + 3.5,
        { align: 'center' }
      );
    }

    const sigCenterX = (fSplit + cAmt) / 2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(
      'Certified that the particulars given above are true and correct.',
      sigCenterX,
      curY + 5,
      { align: 'center' }
    );
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(tr, tg, tb);
    doc.text(`For ${invoice.businessName?.trim() || 'Business'}`, sigCenterX, curY + 10.5, {
      align: 'center',
    });

    if (signatureDataUrl) {
      const sDims = await loadImageDimensions(signatureDataUrl);
      if (sDims) {
        const maxSw = 36;
        const maxSh = 17;
        const ratio = Math.min(maxSw / sDims.w, maxSh / sDims.h);
        const sw = sDims.w * ratio;
        const sh = sDims.h * ratio;
        try {
          doc.addImage(
            signatureDataUrl,
            sigCenterX - sw / 2,
            curY + 13.5 + (maxSh - sh) / 2,
            sw,
            sh
          );
        } catch {
          // Ignore non-embeddable signature image
        }
      }
    }

    doc.line(fSplit, curY + footH - 6.5, cAmt, curY + footH - 6.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(tr, tg, tb);
    doc.text('Authorised Signatory', sigCenterX, curY + footH - 2, { align: 'center' });

    curY += footH + 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('Thank you for your business!', boxLeft, curY);
    return doc.output('blob');
  }

  if (template === 'boutique') {
    // Editorial Monochrome Studio Invoice (Image 1)
    let topLeftY = 16;
    if (logoDataUrl) {
      const dims = await loadImageDimensions(logoDataUrl);
      if (dims) {
        const ratio = Math.min(34 / dims.w, 18 / dims.h);
        const lw = dims.w * ratio;
        const lh = dims.h * ratio;
        try {
          doc.addImage(logoDataUrl, margin, topLeftY, lw, lh);
        } catch {
          // Ignore invalid logo
        }
      }
    }

    doc.setTextColor(tr, tg, tb);
    doc.setFont('times', 'normal');
    doc.setFontSize(28);
    doc.text('Invoice', pageW - margin, 26, { align: 'right' });

    curY = 44;
    let bY = curY;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(tr, tg, tb);
    doc.text('Billed to:', margin, bY);
    bY += 5.2;
    doc.setFont('helvetica', 'normal');
    doc.text(invoice.clientName?.trim() || 'Client Name', margin, bY);
    bY += 4.5;
    if (invoice.clientEmail?.trim()) {
      doc.text(invoice.clientEmail.trim(), margin, bY);
      bY += 4.5;
    }
    if (invoice.clientAddress?.trim()) {
      const cLines = doc.splitTextToSize(invoice.clientAddress.trim(), 84);
      doc.text(cLines, margin, bY);
      bY += cLines.length * 4.4;
    }

    let rY = curY;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Invoice No. ${invoice.invoiceNumber?.trim() || 'INV-1001'}`, pageW - margin, rY, {
      align: 'right',
    });
    rY += 5;
    doc.text(invoice.issueDate || '-', pageW - margin, rY, { align: 'right' });
    if (invoice.dueDate) {
      rY += 4.6;
      doc.text(`Due: ${invoice.dueDate}`, pageW - margin, rY, { align: 'right' });
    }

    curY = Math.max(bY, rY) + 10;

    // Clean border-bottom header table (Image 1 style)
    const cDesc = margin;
    const cQty = margin + contentW * 0.56;
    const cRate = margin + contentW * 0.77;
    const cTot = pageW - margin;

    const drawBoutiqueHeader = (yPos) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(tr, tg, tb);
      doc.text('Item', cDesc, yPos + 5);
      doc.text('Quantity', cQty, yPos + 5, { align: 'center' });
      doc.text('Unit Price', cRate, yPos + 5, { align: 'right' });
      doc.text('Total', cTot, yPos + 5, { align: 'right' });
      doc.setDrawColor(tr, tg, tb);
      doc.setLineWidth(0.45);
      doc.line(margin, yPos + 8.5, pageW - margin, yPos + 8.5);
      return yPos + 9;
    };
    curY = drawBoutiqueHeader(curY);

    const items = Array.isArray(invoice.items) ? invoice.items : [];
    items.forEach((item) => {
      const qty = Math.max(0, Number(item.qty) || 0);
      const rate = Math.max(0, Number(item.rate) || 0);
      const amt = qty * rate;
      const wrapped = doc.splitTextToSize((item.description || '').trim() || 'Item', contentW * 0.45);
      const rH = Math.max(10, wrapped.length * 4.8 + 5);

      if (curY + rH > pageH - 48) {
        doc.addPage();
        paintPageBackground();
        curY = 18;
        curY = drawBoutiqueHeader(curY);
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(tr, tg, tb);
      doc.text(wrapped, cDesc, curY + 6);
      doc.text(String(qty), cQty, curY + 6, { align: 'center' });
      doc.text(formatMoney(rate, currency, true), cRate, curY + 6, { align: 'right' });
      doc.text(formatMoney(amt, currency, true), cTot, curY + 6, { align: 'right' });
      curY += rH;
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.line(margin, curY, pageW - margin, curY);
    });

    curY += 7;
    const sumLblX = margin + contentW - 44;
    const drawBoutiqueSum = (lbl, val) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(tr, tg, tb);
      doc.text(lbl, sumLblX, curY);
      doc.setFont('helvetica', 'normal');
      doc.text(val, cTot, curY, { align: 'right' });
      curY += 6;
    };
    drawBoutiqueSum('Subtotal', formatMoney(totals.subtotal, currency, true));
    if (totals.discountAmount > 0) {
      drawBoutiqueSum('Discount', `-${formatMoney(totals.discountAmount, currency, true)}`);
    }
    if (Number(invoice.taxRate) > 0) {
      drawBoutiqueSum(`Tax (${invoice.taxRate}%)`, formatMoney(totals.taxAmount, currency, true));
    }
    totals.customTaxLines.forEach((l) =>
      drawBoutiqueSum(l.label, formatMoney(l.amount, currency, true))
    );
    if (totals.shippingAmount > 0) {
      drawBoutiqueSum('Shipping', formatMoney(totals.shippingAmount, currency, true));
    }

    // Flush-right solid dark Total bar (Image 1 signature element!)
    curY += 2;
    const barX = margin + contentW - 76;
    doc.setFillColor(ar, ag, ab);
    doc.rect(barX, curY, pageW - barX, 11.5, 'F');
    doc.setTextColor(...accentTextRgb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Total', barX + 6, curY + 7.6);
    doc.text(formatMoney(totals.total, currency, true), cTot, curY + 7.6, { align: 'right' });
    curY += 22;

    if (curY + 34 > pageH - 14) {
      doc.addPage();
      paintPageBackground();
      curY = 24;
    }

    doc.setTextColor(tr, tg, tb);
    doc.setFont('times', 'italic');
    doc.setFontSize(22);
    doc.text('Thank You!', margin, curY);
    curY += 12;

    let footLeftY = curY;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Payment Information', margin, footLeftY);
    footLeftY += 4.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    const payText = [
      invoice.paymentDetails?.trim(),
      invoice.notes?.trim(),
      ...(Array.isArray(invoice.customNotes)
        ? invoice.customNotes
            .filter((n) => n?.label?.trim() && n?.value?.trim())
            .map((n) => `${n.label.trim()}: ${n.value.trim()}`)
        : []),
    ]
      .filter(Boolean)
      .join('\n');
    if (payText) {
      const pLines = doc.splitTextToSize(payText, 92);
      doc.text(pLines, margin, footLeftY);
    }

    doc.setFont('times', 'normal');
    doc.setFontSize(13);
    doc.text(invoice.businessName?.trim() || 'Your Business Name', cTot, curY + 4, {
      align: 'right',
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    if (invoice.businessAddress?.trim()) {
      const baLines = doc.splitTextToSize(invoice.businessAddress.trim(), 78);
      doc.text(baLines, cTot, curY + 9.5, { align: 'right' });
    }

    return doc.output('blob');
  }

  if (template === 'executive') {
    // Bold full-width top accent banner
    const bannerH = 40;
    doc.setFillColor(ar, ag, ab);
    doc.rect(0, 0, pageW, bannerH, 'F');

    let leftY = 13;
    if (logoDataUrl) {
      const dims = await loadImageDimensions(logoDataUrl);
      if (dims) {
        const ratio = Math.min(34 / dims.w, 15 / dims.h);
        const lw = dims.w * ratio;
        const lh = dims.h * ratio;
        try {
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(margin, 9, lw + 4, lh + 4, 1.5, 1.5, 'F');
          doc.addImage(logoDataUrl, margin + 2, 11, lw, lh);
          leftY = 11 + lh + 7;
        } catch {
          // Ignore invalid logo format
        }
      }
    }

    doc.setTextColor(...accentTextRgb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(invoice.businessName?.trim() || 'Your Business Name', margin, leftY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const contactLine = [invoice.businessEmail?.trim(), invoice.businessPhone?.trim()]
      .filter(Boolean)
      .join('  ·  ');
    if (contactLine) {
      doc.text(contactLine, margin, Math.min(bannerH - 4, leftY + 5.5));
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('INVOICE', pageW - margin, 18, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`#${invoice.invoiceNumber?.trim() || 'INV-1001'}`, pageW - margin, 25.5, {
      align: 'right',
    });

    // Three-column meta strip under banner
    curY = bannerH + 10;
    let colLeftY = curY;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(ar, ag, ab);
    doc.text('FROM', margin, colLeftY);
    colLeftY += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(tr, tg, tb);
    if (invoice.businessAddress?.trim()) {
      const addrLines = doc.splitTextToSize(invoice.businessAddress.trim(), 78);
      doc.text(addrLines, margin, colLeftY);
      colLeftY += addrLines.length * 4.3;
    }
    if (invoice.businessTaxId?.trim()) {
      doc.text(`Tax ID: ${invoice.businessTaxId.trim()}`, margin, colLeftY);
      colLeftY += 4.3;
    }

    let colMidY = curY;
    const midX = margin + 84;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(ar, ag, ab);
    doc.text('BILL TO', midX, colMidY);
    colMidY += 4.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(tr, tg, tb);
    doc.text(invoice.clientName?.trim() || 'Client Name', midX, colMidY);
    colMidY += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    if (invoice.clientEmail?.trim()) {
      doc.text(invoice.clientEmail.trim(), midX, colMidY);
      colMidY += 4.3;
    }
    if (invoice.clientAddress?.trim()) {
      const cLines = doc.splitTextToSize(invoice.clientAddress.trim(), 54);
      doc.text(cLines, midX, colMidY);
      colMidY += cLines.length * 4.3;
    }

    let colRightY = curY;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(ar, ag, ab);
    doc.text('DATES', pageW - margin, colRightY, { align: 'right' });
    colRightY += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(tr, tg, tb);
    doc.text(`Issued: ${invoice.issueDate || '-'}`, pageW - margin, colRightY, { align: 'right' });
    colRightY += 4.3;
    doc.text(`Due: ${invoice.dueDate || '-'}`, pageW - margin, colRightY, { align: 'right' });
    colRightY += 4.3;
    if (invoice.poNumber?.trim()) {
      doc.text(`PO: ${invoice.poNumber.trim()}`, pageW - margin, colRightY, { align: 'right' });
      colRightY += 4.3;
    }

    curY = Math.max(colLeftY, colMidY, colRightY) + 8;
  } else if (template === 'minimal') {
    // Editorial Minimal Swiss header
    let leftY = 18;
    if (logoDataUrl) {
      const dims = await loadImageDimensions(logoDataUrl);
      if (dims) {
        const ratio = Math.min(34 / dims.w, 16 / dims.h);
        const lw = dims.w * ratio;
        const lh = dims.h * ratio;
        try {
          doc.addImage(logoDataUrl, margin, leftY, lw, lh);
          leftY += lh + 5;
        } catch {
          // Ignore invalid logo format
        }
      }
    }

    doc.setTextColor(tr, tg, tb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('INVOICE', margin, leftY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`No. ${invoice.invoiceNumber?.trim() || 'INV-1001'}`, margin, leftY + 5.5);
    leftY += 10;

    let rightY = 20;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(tr, tg, tb);
    doc.text(invoice.businessName?.trim() || 'Your Business Name', pageW - margin, rightY, {
      align: 'right',
    });
    rightY += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    if (invoice.businessEmail?.trim()) {
      doc.text(invoice.businessEmail.trim(), pageW - margin, rightY, { align: 'right' });
      rightY += 4.3;
    }
    if (invoice.businessPhone?.trim()) {
      doc.text(invoice.businessPhone.trim(), pageW - margin, rightY, { align: 'right' });
      rightY += 4.3;
    }
    if (invoice.businessAddress?.trim()) {
      const aLines = doc.splitTextToSize(invoice.businessAddress.trim(), 76);
      doc.text(aLines, pageW - margin, rightY, { align: 'right' });
      rightY += aLines.length * 4.3;
    }
    if (invoice.businessTaxId?.trim()) {
      doc.text(`Tax ID: ${invoice.businessTaxId.trim()}`, pageW - margin, rightY, {
        align: 'right',
      });
      rightY += 4.3;
    }

    curY = Math.max(leftY, rightY) + 6;
    doc.setDrawColor(ar, ag, ab);
    doc.setLineWidth(0.7);
    doc.line(margin, curY, pageW - margin, curY);
    curY += 8;

    let billY = curY;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('BILLED TO', margin, billY);
    billY += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(tr, tg, tb);
    doc.text(invoice.clientName?.trim() || 'Client Name', margin, billY);
    billY += 4.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(71, 85, 105);
    if (invoice.clientEmail?.trim()) {
      doc.text(invoice.clientEmail.trim(), margin, billY);
      billY += 4.3;
    }
    if (invoice.clientAddress?.trim()) {
      const cLines = doc.splitTextToSize(invoice.clientAddress.trim(), 86);
      doc.text(cLines, margin, billY);
      billY += cLines.length * 4.3;
    }

    let metaY = curY;
    const minimalMeta = [
      ['ISSUE DATE', invoice.issueDate || '-'],
      ['DUE DATE', invoice.dueDate || '-'],
    ];
    if (invoice.poNumber?.trim()) minimalMeta.push(['REFERENCE', invoice.poNumber.trim()]);
    minimalMeta.forEach(([lbl, val]) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(lbl, pageW - margin - 42, metaY, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      doc.setTextColor(tr, tg, tb);
      doc.text(String(val), pageW - margin, metaY, { align: 'right' });
      metaY += 5.2;
    });

    curY = Math.max(billY, metaY) + 7;
  } else if (template === 'simple') {
    // Simple & clean Black & White default layout
    let leftY = 18;
    if (logoDataUrl) {
      const dims = await loadImageDimensions(logoDataUrl);
      if (dims) {
        const ratio = Math.min(34 / dims.w, 16 / dims.h);
        const lw = dims.w * ratio;
        const lh = dims.h * ratio;
        try {
          doc.addImage(logoDataUrl, margin, leftY, lw, lh);
          leftY += lh + 4;
        } catch {
          // Ignore invalid logo format
        }
      }
    }

    doc.setTextColor(tr, tg, tb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(invoice.businessName?.trim() || 'Your Business Name', margin, leftY);
    leftY += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    if (invoice.businessEmail?.trim()) {
      doc.text(invoice.businessEmail.trim(), margin, leftY);
      leftY += 4.3;
    }
    if (invoice.businessPhone?.trim()) {
      doc.text(invoice.businessPhone.trim(), margin, leftY);
      leftY += 4.3;
    }
    if (invoice.businessAddress?.trim()) {
      const aLines = doc.splitTextToSize(invoice.businessAddress.trim(), 86);
      doc.text(aLines, margin, leftY);
      leftY += aLines.length * 4.3;
    }
    if (invoice.businessTaxId?.trim()) {
      doc.text(`Tax ID: ${invoice.businessTaxId.trim()}`, margin, leftY);
      leftY += 4.3;
    }

    let rightY = 20;
    doc.setTextColor(tr, tg, tb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('INVOICE', pageW - margin, rightY, { align: 'right' });
    rightY += 7.5;

    const simpleMeta = [
      ['Invoice #:', invoice.invoiceNumber?.trim() || 'INV-1001'],
      ['Issue Date:', invoice.issueDate || '-'],
      ['Due Date:', invoice.dueDate || '-'],
    ];
    if (invoice.poNumber?.trim()) simpleMeta.push(['PO / Ref:', invoice.poNumber.trim()]);
    doc.setFontSize(9);
    simpleMeta.forEach(([lbl, val]) => {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text(lbl, pageW - margin - 40, rightY, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(tr, tg, tb);
      doc.text(String(val), pageW - margin, rightY, { align: 'right' });
      rightY += 4.8;
    });

    curY = Math.max(leftY, rightY) + 6;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.line(margin, curY, pageW - margin, curY);
    curY += 7;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('BILL TO', margin, curY);
    curY += 4.8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(tr, tg, tb);
    doc.text(invoice.clientName?.trim() || 'Client Name', margin, curY);
    curY += 4.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    if (invoice.clientEmail?.trim()) {
      doc.text(invoice.clientEmail.trim(), margin, curY);
      curY += 4.3;
    }
    if (invoice.clientAddress?.trim()) {
      const cLines = doc.splitTextToSize(invoice.clientAddress.trim(), contentW * 0.6);
      doc.text(cLines, margin, curY);
      curY += cLines.length * 4.3;
    }

    curY += 6;
  } else {
    // Classic template
    doc.setFillColor(ar, ag, ab);
    doc.rect(0, 0, pageW, 4, 'F');

    let leftY = 16;
    if (logoDataUrl) {
      const dims = await loadImageDimensions(logoDataUrl);
      if (dims) {
        const maxLogoW = 38;
        const maxLogoH = 18;
        const ratio = Math.min(maxLogoW / dims.w, maxLogoH / dims.h);
        const lw = dims.w * ratio;
        const lh = dims.h * ratio;
        try {
          doc.addImage(logoDataUrl, margin, leftY, lw, lh);
          leftY += lh + 4;
        } catch {
          // Ignore non-embeddable logo format safely
        }
      }
    }

    doc.setTextColor(tr, tg, tb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(invoice.businessName?.trim() || 'Your Business Name', margin, leftY);
    leftY += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    if (invoice.businessEmail?.trim()) {
      doc.text(invoice.businessEmail.trim(), margin, leftY);
      leftY += 4.5;
    }
    if (invoice.businessPhone?.trim()) {
      doc.text(invoice.businessPhone.trim(), margin, leftY);
      leftY += 4.5;
    }
    if (invoice.businessAddress?.trim()) {
      const addrLines = doc.splitTextToSize(invoice.businessAddress.trim(), 88);
      doc.text(addrLines, margin, leftY);
      leftY += addrLines.length * 4.5;
    }
    if (invoice.businessTaxId?.trim()) {
      doc.text(`Tax ID: ${invoice.businessTaxId.trim()}`, margin, leftY);
      leftY += 4.5;
    }

    let rightY = 20;
    doc.setTextColor(ar, ag, ab);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('INVOICE', pageW - margin, rightY, { align: 'right' });
    rightY += 8;

    const metaRows = [
      ['Invoice #:', invoice.invoiceNumber?.trim() || 'INV-1001'],
      ['Issue Date:', invoice.issueDate || '-'],
      ['Due Date:', invoice.dueDate || '-'],
    ];
    if (invoice.poNumber?.trim()) {
      metaRows.push(['Reference / PO:', invoice.poNumber.trim()]);
    }

    doc.setFontSize(9.5);
    metaRows.forEach(([label, value]) => {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text(label, pageW - margin - 44, rightY, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(tr, tg, tb);
      doc.text(String(value), pageW - margin, rightY, { align: 'right' });
      rightY += 5.2;
    });

    curY = Math.max(leftY, rightY) + 8;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.line(margin, curY, pageW - margin, curY);
    curY += 8;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(ar, ag, ab);
    doc.text('BILL TO', margin, curY);
    curY += 5.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(tr, tg, tb);
    doc.text(invoice.clientName?.trim() || 'Client Name', margin, curY);
    curY += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    if (invoice.clientEmail?.trim()) {
      doc.text(invoice.clientEmail.trim(), margin, curY);
      curY += 4.5;
    }
    if (invoice.clientAddress?.trim()) {
      const clientLines = doc.splitTextToSize(invoice.clientAddress.trim(), contentW * 0.6);
      doc.text(clientLines, margin, curY);
      curY += clientLines.length * 4.5;
    }

    curY += 6;
  }

  // Table Columns
  const colDescX = margin + 3;
  const colQtyX = margin + contentW - 62;
  const colRateX = margin + contentW - 34;
  const colAmtX = margin + contentW - 3;

  const drawTableHeader = (yPos) => {
    if (template === 'minimal' || template === 'simple') {
      doc.setDrawColor(hr, hg, hb);
      doc.setLineWidth(0.45);
      doc.line(margin, yPos + 8.5, margin + contentW, yPos + 8.5);
      doc.setTextColor(hr, hg, hb);
    } else {
      doc.setFillColor(hr, hg, hb);
      doc.rect(margin, yPos, contentW, 8.8, 'F');
      doc.setTextColor(...headerTextRgb);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('ITEM / DESCRIPTION', colDescX, yPos + 5.7);
    doc.text('QTY', colQtyX, yPos + 5.7, { align: 'right' });
    doc.text('RATE', colRateX, yPos + 5.7, { align: 'right' });
    doc.text('AMOUNT', colAmtX, yPos + 5.7, { align: 'right' });
    return yPos + 8.8;
  };

  curY = drawTableHeader(curY);

  const items = Array.isArray(invoice.items) && invoice.items.length > 0 ? invoice.items : [];
  items.forEach((item, idx) => {
    const descText = (item.description || '').trim() || 'Item';
    const qty = Math.max(0, Number(item.qty) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    const amount = qty * rate;

    const wrappedDesc = doc.splitTextToSize(descText, contentW - 92);
    const rowH = Math.max(9, wrappedDesc.length * 4.8 + 4.5);

    if (curY + rowH > pageH - 42) {
      doc.addPage();
      paintPageBackground();
      curY = 18;
      curY = drawTableHeader(curY);
    }

    if (template === 'executive' && idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, curY, contentW, rowH, 'F');
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(tr, tg, tb);
    doc.text(wrappedDesc, colDescX, curY + 5.5);
    doc.text(String(qty), colQtyX, curY + 5.5, { align: 'right' });
    doc.text(formatMoney(rate, currency, true), colRateX, curY + 5.5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatMoney(amount, currency, true), colAmtX, curY + 5.5, { align: 'right' });

    curY += rowH;
    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.3);
    doc.line(margin, curY, margin + contentW, curY);
  });

  // Totals Summary Block
  curY += 6;
  if (curY + 46 > pageH - 20) {
    doc.addPage();
    paintPageBackground();
    curY = 20;
  }

  const sumLabelX = margin + contentW - 44;
  const sumValX = margin + contentW - 3;

  const drawSummaryLine = (label, valueStr) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(label, sumLabelX, curY, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(tr, tg, tb);
    doc.text(valueStr, sumValX, curY, { align: 'right' });
    curY += 5.8;
  };

  drawSummaryLine('Subtotal', formatMoney(totals.subtotal, currency, true));
  if (totals.discountAmount > 0) {
    drawSummaryLine(
      invoice.discountType === 'percent'
        ? `Discount (${invoice.discountValue || 0}%)`
        : 'Discount',
      `-${formatMoney(totals.discountAmount, currency, true)}`
    );
  }
  if (Number(invoice.taxRate) > 0) {
    drawSummaryLine(`Tax (${invoice.taxRate}%)`, formatMoney(totals.taxAmount, currency, true));
  }
  totals.customTaxLines.forEach((line) => {
    drawSummaryLine(line.label, formatMoney(line.amount, currency, true));
  });
  if (totals.shippingAmount > 0) {
    drawSummaryLine('Shipping', formatMoney(totals.shippingAmount, currency, true));
  }

  curY += 1;
  if (template === 'minimal' || template === 'simple') {
    const lineR = template === 'simple' ? tr : ar;
    const lineG = template === 'simple' ? tg : ag;
    const lineB = template === 'simple' ? tb : ab;
    doc.setDrawColor(lineR, lineG, lineB);
    doc.setLineWidth(0.45);
    doc.line(margin + contentW - 76, curY, margin + contentW, curY);
    doc.setTextColor(tr, tg, tb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('TOTAL DUE', margin + contentW - 76, curY + 6.5);
    if (template === 'minimal') doc.setTextColor(ar, ag, ab);
    doc.text(formatMoney(totals.total, currency, true), sumValX, curY + 6.5, { align: 'right' });
    doc.setLineWidth(0.75);
    doc.line(margin + contentW - 76, curY + 9.5, margin + contentW, curY + 9.5);
    curY += 16;
  } else {
    doc.setFillColor(ar, ag, ab);
    doc.rect(margin + contentW - 76, curY, 76, 10, 'F');
    doc.setTextColor(...accentTextRgb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('TOTAL DUE', margin + contentW - 72, curY + 6.6);
    doc.text(formatMoney(totals.total, currency, true), sumValX, curY + 6.6, { align: 'right' });
    curY += 16;
  }

  // Payment Instructions & Notes
  const drawFooterBlock = (heading, text) => {
    if (!text?.trim()) return;
    const lines = doc.splitTextToSize(text.trim(), contentW);
    if (curY + lines.length * 4.5 + 10 > pageH - 14) {
      doc.addPage();
      paintPageBackground();
      curY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(heading.toUpperCase(), margin, curY);
    curY += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(tr, tg, tb);
    doc.text(lines, margin, curY);
    curY += lines.length * 4.5 + 5;
  };

  drawFooterBlock('Payment Details', invoice.paymentDetails);
  drawFooterBlock('Notes & Terms', invoice.notes);

  const customNotesList = Array.isArray(invoice.customNotes) ? invoice.customNotes : [];
  customNotesList.forEach((entry) => {
    const lbl = String(entry?.label || '').trim();
    const val = String(entry?.value || '').trim();
    if (lbl && val) {
      drawFooterBlock(lbl, val);
    }
  });

  return doc.output('blob');
}
