import React, { useState, useRef, useEffect, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import './ImgConverter.css';

const FORMAT_OPTIONS = [
  { mime: 'image/jpeg', ext: 'jpg', label: 'JPG', hint: 'Photography' },
  { mime: 'image/png', ext: 'png', label: 'PNG', hint: 'Transparency' },
  { mime: 'image/webp', ext: 'webp', label: 'WebP', hint: 'Modern Web' },
  { mime: 'image/gif', ext: 'gif', label: 'GIF', hint: 'Graphics' },
  { mime: 'image/bmp', ext: 'bmp', label: 'BMP', hint: 'Bitmap' },
  { mime: 'image/svg+xml', ext: 'svg', label: 'SVG', hint: 'Vector Wrap' },
  { mime: 'application/pdf', ext: 'pdf', label: 'PDF', hint: 'Document' },
];

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function getDefaultBase(name) {
  const base = (name || 'image').replace(/\.[^/.]+$/, '').trim();
  return `${base || 'image'}-converted`;
}

function getSourceFormatLabel(file) {
  if (!file) return 'IMAGE';
  if (file.type && file.type.includes('/')) {
    return file.type.split('/')[1].replace('+xml', '').toUpperCase();
  }
  const match = (file.name || '').match(/\.([a-z0-9]+)$/i);
  return match ? match[1].toUpperCase() : 'IMAGE';
}

export default function ImgConverter() {
  const [originalFile, setOriginalFile] = useState(null);
  const [originalImage, setOriginalImage] = useState(null);
  const [originalDim, setOriginalDim] = useState({ w: 0, h: 0 });
  const [convertedUrl, setConvertedUrl] = useState(null);
  const [convertedBlob, setConvertedBlob] = useState(null);
  const [targetFormat, setTargetFormat] = useState('image/jpeg');
  const [quality, setQuality] = useState(92);
  const [customName, setCustomName] = useState('image-converted');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const origUrlRef = useRef(null);
  const convertedUrlRef = useRef(null);

  const revokeOrig = useCallback(() => {
    if (origUrlRef.current) {
      URL.revokeObjectURL(origUrlRef.current);
      origUrlRef.current = null;
    }
  }, []);

  const revokeConverted = useCallback(() => {
    if (convertedUrlRef.current) {
      URL.revokeObjectURL(convertedUrlRef.current);
      convertedUrlRef.current = null;
    }
  }, []);

  const clearConverted = useCallback(() => {
    revokeConverted();
    setConvertedUrl(null);
    setConvertedBlob(null);
  }, [revokeConverted]);

  useEffect(() => {
    return () => {
      revokeOrig();
      revokeConverted();
    };
  }, [revokeOrig, revokeConverted]);

  const handleUpload = (file) => {
    if (!file) return;
    revokeOrig();
    clearConverted();

    const url = URL.createObjectURL(file);
    origUrlRef.current = url;

    setOriginalFile(file);
    setOriginalImage(url);
    setCustomName(getDefaultBase(file.name));
    setError(null);

    const img = new Image();
    img.onload = () => {
      setOriginalDim({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.src = url;
  };

  const handleFormatChange = (mime) => {
    setTargetFormat(mime);
    setError(null);
    if (convertedUrl) {
      clearConverted();
    }
  };

  const processConversion = async () => {
    if (!originalFile || !originalImage) return;
    setLoading(true);
    setError(null);

    try {
      const img = new Image();
      img.src = originalImage;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Could not decode image for conversion.'));
      });

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;

      // JPG & BMP do not support alpha transparency; fill background with white
      if (targetFormat === 'image/jpeg' || targetFormat === 'image/bmp') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.drawImage(img, 0, 0);

      let outBlob = null;
      if (targetFormat === 'application/pdf') {
        const pdf = new jsPDF({
          orientation: canvas.width > canvas.height ? 'l' : 'p',
          unit: 'px',
          format: [canvas.width, canvas.height],
        });
        pdf.addImage(
          canvas.toDataURL('image/jpeg', 0.96),
          'JPEG',
          0,
          0,
          canvas.width,
          canvas.height
        );
        outBlob = pdf.output('blob');
      } else if (targetFormat === 'image/svg+xml') {
        const svgData = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}"><image href="${canvas.toDataURL('image/png')}" width="100%" height="100%" /></svg>`;
        outBlob = new Blob([svgData], { type: 'image/svg+xml' });
      } else {
        const qualityVal =
          targetFormat === 'image/jpeg' || targetFormat === 'image/webp'
            ? quality / 100
            : 1.0;
        outBlob = await new Promise((resolve) =>
          canvas.toBlob((blob) => resolve(blob), targetFormat, qualityVal)
        );
      }

      if (!outBlob) {
        throw new Error('Browser could not encode the selected format.');
      }

      revokeConverted();
      const outUrl = URL.createObjectURL(outBlob);
      convertedUrlRef.current = outUrl;
      setConvertedBlob(outBlob);
      setConvertedUrl(outUrl);
    } catch (err) {
      setError(err?.message || 'Conversion failed. Please try another format.');
    } finally {
      setLoading(false);
    }
  };

  const activeFormat =
    FORMAT_OPTIONS.find((item) => item.mime === targetFormat) || FORMAT_OPTIONS[0];
  const supportsQuality = targetFormat === 'image/jpeg' || targetFormat === 'image/webp';

  const handleDownload = () => {
    if (!convertedUrl) return;
    const safeName = (customName || 'image-converted').trim() || 'image-converted';
    const link = document.createElement('a');
    link.href = convertedUrl;
    link.download = `${safeName}.${activeFormat.ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleResetAll = () => {
    revokeOrig();
    clearConverted();
    setOriginalFile(null);
    setOriginalImage(null);
    setOriginalDim({ w: 0, h: 0 });
    setError(null);
  };

  const previewSrc =
    convertedUrl && targetFormat !== 'application/pdf' ? convertedUrl : originalImage;

  return (
    <div className="tool-container icv-page">
      <div className="tool-header-card">
        <h2>Image Format Converter</h2>
        <p>Switch between JPG, PNG, WebP, SVG, and PDF instantly</p>
      </div>

      {!originalImage ? (
        <div className="icv-upload-wrap">
          <Upload
            id="converter-input"
            accept="image/*"
            onUpload={handleUpload}
            title="Click to Upload Image"
            subtitle="Convert between JPG, PNG, WebP, GIF, BMP, SVG & PDF"
            limitText="Fast client-side conversion in your browser"
          />
        </div>
      ) : (
        <section className="icv-workspace">
          <div className="icv-topbar">
            <div className="icv-file-meta">
              <span className="icv-badge">
                {getSourceFormatLabel(originalFile)}
                {originalDim.w > 0 ? ` · ${originalDim.w} × ${originalDim.h} px` : ''}
                {originalFile?.size ? ` · ${formatBytes(originalFile.size)}` : ''}
              </span>

              <label className="icv-rename-field" title="Output file name">
                <input
                  type="text"
                  className="icv-filename-input"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="File name"
                  aria-label="Output file name"
                />
                <span className="icv-ext-chip">.{activeFormat.ext}</span>
              </label>
            </div>

            <div className="icv-top-actions">
              <Button variant="secondary" size="md" onClick={handleResetAll}>
                New Image
              </Button>
              {convertedUrl && (
                <Button variant="primary" size="md" onClick={handleDownload}>
                  Download {activeFormat.label}
                </Button>
              )}
            </div>
          </div>

          {error && (
            <div className="icv-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError(null)}>
                Dismiss
              </Button>
            </div>
          )}

          <div className="icv-studio-grid">
            <div className="icv-preview-col">
              <div className="icv-preview-head">
                <span className="icv-preview-label">
                  {convertedUrl
                    ? `Converted · ${activeFormat.label} (${formatBytes(convertedBlob?.size)})`
                    : 'Source Preview'}
                </span>
                {convertedUrl && (
                  <span className="icv-ready-pill">READY .{activeFormat.ext.toUpperCase()}</span>
                )}
              </div>

              <div className="icv-image-stage">
                <img src={previewSrc} alt="Image conversion preview" />
              </div>
            </div>

            <div className="icv-controls-col">
              <div className="icv-control-group">
                <span className="icv-label">Target Format</span>
                <div className="icv-format-grid">
                  {FORMAT_OPTIONS.map((fmt) => {
                    const active = targetFormat === fmt.mime;
                    return (
                      <Button
                        key={fmt.mime}
                        variant={active ? 'primary' : 'outline'}
                        size="sm"
                        className="icv-format-btn"
                        onClick={() => handleFormatChange(fmt.mime)}
                      >
                        <span className="icv-fmt-code">{fmt.label}</span>
                        <span className="icv-fmt-hint">{fmt.hint}</span>
                      </Button>
                    );
                  })}
                </div>
              </div>

              {supportsQuality && (
                <div className="icv-control-group">
                  <div className="icv-range-head">
                    <span className="icv-label">Output Quality</span>
                    <span className="icv-range-val">{quality}%</span>
                  </div>
                  <input
                    type="range"
                    min="40"
                    max="100"
                    value={quality}
                    onChange={(e) => {
                      setQuality(Number(e.target.value));
                      if (convertedUrl) clearConverted();
                    }}
                    className="icv-range-input"
                  />
                </div>
              )}

              <p className="icv-note">
                {targetFormat === 'image/jpeg' || targetFormat === 'image/bmp'
                  ? 'Transparent backgrounds are automatically filled with white.'
                  : targetFormat === 'application/pdf'
                  ? 'Exports a single-page PDF matched to your image dimensions.'
                  : 'Preserves original transparency and native dimensions.'}
              </p>

              <div className="icv-actions-stack">
                {!convertedUrl ? (
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    disabled={loading}
                    onClick={processConversion}
                  >
                    {loading ? 'Converting...' : `Convert to ${activeFormat.label}`}
                  </Button>
                ) : (
                  <>
                    <Button variant="primary" size="lg" fullWidth onClick={handleDownload}>
                      Download .{activeFormat.ext.toUpperCase()}
                    </Button>
                    <Button variant="outline" size="md" fullWidth onClick={clearConverted}>
                      Choose Another Format
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
