import { PDFDocument, PDFName, PDFString } from 'pdf-lib';

const EXIF_TAG_MAP = {
  0x010e: { key: 'description', cat: 'Description', label: 'Description / Title' },
  0x010f: { key: 'make', cat: 'Camera', label: 'Camera Make' },
  0x0110: { key: 'model', cat: 'Camera', label: 'Camera Model' },
  0x0112: { key: 'orientation', cat: 'Image', label: 'Orientation' },
  0x0131: { key: 'software', cat: 'Software', label: 'Software / Editor' },
  0x0132: { key: 'dateTime', cat: 'Date & Time', label: 'Modified Date' },
  0x013b: { key: 'author', cat: 'Author', label: 'Author / Artist' },
  0x8298: { key: 'copyright', cat: 'Author', label: 'Copyright' },
  0x9003: { key: 'dateTaken', cat: 'Date & Time', label: 'Date Taken' },
  0x9004: { key: 'digitizedDate', cat: 'Date & Time', label: 'Digitized Date' },
  0xa430: { key: 'owner', cat: 'Author', label: 'Camera Owner' },
  0xa431: { key: 'serial', cat: 'Camera', label: 'Body Serial Number' },
  0xa433: { key: 'lensMake', cat: 'Camera', label: 'Lens Make' },
  0xa434: { key: 'lensModel', cat: 'Camera', label: 'Lens Model' },
  0x829a: { key: 'exposure', cat: 'Camera', label: 'Exposure Time' },
  0x829d: { key: 'fNumber', cat: 'Camera', label: 'F-Number' },
  0x8827: { key: 'iso', cat: 'Camera', label: 'ISO Speed' },
  0x920a: { key: 'focalLength', cat: 'Camera', label: 'Focal Length' },
};

const GPS_TAG_MAP = {
  0x0001: 'Latitude Ref',
  0x0002: 'GPS Latitude',
  0x0003: 'Longitude Ref',
  0x0004: 'GPS Longitude',
  0x0005: 'Altitude Ref',
  0x0006: 'GPS Altitude',
  0x001d: 'GPS Date Stamp',
};

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_STRIP_CHUNKS = new Set(['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME', 'pHYs', 'iCCP']);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function readAscii(view, start, length) {
  let out = '';
  const end = Math.min(view.byteLength, start + length);
  for (let i = start; i < end; i++) {
    const code = view.getUint8(i);
    if (code === 0) break;
    if (code >= 32 && code <= 126) out += String.fromCharCode(code);
  }
  return out.trim();
}

function parseExifBuffer(bytes, tags) {
  if (!bytes || bytes.length < 14) return;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  let tiffOffset = 0;
  if (
    view.getUint8(0) === 0x45 &&
    view.getUint8(1) === 0x78 &&
    view.getUint8(2) === 0x69 &&
    view.getUint8(3) === 0x66 &&
    view.getUint8(4) === 0x00 &&
    view.getUint8(5) === 0x00
  ) {
    tiffOffset = 6;
  }

  if (tiffOffset + 8 >= view.byteLength) return;
  const endianMarker = view.getUint16(tiffOffset, false);
  const littleEndian = endianMarker === 0x4949;
  if (!littleEndian && endianMarker !== 0x4d4d) return;
  if (view.getUint16(tiffOffset + 2, littleEndian) !== 0x002a) return;

  const firstIfdOffset = view.getUint32(tiffOffset + 4, littleEndian);
  const seen = new Set();

  const readIfdValue = (type, count, valueOffsetField) => {
    const typeSizes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
    const unitSize = typeSizes[type] || 1;
    const totalSize = count * unitSize;
    const dataOffset =
      totalSize <= 4
        ? valueOffsetField
        : tiffOffset + view.getUint32(valueOffsetField, littleEndian);

    if (dataOffset < tiffOffset || dataOffset >= view.byteLength) return '';

    if (type === 1 && count >= 1 && dataOffset < view.byteLength) {
      return String(view.getUint8(dataOffset));
    }
    if (type === 2) return readAscii(view, dataOffset, totalSize);
    if (type === 3 && count >= 1 && dataOffset + 2 <= view.byteLength) {
      return String(view.getUint16(dataOffset, littleEndian));
    }
    if (type === 4 && count >= 1 && dataOffset + 4 <= view.byteLength) {
      return String(view.getUint32(dataOffset, littleEndian));
    }
    if (type === 5 && count === 3 && dataOffset + 24 <= view.byteLength) {
      const parts = [];
      for (let r = 0; r < 3; r++) {
        const num = view.getUint32(dataOffset + r * 8, littleEndian);
        const den = view.getUint32(dataOffset + r * 8 + 4, littleEndian);
        parts.push(den ? (num / den).toFixed(r === 2 ? 2 : 0) : '0');
      }
      return `${parts[0]}° ${parts[1]}' ${parts[2]}"`;
    }
    if (type === 5 && count >= 1 && dataOffset + 8 <= view.byteLength) {
      const num = view.getUint32(dataOffset, littleEndian);
      const den = view.getUint32(dataOffset + 4, littleEndian);
      return den ? (num / den).toFixed(2) : '';
    }
    return '';
  };

  const scanIfd = (relOffset, mode) => {
    const ifdStart = tiffOffset + relOffset;
    if (ifdStart < tiffOffset || ifdStart + 2 > view.byteLength || seen.has(ifdStart)) return;
    seen.add(ifdStart);

    const entryCount = view.getUint16(ifdStart, littleEndian);
    for (let i = 0; i < entryCount; i++) {
      const entryOffset = ifdStart + 2 + i * 12;
      if (entryOffset + 12 > view.byteLength) break;

      const tagId = view.getUint16(entryOffset, littleEndian);
      const type = view.getUint16(entryOffset + 2, littleEndian);
      const count = view.getUint32(entryOffset + 4, littleEndian);
      const valueFieldOffset = entryOffset + 8;

      if (tagId === 0x8769) {
        scanIfd(view.getUint32(valueFieldOffset, littleEndian), 'exif');
        continue;
      }

      if (tagId === 0x8825) {
        tags.push({
          category: 'GPS Location',
          label: 'GPS Coordinates',
          value: 'Embedded GPS IFD present',
        });
        scanIfd(view.getUint32(valueFieldOffset, littleEndian), 'gps');
        continue;
      }

      if (mode === 'gps' && GPS_TAG_MAP[tagId]) {
        const val = readIfdValue(type, count, valueFieldOffset);
        if (val) tags.push({ category: 'GPS Location', label: GPS_TAG_MAP[tagId], value: val });
        continue;
      }

      if (EXIF_TAG_MAP[tagId]) {
        const val = readIfdValue(type, count, valueFieldOffset);
        if (val) {
          tags.push({
            category: EXIF_TAG_MAP[tagId].cat,
            label: EXIF_TAG_MAP[tagId].label,
            value: val,
            key: EXIF_TAG_MAP[tagId].key,
          });
        }
      }
    }
  };

  scanIfd(firstIfdOffset, 'ifd0');
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unescapeXml(str) {
  return String(str)
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function parseXmpXml(xmlText, tags) {
  if (!xmlText) return;
  const patterns = [
    { label: 'XMP Creator Tool', regex: /<xmp:CreatorTool>([^<]+)<\/xmp:CreatorTool>/i },
    { label: 'XMP Create Date', regex: /<xmp:CreateDate>([^<]+)<\/xmp:CreateDate>/i },
    { label: 'XMP Software / Agent', regex: /<stEvt:softwareAgent>([^<]+)<\/stEvt:softwareAgent>/i },
    { label: 'XMP Creator', regex: /<dc:creator>[\s\S]*?<rdf:li[^>]*>([^<]+)<\/rdf:li>/i },
    { label: 'XMP Description', regex: /<dc:description>[\s\S]*?<rdf:li[^>]*>([^<]+)<\/rdf:li>/i },
  ];

  let foundDetail = false;
  for (const item of patterns) {
    const match = xmlText.match(item.regex);
    if (match && match[1]?.trim()) {
      foundDetail = true;
      tags.push({ category: 'XMP', label: item.label, value: unescapeXml(match[1].trim()) });
    }
  }

  const locMatch = xmlText.match(/<wit:locationName>([^<]+)<\/wit:locationName>/i);
  if (locMatch && locMatch[1]?.trim()) {
    foundDetail = true;
    tags.push({
      category: 'GPS Location',
      label: 'Location',
      value: unescapeXml(locMatch[1].trim()),
    });
  }

  for (const m of xmlText.matchAll(/<wit:custom\s+name="([^"]+)">([^<]*)<\/wit:custom>/gi)) {
    const key = unescapeXml(m[1] || '').trim();
    const val = unescapeXml(m[2] || '').trim();
    if (key && val) {
      foundDetail = true;
      tags.push({ category: 'Custom Tag', label: key, customKey: key, value: val });
    }
  }

  if (!foundDetail) {
    tags.push({
      category: 'XMP',
      label: 'XMP Metadata Packet',
      value: `${xmlText.length} bytes of embedded XML metadata`,
    });
  }
}

function inspectJpeg(bytes) {
  const tags = [];
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return tags;

  const decoder = new TextDecoder('utf-8', { fatal: false });
  let pos = 2;

  while (pos + 4 <= bytes.length) {
    if (bytes[pos] !== 0xff) break;
    while (pos < bytes.length && bytes[pos] === 0xff) pos++;
    if (pos >= bytes.length) break;

    const marker = bytes[pos++];
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (pos + 2 > bytes.length) break;

    const segLen = (bytes[pos] << 8) | bytes[pos + 1];
    if (segLen < 2 || pos + segLen > bytes.length) break;
    const payload = bytes.subarray(pos + 2, pos + segLen);

    if (marker === 0xe1) {
      const head = decoder.decode(payload.subarray(0, Math.min(32, payload.length)));
      if (head.startsWith('Exif\0\0')) {
        parseExifBuffer(payload, tags);
      } else if (head.includes('http://ns.adobe.com/xap/1.0/')) {
        const xmlStart = payload.indexOf(0x3c);
        const xml = xmlStart >= 0 ? decoder.decode(payload.subarray(xmlStart)) : '';
        parseXmpXml(xml, tags);
      } else {
        tags.push({
          category: 'APP1',
          label: 'APP1 Metadata Segment',
          value: `${payload.length} bytes`,
        });
      }
    } else if (marker === 0xe2) {
      const head = decoder.decode(payload.subarray(0, 12));
      tags.push({
        category: head.startsWith('ICC_PROFILE') ? 'Color Profile' : 'APP2',
        label: head.startsWith('ICC_PROFILE') ? 'Embedded ICC Profile' : 'APP2 Segment',
        value: `${payload.length} bytes`,
      });
    } else if (marker === 0xed) {
      tags.push({
        category: 'IPTC / Photoshop',
        label: 'APP13 IPTC Metadata',
        value: `${payload.length} bytes`,
      });
    } else if (marker === 0xfe) {
      const comment = decoder.decode(payload).replace(/\0/g, '').trim();
      tags.push({
        category: 'Comment',
        label: 'JPEG Comment',
        key: 'comment',
        value: comment ? comment.slice(0, 180) : `${payload.length} bytes`,
      });
    } else if (marker >= 0xe3 && marker <= 0xef && marker !== 0xee) {
      tags.push({
        category: 'Application Segment',
        label: `APP${marker - 0xe0} Segment`,
        value: `${payload.length} bytes`,
      });
    }

    pos += segLen;
  }

  return tags;
}

function inspectPng(bytes) {
  const tags = [];
  if (bytes.length < 8 || !PNG_SIG.every((b, idx) => bytes[idx] === b)) return tags;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let pos = 8;

  while (pos + 12 <= bytes.length) {
    const length = view.getUint32(pos, false);
    const type = String.fromCharCode(
      bytes[pos + 4],
      bytes[pos + 5],
      bytes[pos + 6],
      bytes[pos + 7]
    );
    const dataStart = pos + 8;
    const nextPos = pos + 12 + length;
    if (nextPos > bytes.length) break;

    const data = bytes.subarray(dataStart, dataStart + length);

    if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt') {
      const nulIndex = data.indexOf(0);
      const key = nulIndex >= 0 ? decoder.decode(data.subarray(0, nulIndex)).trim() : type;
      let val = '';
      if (type === 'tEXt' && nulIndex >= 0) {
        val = decoder.decode(data.subarray(nulIndex + 1)).trim();
      } else if (type === 'iTXt' && nulIndex >= 0) {
        val = decoder.decode(data.subarray(nulIndex + 1)).replace(/\0+/g, ' ').trim();
      } else {
        val = `Compressed text chunk (${length} bytes)`;
      }
      const cleanKey = key || type;
      const isLocKey = ['Location', 'GPS Latitude', 'GPS Longitude', 'GPS Altitude'].includes(
        cleanKey
      );
      tags.push({
        category: isLocKey ? 'GPS Location' : 'PNG Text / Tag',
        label: cleanKey,
        pngKey: cleanKey,
        value: val ? val.slice(0, 180) : `${length} bytes`,
      });
    } else if (type === 'eXIf') {
      parseExifBuffer(data, tags);
    } else if (type === 'tIME' && data.length === 7) {
      const yr = (data[0] << 8) | data[1];
      const mo = String(data[2]).padStart(2, '0');
      const da = String(data[3]).padStart(2, '0');
      const hr = String(data[4]).padStart(2, '0');
      const mi = String(data[5]).padStart(2, '0');
      tags.push({
        category: 'Date & Time',
        label: 'PNG Last Modified',
        value: `${yr}-${mo}-${da} ${hr}:${mi} UTC`,
      });
    } else if (type === 'iCCP') {
      const nulIndex = data.indexOf(0);
      const profName = nulIndex > 0 ? decoder.decode(data.subarray(0, nulIndex)) : 'ICC Profile';
      tags.push({
        category: 'Color Profile',
        label: profName,
        value: `${length} bytes`,
      });
    } else if (type === 'pHYs' && data.length === 9) {
      const xPpu = view.getUint32(dataStart, false);
      const yPpu = view.getUint32(dataStart + 4, false);
      tags.push({
        category: 'Physical Dimensions',
        label: 'Pixel Density (pHYs)',
        value: `${xPpu} × ${yPpu} px/unit`,
      });
    }

    if (type === 'IEND') break;
    pos = nextPos;
  }

  return tags;
}

function inspectWebp(bytes) {
  const tags = [];
  if (
    bytes.length < 12 ||
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== 'RIFF' ||
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) !== 'WEBP'
  ) {
    return tags;
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let pos = 12;

  while (pos + 8 <= bytes.length) {
    const fourcc = String.fromCharCode(
      bytes[pos],
      bytes[pos + 1],
      bytes[pos + 2],
      bytes[pos + 3]
    );
    const size = view.getUint32(pos + 4, true);
    const paddedSize = size + (size % 2);
    const dataStart = pos + 8;
    if (dataStart + size > bytes.length) break;
    const payload = bytes.subarray(dataStart, dataStart + size);

    if (fourcc === 'EXIF') {
      const prevLen = tags.length;
      parseExifBuffer(payload, tags);
      if (tags.length === prevLen) {
        tags.push({ category: 'EXIF', label: 'WebP EXIF Chunk', value: `${size} bytes` });
      }
    } else if (fourcc === 'XMP ') {
      parseXmpXml(decoder.decode(payload), tags);
    } else if (fourcc === 'ICCP') {
      tags.push({ category: 'Color Profile', label: 'ICC Profile', value: `${size} bytes` });
    }

    pos = dataStart + paddedSize;
  }

  return tags;
}

function dedupeTags(tags) {
  const seen = new Set();
  return tags.filter((t) => {
    const key = `${t.category}|${t.label}|${t.value}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const PDF_STANDARD_KEYS = new Set([
  'Title',
  'Author',
  'Subject',
  'Keywords',
  'Creator',
  'Producer',
  'CreationDate',
  'ModDate',
]);

const STANDARD_IMAGE_PNG_KEYS = new Set([
  'Description',
  'Author',
  'Copyright',
  'Software',
  'Camera Make',
  'Camera Model',
  'Creation Time',
  'Comment',
]);

const LOCATION_PNG_KEYS = new Set([
  'Location',
  'GPS Latitude',
  'GPS Longitude',
  'GPS Altitude',
]);

function normalizeCustomFields(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const key = String(item?.key || '')
      .replace(/\r?\n/g, ' ')
      .trim();
    const value = String(item?.value || '').trim();
    if (!key || !value) continue;
    const lower = key.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push({ key, value });
  }
  return out;
}

function parseCoordNumber(val) {
  const s = String(val ?? '').trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function dmsStringToDecimal(dmsStr, refStr) {
  if (!dmsStr) return '';
  const direct = Number(dmsStr);
  if (Number.isFinite(direct)) {
    const neg = refStr && /^[SW1]/i.test(refStr.trim());
    return String(neg ? -Math.abs(direct) : direct);
  }
  const m = String(dmsStr).match(/(-?\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)/);
  if (!m) return '';
  const d = parseFloat(m[1]);
  const min = parseFloat(m[2]);
  const sec = parseFloat(m[3]);
  let dec = d + min / 60 + sec / 3600;
  if (refStr && /^[SW]/i.test(refStr.trim())) dec = -dec;
  return dec.toFixed(6).replace(/\.?0+$/, '');
}

function decimalToDmsRationals(decimal) {
  const abs = Math.abs(decimal);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const sec = (minFloat - min) * 60;
  const secNum = Math.round(sec * 10000);
  return [
    [deg, 1],
    [min, 1],
    [secNum, 10000],
  ];
}

function buildExifSegment(fields) {
  const encoder = new TextEncoder();
  const asciiEntries = [
    { tag: 0x010e, val: fields.description },
    { tag: 0x010f, val: fields.make },
    { tag: 0x0110, val: fields.model },
    { tag: 0x0131, val: fields.software },
    { tag: 0x0132, val: fields.dateTime },
    { tag: 0x013b, val: fields.author },
    { tag: 0x8298, val: fields.copyright },
  ]
    .map((item) => ({
      tag: item.tag,
      str: (item.val || '').replace(/[^\x20-\x7e]/g, '').trim(),
    }))
    .filter((item) => item.str.length > 0);

  const lat = parseCoordNumber(fields.latitude);
  const lon = parseCoordNumber(fields.longitude);
  const alt = parseCoordNumber(fields.altitude);

  const gpsEntries = [];
  if (lat !== null && lat >= -90 && lat <= 90) {
    gpsEntries.push({
      tag: 0x0001,
      type: 2,
      count: 2,
      raw: encoder.encode(`${lat >= 0 ? 'N' : 'S'}\0`),
      inline: true,
    });
    gpsEntries.push({
      tag: 0x0002,
      type: 5,
      count: 3,
      rationals: decimalToDmsRationals(lat),
      inline: false,
    });
  }
  if (lon !== null && lon >= -180 && lon <= 180) {
    gpsEntries.push({
      tag: 0x0003,
      type: 2,
      count: 2,
      raw: encoder.encode(`${lon >= 0 ? 'E' : 'W'}\0`),
      inline: true,
    });
    gpsEntries.push({
      tag: 0x0004,
      type: 5,
      count: 3,
      rationals: decimalToDmsRationals(lon),
      inline: false,
    });
  }
  if (alt !== null) {
    gpsEntries.push({
      tag: 0x0005,
      type: 1,
      count: 1,
      byteVal: alt < 0 ? 1 : 0,
      inline: true,
    });
    gpsEntries.push({
      tag: 0x0006,
      type: 5,
      count: 1,
      rationals: [[Math.round(Math.abs(alt) * 100), 100]],
      inline: false,
    });
  }
  gpsEntries.sort((a, b) => a.tag - b.tag);

  if (asciiEntries.length === 0 && gpsEntries.length === 0) return null;

  const ifd0Items = asciiEntries.map((item) => {
    const raw = encoder.encode(`${item.str}\0`);
    return { tag: item.tag, type: 2, count: raw.length, raw, inline: raw.length <= 4 };
  });
  if (gpsEntries.length > 0) {
    ifd0Items.push({ tag: 0x8825, type: 4, count: 1, isGpsPtr: true, inline: true });
  }
  ifd0Items.sort((a, b) => a.tag - b.tag);

  let dataCursor = 8 + (2 + ifd0Items.length * 12 + 4);
  for (const entry of ifd0Items) {
    if (!entry.inline) {
      entry.offset = dataCursor;
      dataCursor += entry.raw.length;
    }
  }

  let gpsIfdOffset = 0;
  if (gpsEntries.length > 0) {
    gpsIfdOffset = dataCursor;
    dataCursor += 2 + gpsEntries.length * 12 + 4;
    for (const g of gpsEntries) {
      if (!g.inline) {
        g.offset = dataCursor;
        dataCursor += g.rationals.length * 8;
      }
    }
  }

  const payload = new Uint8Array(6 + dataCursor);
  payload.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], 0); // "Exif\0\0"
  const view = new DataView(payload.buffer);

  // Little-endian TIFF header at payload + 6
  const tiffBase = 6;
  payload.set([0x49, 0x49], tiffBase); // "II"
  view.setUint16(tiffBase + 2, 0x002a, true);
  view.setUint32(tiffBase + 4, 8, true);

  // IFD0 at tiffBase + 8
  const ifdBase = tiffBase + 8;
  view.setUint16(ifdBase, ifd0Items.length, true);

  ifd0Items.forEach((entry, idx) => {
    const ePos = ifdBase + 2 + idx * 12;
    view.setUint16(ePos, entry.tag, true);
    view.setUint16(ePos + 2, entry.type, true);
    view.setUint32(ePos + 4, entry.count, true);
    if (entry.isGpsPtr) {
      view.setUint32(ePos + 8, gpsIfdOffset, true);
    } else if (entry.inline) {
      payload.set(entry.raw, ePos + 8);
    } else {
      view.setUint32(ePos + 8, entry.offset, true);
      payload.set(entry.raw, tiffBase + entry.offset);
    }
  });

  view.setUint32(ifdBase + 2 + ifd0Items.length * 12, 0, true);

  if (gpsEntries.length > 0) {
    const gpsBase = tiffBase + gpsIfdOffset;
    view.setUint16(gpsBase, gpsEntries.length, true);
    gpsEntries.forEach((entry, idx) => {
      const ePos = gpsBase + 2 + idx * 12;
      view.setUint16(ePos, entry.tag, true);
      view.setUint16(ePos + 2, entry.type, true);
      view.setUint32(ePos + 4, entry.count, true);
      if (entry.type === 1) {
        payload[ePos + 8] = entry.byteVal;
      } else if (entry.inline) {
        payload.set(entry.raw, ePos + 8);
      } else {
        view.setUint32(ePos + 8, entry.offset, true);
        entry.rationals.forEach(([num, den], rIdx) => {
          view.setUint32(tiffBase + entry.offset + rIdx * 8, num >>> 0, true);
          view.setUint32(tiffBase + entry.offset + rIdx * 8 + 4, den >>> 0, true);
        });
      }
    });
    view.setUint32(gpsBase + 2 + gpsEntries.length * 12, 0, true);
  }

  const segment = new Uint8Array(4 + payload.length);
  segment[0] = 0xff;
  segment[1] = 0xe1;
  new DataView(segment.buffer).setUint16(2, payload.length + 2, false);
  segment.set(payload, 4);
  return segment;
}

function buildXmpSegment(fields) {
  const locationName = (fields.locationName || '').trim();
  const customFields = normalizeCustomFields(fields.customFields);
  if (!locationName && customFields.length === 0) return null;

  const lines = [];
  if (locationName) {
    lines.push(`<wit:locationName>${escapeXml(locationName)}</wit:locationName>`);
  }
  for (const cf of customFields) {
    lines.push(`<wit:custom name="${escapeXml(cf.key)}">${escapeXml(cf.value)}</wit:custom>`);
  }

  const xml =
    `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>\n` +
    `<x:xmpmeta xmlns:x="adobe:ns:meta/">\n` +
    `  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">\n` +
    `    <rdf:Description rdf:about="" xmlns:wit="https://wittools.app/ns/1.0/">\n` +
    `      ${lines.join('\n      ')}\n` +
    `    </rdf:Description>\n` +
    `  </rdf:RDF>\n` +
    `</x:xmpmeta>\n` +
    `<?xpacket end="w"?>`;

  const encoder = new TextEncoder();
  const header = encoder.encode('http://ns.adobe.com/xap/1.0/\0');
  const body = encoder.encode(xml);
  const payload = new Uint8Array(header.length + body.length);
  payload.set(header, 0);
  payload.set(body, header.length);

  if (payload.length + 2 > 65535) return null;
  const segment = new Uint8Array(4 + payload.length);
  segment[0] = 0xff;
  segment[1] = 0xe1;
  new DataView(segment.buffer).setUint16(2, payload.length + 2, false);
  segment.set(payload, 4);
  return segment;
}

function buildJpegCommentSegment(commentText) {
  const clean = (commentText || '').trim();
  if (!clean) return null;
  const body = new TextEncoder().encode(clean);
  const seg = new Uint8Array(4 + body.length);
  seg[0] = 0xff;
  seg[1] = 0xfe;
  new DataView(seg.buffer).setUint16(2, body.length + 2, false);
  seg.set(body, 4);
  return seg;
}

function stripOrEditJpegLossless(bytes, ...extraSegments) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;

  const chunks = [bytes.subarray(0, 2)];
  let insertedCustom = false;
  let pos = 2;

  const pushEditedHeaders = () => {
    if (insertedCustom) return;
    insertedCustom = true;
    for (const seg of extraSegments) {
      if (seg) chunks.push(seg);
    }
  };

  while (pos + 2 <= bytes.length) {
    if (bytes[pos] !== 0xff) {
      pushEditedHeaders();
      chunks.push(bytes.subarray(pos));
      break;
    }
    const markerStart = pos;
    while (pos < bytes.length && bytes[pos] === 0xff) pos++;
    if (pos >= bytes.length) break;

    const marker = bytes[pos++];
    if (marker === 0xda || marker === 0xd9) {
      pushEditedHeaders();
      chunks.push(bytes.subarray(markerStart));
      break;
    }
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) {
      chunks.push(bytes.subarray(markerStart, pos));
      continue;
    }
    if (pos + 2 > bytes.length) {
      pushEditedHeaders();
      chunks.push(bytes.subarray(markerStart));
      break;
    }

    const segLen = (bytes[pos] << 8) | bytes[pos + 1];
    const segEnd = pos + segLen;
    if (segLen < 2 || segEnd > bytes.length) {
      pushEditedHeaders();
      chunks.push(bytes.subarray(markerStart));
      break;
    }

    const shouldStrip =
      (marker >= 0xe1 && marker <= 0xef && marker !== 0xee) || marker === 0xfe;

    if (!shouldStrip) {
      chunks.push(bytes.subarray(markerStart, segEnd));
      if (marker === 0xe0) {
        pushEditedHeaders();
      }
    }

    pos = segEnd;
  }

  return new Blob(chunks, { type: 'image/jpeg' });
}

function buildPngTextChunk(keyword, value) {
  const cleanKey = (keyword || '').replace(/[^\x20-\x7e]/g, '').trim().slice(0, 79);
  const cleanVal = (value || '').trim();
  if (!cleanKey || !cleanVal) return null;

  const encoder = new TextEncoder();
  const keyBytes = encoder.encode(cleanKey);
  const valBytes = encoder.encode(cleanVal);
  const dataLen = keyBytes.length + 1 + valBytes.length;

  const chunk = new Uint8Array(12 + dataLen);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, dataLen, false);
  chunk.set([0x74, 0x45, 0x58, 0x74], 4); // "tEXt"
  chunk.set(keyBytes, 8);
  chunk[8 + keyBytes.length] = 0x00;
  chunk.set(valBytes, 9 + keyBytes.length);

  const crc = crc32(chunk.subarray(4, 8 + dataLen));
  view.setUint32(8 + dataLen, crc, false);
  return chunk;
}

function stripOrEditPngLossless(bytes, customTextChunks = []) {
  if (bytes.length < 8 || !PNG_SIG.every((b, idx) => bytes[idx] === b)) return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks = [bytes.subarray(0, 8)];
  let pos = 8;
  let insertedCustom = false;

  while (pos + 12 <= bytes.length) {
    const length = view.getUint32(pos, false);
    const type = String.fromCharCode(
      bytes[pos + 4],
      bytes[pos + 5],
      bytes[pos + 6],
      bytes[pos + 7]
    );
    const nextPos = pos + 12 + length;
    if (nextPos > bytes.length) break;

    if (!PNG_STRIP_CHUNKS.has(type)) {
      chunks.push(bytes.subarray(pos, nextPos));
      if (type === 'IHDR' && !insertedCustom && customTextChunks.length > 0) {
        insertedCustom = true;
        customTextChunks.forEach((c) => chunks.push(c));
      }
    }

    pos = nextPos;
    if (type === 'IEND') break;
  }

  return new Blob(chunks, { type: 'image/png' });
}

function stripWebpLossless(bytes) {
  if (
    bytes.length < 12 ||
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== 'RIFF' ||
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) !== 'WEBP'
  ) {
    return null;
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const keptChunks = [];
  let pos = 12;
  let totalPayloadLen = 4;

  while (pos + 8 <= bytes.length) {
    const fourcc = String.fromCharCode(
      bytes[pos],
      bytes[pos + 1],
      bytes[pos + 2],
      bytes[pos + 3]
    );
    const size = view.getUint32(pos + 4, true);
    const paddedSize = size + (size % 2);
    const chunkEnd = pos + 8 + paddedSize;
    if (pos + 8 + size > bytes.length) break;

    if (fourcc !== 'EXIF' && fourcc !== 'XMP ' && fourcc !== 'ICCP') {
      const sliceCopy = bytes.slice(pos, Math.min(chunkEnd, bytes.length));
      if (fourcc === 'VP8X' && sliceCopy.length >= 12) {
        sliceCopy[8] = sliceCopy[8] & ~(0x20 | 0x08 | 0x04);
      }
      keptChunks.push(sliceCopy);
      totalPayloadLen += sliceCopy.length;
    }

    pos = pos + 8 + paddedSize;
  }

  const header = new Uint8Array(12);
  header.set([0x52, 0x49, 0x46, 0x46], 0);
  new DataView(header.buffer).setUint32(4, totalPayloadLen, true);
  header.set([0x57, 0x45, 0x42, 0x50], 8);

  return new Blob([header, ...keptChunks], { type: 'image/webp' });
}

async function exportImageViaCanvas(file, outMimeOverride = null) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Could not decode image file.'));
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    const outMime =
      outMimeOverride ||
      (file.type === 'image/jpeg' || file.type === 'image/webp' ? file.type : 'image/png');
    if (outMime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);

    const blob = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), outMime, 0.96)
    );
    if (!blob) throw new Error('Canvas failed to export clean image.');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function isSupportedMetadataFile(file) {
  if (!file) return { valid: false, isPdf: false, isImg: false };
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  const isImg =
    Boolean(file.type?.startsWith('image/')) ||
    /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name || '');
  return { valid: isPdf || isImg, isPdf, isImg };
}

export function getFileFormat(file) {
  const name = (file?.name || '').toLowerCase();
  if (file?.type === 'application/pdf' || name.endsWith('.pdf')) return 'PDF';
  if (file?.type === 'image/jpeg' || /\.jpe?g$/i.test(name)) return 'JPEG';
  if (file?.type === 'image/png' || name.endsWith('.png')) return 'PNG';
  if (file?.type === 'image/webp' || name.endsWith('.webp')) return 'WEBP';
  const extMatch = name.match(/\.([a-z0-9]+)$/i);
  return extMatch ? extMatch[1].toUpperCase() : 'IMAGE';
}

export function getCleanExtension(file, outBlob) {
  const fmt = getFileFormat(file);
  if (fmt === 'PDF') return 'pdf';
  if (outBlob?.type === 'image/jpeg' || (!outBlob && fmt === 'JPEG')) return 'jpg';
  if (outBlob?.type === 'image/webp' || (!outBlob && fmt === 'WEBP')) return 'webp';
  return 'png';
}

export function extractEditableFields(inspection) {
  if (!inspection) return {};
  const byLabel = (lbl) =>
    inspection.tags.find((t) => t.label === lbl)?.value || '';

  if (inspection.kind === 'pdf') {
    const customFields = inspection.tags
      .filter((t) => t.category === 'Custom Tag')
      .map((t) => ({ key: t.customKey || t.label, value: t.value }));
    return {
      title: byLabel('Title'),
      author: byLabel('Author'),
      subject: byLabel('Subject'),
      keywords: byLabel('Keywords'),
      creator: byLabel('Creator'),
      producer: byLabel('Producer'),
      latitude: byLabel('GPS Latitude'),
      longitude: byLabel('GPS Longitude'),
      altitude: byLabel('GPS Altitude'),
      locationName: byLabel('Location'),
      customFields,
    };
  }

  const byKey = (k, fallbackLabel) =>
    inspection.tags.find((t) => t.key === k || (fallbackLabel && t.label === fallbackLabel))
      ?.value || '';

  const rawLat = byLabel('GPS Latitude');
  const rawLatRef = byLabel('Latitude Ref');
  const rawLon = byLabel('GPS Longitude');
  const rawLonRef = byLabel('Longitude Ref');
  const rawAlt = byLabel('GPS Altitude');
  const rawAltRef = byLabel('Altitude Ref');

  let altitude = rawAlt ? String(rawAlt).replace(/\s*m$/i, '').trim() : '';
  if (altitude && rawAltRef === '1' && !altitude.startsWith('-')) {
    altitude = `-${altitude}`;
  }

  const seenCustom = new Set();
  const customFields = [];
  for (const t of inspection.tags) {
    if (t.category === 'Custom Tag') {
      const k = (t.customKey || t.label || '').trim();
      if (k && !seenCustom.has(k.toLowerCase())) {
        seenCustom.add(k.toLowerCase());
        customFields.push({ key: k, value: t.value });
      }
    } else if (t.category === 'PNG Text / Tag') {
      const k = (t.pngKey || t.label || '').trim();
      if (
        k &&
        k !== 'XML:com.adobe.xmp' &&
        !STANDARD_IMAGE_PNG_KEYS.has(k) &&
        !LOCATION_PNG_KEYS.has(k) &&
        !seenCustom.has(k.toLowerCase())
      ) {
        seenCustom.add(k.toLowerCase());
        customFields.push({ key: k, value: t.value });
      }
    }
  }

  return {
    description: byKey('description', 'Description'),
    author: byKey('author', 'Author'),
    copyright: byKey('copyright', 'Copyright'),
    software: byKey('software', 'Software'),
    make: byKey('make', 'Camera Make'),
    model: byKey('model', 'Camera Model'),
    dateTime: byKey('dateTime') || byKey('dateTaken') || byLabel('Creation Time'),
    comment: byKey('comment', 'Comment'),
    latitude: dmsStringToDecimal(rawLat, rawLatRef),
    longitude: dmsStringToDecimal(rawLon, rawLonRef),
    altitude,
    locationName: byLabel('Location'),
    customFields,
  };
}

export async function inspectFileMetadata(file) {
  const format = getFileFormat(file);
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (format === 'PDF') {
    const pdfDoc = await PDFDocument.load(bytes, {
      updateMetadata: false,
      ignoreEncryption: true,
    });
    const tags = [];
    const addPdfTag = (label, val) => {
      if (val && String(val).trim()) {
        tags.push({ category: 'PDF Info', label, value: String(val).trim() });
      }
    };

    addPdfTag('Title', pdfDoc.getTitle());
    addPdfTag('Author', pdfDoc.getAuthor());
    addPdfTag('Subject', pdfDoc.getSubject());
    const keywords = pdfDoc.getKeywords();
    if (keywords) addPdfTag('Keywords', keywords);
    addPdfTag('Creator', pdfDoc.getCreator());
    addPdfTag('Producer', pdfDoc.getProducer());
    const created = pdfDoc.getCreationDate();
    if (created) addPdfTag('Creation Date', created.toISOString());
    const modified = pdfDoc.getModificationDate();
    if (modified) addPdfTag('Modification Date', modified.toISOString());
    if (pdfDoc.catalog.has(PDFName.of('Metadata'))) {
      tags.push({ category: 'XMP', label: 'Embedded XMP Stream', value: 'Present in catalog' });
    }

    const infoDict = pdfDoc.getInfoDict();
    for (const [k, v] of infoDict.entries()) {
      const keyName = k instanceof PDFName ? k.decodeText() : String(k).replace(/^\//, '');
      if (!keyName || PDF_STANDARD_KEYS.has(keyName)) continue;
      const valStr =
        v && typeof v.decodeText === 'function'
          ? v.decodeText()
          : v && typeof v.asString === 'function'
            ? v.asString()
            : '';
      if (!valStr || !String(valStr).trim()) continue;
      const cleanVal = String(valStr).trim();
      if (keyName === 'Location') {
        tags.push({ category: 'GPS Location', label: 'Location', value: cleanVal });
      } else if (keyName === 'GPSLatitude') {
        tags.push({ category: 'GPS Location', label: 'GPS Latitude', value: cleanVal });
      } else if (keyName === 'GPSLongitude') {
        tags.push({ category: 'GPS Location', label: 'GPS Longitude', value: cleanVal });
      } else if (keyName === 'GPSAltitude') {
        tags.push({ category: 'GPS Location', label: 'GPS Altitude', value: cleanVal });
      } else {
        tags.push({ category: 'Custom Tag', label: keyName, customKey: keyName, value: cleanVal });
      }
    }

    return {
      kind: 'pdf',
      format: 'PDF',
      fileSize: file.size,
      pageCount: pdfDoc.getPageCount(),
      isEncrypted: pdfDoc.isEncrypted,
      tags: dedupeTags(tags),
    };
  }

  let tags = [];
  if (format === 'JPEG') tags = inspectJpeg(bytes);
  else if (format === 'PNG') tags = inspectPng(bytes);
  else if (format === 'WEBP') tags = inspectWebp(bytes);

  const dims = await new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ w: 0, h: 0 });
    };
    img.src = url;
  });

  return {
    kind: 'image',
    format,
    fileSize: file.size,
    width: dims.w,
    height: dims.h,
    tags: dedupeTags(tags),
  };
}

function buildPngMetadataChunks(fields) {
  const pngPairs = [
    ['Description', fields.description],
    ['Author', fields.author],
    ['Copyright', fields.copyright],
    ['Software', fields.software],
    ['Camera Make', fields.make],
    ['Camera Model', fields.model],
    ['Creation Time', fields.dateTime],
    ['Comment', fields.comment],
    ['Location', fields.locationName],
    ['GPS Latitude', fields.latitude],
    ['GPS Longitude', fields.longitude],
    ['GPS Altitude', fields.altitude],
  ];

  const customFields = normalizeCustomFields(fields.customFields);
  for (const cf of customFields) {
    if (!STANDARD_IMAGE_PNG_KEYS.has(cf.key) && !LOCATION_PNG_KEYS.has(cf.key)) {
      pngPairs.push([cf.key, cf.value]);
    }
  }

  return pngPairs.map(([k, v]) => buildPngTextChunk(k, v)).filter(Boolean);
}

export async function applyMetadataEdits(file, fields) {
  const format = getFileFormat(file);
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (format === 'PDF') {
    const pdfDoc = await PDFDocument.load(bytes, { updateMetadata: false });
    const title = (fields.title || '').trim();
    const author = (fields.author || '').trim();
    const subject = (fields.subject || '').trim();
    const keywords = (fields.keywords || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const creator = (fields.creator || '').trim();
    const producer = (fields.producer || '').trim();
    const locationName = (fields.locationName || '').trim();
    const lat = String(fields.latitude ?? '').trim();
    const lon = String(fields.longitude ?? '').trim();
    const alt = String(fields.altitude ?? '').trim();
    const customFields = normalizeCustomFields(fields.customFields).filter(
      (cf) =>
        !PDF_STANDARD_KEYS.has(cf.key) &&
        !['Location', 'GPSLatitude', 'GPSLongitude', 'GPSAltitude'].includes(cf.key)
    );

    const infoDict = pdfDoc.getInfoDict();
    for (const [k] of infoDict.entries()) {
      const keyName = k instanceof PDFName ? k.decodeText() : String(k).replace(/^\//, '');
      if (!PDF_STANDARD_KEYS.has(keyName)) {
        infoDict.delete(k);
      }
    }

    const hasLocation = Boolean(locationName || lat || lon || alt);
    if (
      !title &&
      !author &&
      !subject &&
      keywords.length === 0 &&
      !creator &&
      !producer &&
      !hasLocation &&
      customFields.length === 0
    ) {
      if (pdfDoc.context.trailerInfo) delete pdfDoc.context.trailerInfo.Info;
    } else {
      pdfDoc.setTitle(title);
      pdfDoc.setAuthor(author);
      pdfDoc.setSubject(subject);
      pdfDoc.setKeywords(keywords);
      pdfDoc.setCreator(creator);
      pdfDoc.setProducer(producer);

      if (locationName) infoDict.set(PDFName.of('Location'), PDFString.of(locationName));
      if (lat) infoDict.set(PDFName.of('GPSLatitude'), PDFString.of(lat));
      if (lon) infoDict.set(PDFName.of('GPSLongitude'), PDFString.of(lon));
      if (alt) infoDict.set(PDFName.of('GPSAltitude'), PDFString.of(alt));
      for (const cf of customFields) {
        const cleanPdfKey = cf.key.replace(/^\/+/, '').trim();
        if (cleanPdfKey) {
          infoDict.set(PDFName.of(cleanPdfKey), PDFString.of(cf.value));
        }
      }
    }
    pdfDoc.catalog.delete(PDFName.of('Metadata'));

    const savedBytes = await pdfDoc.save({ updateFieldAppearances: false });
    const blob = new Blob([savedBytes], { type: 'application/pdf' });
    const verified = await inspectFileMetadata(
      new File([blob], file.name, { type: 'application/pdf' })
    );
    return {
      blob,
      methodLabel: 'Saved updated PDF properties, location & custom tags',
      verified,
    };
  }

  if (format === 'JPEG') {
    const exifSeg = buildExifSegment(fields);
    const xmpSeg = buildXmpSegment(fields);
    const comSeg = buildJpegCommentSegment(fields.comment);
    const blob = stripOrEditJpegLossless(bytes, exifSeg, xmpSeg, comSeg);
    if (!blob) throw new Error('Could not write JPEG metadata.');
    const verified = await inspectFileMetadata(
      new File([blob], file.name, { type: 'image/jpeg' })
    );
    const hasGps = parseCoordNumber(fields.latitude) !== null || parseCoordNumber(fields.longitude) !== null;
    return {
      blob,
      methodLabel: hasGps
        ? 'Updated JPEG EXIF, GPS location & custom metadata losslessly'
        : 'Updated JPEG EXIF & custom metadata losslessly',
      verified,
    };
  }

  if (format === 'PNG') {
    const chunks = buildPngMetadataChunks(fields);
    const blob = stripOrEditPngLossless(bytes, chunks);
    if (!blob) throw new Error('Could not write PNG metadata.');
    const verified = await inspectFileMetadata(
      new File([blob], file.name, { type: 'image/png' })
    );
    return {
      blob,
      methodLabel: 'Updated PNG metadata, location & custom tags losslessly',
      verified,
    };
  }

  // For WebP or other formats, re-encode cleanly to PNG with edited tEXt chunks
  const cleanPng = await exportImageViaCanvas(file, 'image/png');
  const pngBytes = new Uint8Array(await cleanPng.arrayBuffer());
  const chunks = buildPngMetadataChunks(fields);
  const blob = stripOrEditPngLossless(pngBytes, chunks) || cleanPng;
  const verified = await inspectFileMetadata(
    new File([blob], file.name.replace(/\.[^/.]+$/, '.png'), { type: 'image/png' })
  );
  return {
    blob,
    methodLabel: 'Saved image with updated metadata, location & custom tags (PNG)',
    verified,
  };
}

export async function stripFileMetadata(file) {
  const format = getFileFormat(file);
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (format === 'PDF') {
    const pdfDoc = await PDFDocument.load(bytes, { updateMetadata: false });
    pdfDoc.setTitle('');
    pdfDoc.setAuthor('');
    pdfDoc.setSubject('');
    pdfDoc.setKeywords([]);
    pdfDoc.setCreator('');
    pdfDoc.setProducer('');
    if (pdfDoc.context.trailerInfo) {
      delete pdfDoc.context.trailerInfo.Info;
    }
    pdfDoc.catalog.delete(PDFName.of('Metadata'));

    const cleanBytes = await pdfDoc.save({ updateFieldAppearances: false });
    const blob = new Blob([cleanBytes], { type: 'application/pdf' });
    const cleanFile = new File([blob], file.name, { type: 'application/pdf' });
    const verified = await inspectFileMetadata(cleanFile);

    return {
      blob,
      methodLabel: 'Removed PDF Info Dictionary & XMP Stream',
      verified,
    };
  }

  let blob = null;
  let methodLabel = 'Re-encoded cleanly via browser canvas (0 metadata)';

  if (format === 'JPEG') {
    blob = stripOrEditJpegLossless(bytes, null, null);
    if (blob) methodLabel = 'Lossless JPEG marker removal (0 pixel recompression)';
  } else if (format === 'PNG') {
    blob = stripOrEditPngLossless(bytes, []);
    if (blob) methodLabel = 'Lossless PNG chunk removal (0 pixel recompression)';
  } else if (format === 'WEBP') {
    blob = stripWebpLossless(bytes);
    if (blob) methodLabel = 'Lossless WebP metadata chunk removal';
  }

  if (!blob) {
    blob = await exportImageViaCanvas(file);
  }
  const cleanFile = new File([blob], file.name, { type: blob.type || file.type });
  const verified = await inspectFileMetadata(cleanFile);

  return {
    blob,
    methodLabel,
    verified,
  };
}
