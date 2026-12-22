import React, { useState, useRef, useEffect, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import './ImgToPdf.css';

const PAGE_SIZES = [
  { id: 'fit', label: 'Fit Image' },
  { id: 'a4', label: 'A4' },
  { id: 'letter', label: 'Letter' },
];

const ORIENTATIONS = [
  { id: 'auto', label: 'Auto' },
  { id: 'p', label: 'Portrait' },
  { id: 'l', label: 'Landscape' },
];

const MARGINS_MM = [
  { id: 0, label: 'None' },
  { id: 10, label: 'Small' },
  { id: 18, label: 'Standard' },
];

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode one of the selected images.'));
    img.src = src;
  });
}

function renderImageForPdf(img) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  // White backdrop ensures transparent PNG/WebP images print cleanly in PDF
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.94),
    width: w,
    height: h,
  };
}

export default function ImgToPdf() {
  const [images, setImages] = useState([]);
  const [pageSize, setPageSize] = useState('a4');
  const [orientation, setOrientation] = useState('auto');
  const [marginMm, setMarginMm] = useState(10);
  const [outputName, setOutputName] = useState('combined-images');

  const [loading, setLoading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const addMoreInputRef = useRef(null);
  const previewUrlsRef = useRef([]);
  const resultUrlRef = useRef(null);

  const revokeResult = useCallback(() => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    previewUrlsRef.current = images.map((item) => item.preview);
  }, [images]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      revokeResult();
    };
  }, [revokeResult]);

  const clearResult = useCallback(() => {
    revokeResult();
    setResult(null);
  }, [revokeResult]);

  const handleImageUpload = (filesInput) => {
    const fileList = Array.isArray(filesInput) ? filesInput : filesInput ? [filesInput] : [];
    const validImages = fileList.filter(
      (f) => f.type?.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name || '')
    );

    if (validImages.length === 0) {
      setError('Please select valid image files (JPG, PNG, WebP).');
      return;
    }

    validImages.sort((a, b) => a.name.localeCompare(b.name));

    const mapped = validImages.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      preview: URL.createObjectURL(file),
    }));

    setImages((prev) => {
      const next = [...prev, ...mapped];
      if (prev.length === 0 && validImages.length === 1) {
        const base = validImages[0].name.replace(/\.[^/.]+$/, '').trim();
        if (base) setOutputName(base);
      }
      return next;
    });
    setError('');
    clearResult();
  };

  const handleAddMoreChange = (e) => {
    const chosen = Array.from(e.target.files || []);
    if (chosen.length > 0) {
      handleImageUpload(chosen);
    }
    e.target.value = '';
  };

  const removeImage = (index) => {
    setImages((prev) => {
      const target = prev[index];
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return prev.filter((_, i) => i !== index);
    });
    clearResult();
  };

  const moveImage = (index, delta) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
    clearResult();
  };

  const handleClearAll = () => {
    images.forEach((item) => URL.revokeObjectURL(item.preview));
    setImages([]);
    setOutputName('combined-images');
    setError('');
    clearResult();
  };

  const triggerDownload = (url, name) => {
    const safeName = (name || 'combined-images').trim() || 'combined-images';
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const convertToPdf = async () => {
    if (images.length === 0) return;
    setLoading(true);
    setError('');
    setProgressText('Preparing images...');
    clearResult();

    try {
      let pdf = null;

      for (let i = 0; i < images.length; i++) {
        setProgressText(`Adding page ${i + 1} of ${images.length}...`);
        const imgEl = await loadImageElement(images[i].preview);
        const { dataUrl, width: pxW, height: pxH } = renderImageForPdf(imgEl);

        const imgOrientation = pxW > pxH ? 'l' : 'p';
        const pageOrient = orientation === 'auto' ? imgOrientation : orientation;

        if (pageSize === 'fit') {
          // Convert pixels to mm at 96 DPI (~0.264583 mm/px), plus optional margin
          const pxToMm = 25.4 / 96;
          const imgMmW = pxW * pxToMm;
          const imgMmH = pxH * pxToMm;
          const pageW = imgMmW + marginMm * 2;
          const pageH = imgMmH + marginMm * 2;

          if (i === 0) {
            pdf = new jsPDF({
              orientation: pageW > pageH ? 'l' : 'p',
              unit: 'mm',
              format: [pageW, pageH],
            });
          } else {
            pdf.addPage([pageW, pageH], pageW > pageH ? 'l' : 'p');
          }

          pdf.addImage(dataUrl, 'JPEG', marginMm, marginMm, imgMmW, imgMmH);
        } else {
          if (i === 0) {
            pdf = new jsPDF({
              orientation: pageOrient,
              unit: 'mm',
              format: pageSize,
            });
          } else {
            pdf.addPage(pageSize, pageOrient);
          }

          const pageW = pdf.internal.pageSize.getWidth();
          const pageH = pdf.internal.pageSize.getHeight();
          const availW = Math.max(10, pageW - marginMm * 2);
          const availH = Math.max(10, pageH - marginMm * 2);

          // Fit image cleanly within available area while preserving exact aspect ratio
          const ratio = Math.min(availW / pxW, availH / pxH);
          const drawW = pxW * ratio;
          const drawH = pxH * ratio;
          const offsetX = (pageW - drawW) / 2;
          const offsetY = (pageH - drawH) / 2;

          pdf.addImage(dataUrl, 'JPEG', offsetX, offsetY, drawW, drawH);
        }
      }

      const blob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(blob);
      resultUrlRef.current = blobUrl;

      setResult({
        url: blobUrl,
        size: blob.size,
        pages: images.length,
      });
      triggerDownload(blobUrl, outputName);
    } catch (err) {
      setError(err?.message || 'Failed to build PDF. Please check your images and try again.');
    } finally {
      setLoading(false);
      setProgressText('');
    }
  };

  const totalSize = images.reduce((acc, item) => acc + (item.file?.size || 0), 0);

  return (
    <div className="tool-container itp-page">
      <div className="tool-header-card">
        <h2>Image to PDF Converter</h2>
        <p>Combine JPG, PNG, and WebP images into a clean PDF document locally</p>
      </div>

      {images.length === 0 ? (
        <div className="itp-upload-wrap">
          {error && (
            <div className="itp-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}
          <Upload
            id="file-upload"
            accept="image/*"
            multiple={true}
            onUpload={handleImageUpload}
            title="Select Images (JPG, PNG, WebP)"
            subtitle="Combine one or multiple images into a multi-page PDF"
            limitText="100% browser-side · Instant page fitting"
          />
        </div>
      ) : (
        <section className="itp-workspace">
          <div className="itp-topbar">
            <div className="itp-file-meta">
              <span className="itp-badge">
                {images.length} {images.length === 1 ? 'image' : 'images'} · {formatBytes(totalSize)}
              </span>

              <label className="itp-rename-field" title="PDF file name">
                <input
                  type="text"
                  className="itp-filename-input"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  placeholder="PDF file name"
                  aria-label="PDF file name"
                />
                <span className="itp-ext-chip">.pdf</span>
              </label>
            </div>

            <div className="itp-top-actions">
              <input
                ref={addMoreInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleAddMoreChange}
                className="itp-hidden-input"
              />
              <Button
                variant="outline"
                size="md"
                onClick={() => addMoreInputRef.current?.click()}
              >
                + Add Images
              </Button>
              <Button variant="secondary" size="md" onClick={handleClearAll}>
                Clear All
              </Button>
            </div>
          </div>

          {error && (
            <div className="itp-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}

          <div className="itp-studio-grid">
            {/* Left Column: Page Sequence Grid */}
            <div className="itp-gallery-col">
              <div className="itp-col-head">
                <span className="itp-col-label">Page Order ({images.length})</span>
                <span className="itp-col-hint">Use arrows to reorder pages</span>
              </div>

              <div className="itp-preview-grid">
                {images.map((img, index) => (
                  <article key={img.id} className="itp-thumb-card">
                    <div className="itp-thumb-media">
                      <img src={img.preview} alt={img.file.name || `Page ${index + 1}`} />
                      <span className="itp-page-pill">Page {index + 1}</span>
                      <button
                        type="button"
                        className="itp-remove-btn"
                        onClick={() => removeImage(index)}
                        aria-label={`Remove page ${index + 1}`}
                        title="Remove image"
                      >
                        ×
                      </button>
                    </div>

                    <div className="itp-thumb-footer">
                      <span className="itp-thumb-name" title={img.file.name}>
                        {img.file.name}
                      </span>
                      <div className="itp-order-btns">
                        <button
                          type="button"
                          className="itp-move-btn"
                          onClick={() => moveImage(index, -1)}
                          disabled={index === 0}
                          aria-label="Move page earlier"
                          title="Move left"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          className="itp-move-btn"
                          onClick={() => moveImage(index, 1)}
                          disabled={index === images.length - 1}
                          aria-label="Move page later"
                          title="Move right"
                        >
                          →
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Right Column: PDF Layout Options */}
            <div className="itp-controls-col">
              <div className="itp-control-group">
                <span className="itp-label">Page Size</span>
                <div className="itp-pill-row">
                  {PAGE_SIZES.map((sz) => (
                    <Button
                      key={sz.id}
                      variant={pageSize === sz.id ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setPageSize(sz.id);
                        clearResult();
                      }}
                    >
                      {sz.label}
                    </Button>
                  ))}
                </div>
              </div>

              {pageSize !== 'fit' && (
                <div className="itp-control-group">
                  <span className="itp-label">Orientation</span>
                  <div className="itp-pill-row">
                    {ORIENTATIONS.map((ori) => (
                      <Button
                        key={ori.id}
                        variant={orientation === ori.id ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => {
                          setOrientation(ori.id);
                          clearResult();
                        }}
                      >
                        {ori.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <div className="itp-control-group">
                <span className="itp-label">Page Margin</span>
                <div className="itp-pill-row">
                  {MARGINS_MM.map((m) => (
                    <Button
                      key={m.id}
                      variant={marginMm === m.id ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setMarginMm(m.id);
                        clearResult();
                      }}
                    >
                      {m.label}
                    </Button>
                  ))}
                </div>
              </div>

              {result && (
                <div className="itp-ready-banner">
                  PDF Ready · {result.pages} {result.pages === 1 ? 'page' : 'pages'} ·{' '}
                  {formatBytes(result.size)}
                </div>
              )}

              <div className="itp-actions-stack">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={loading}
                  onClick={convertToPdf}
                >
                  {loading
                    ? progressText || 'Converting...'
                    : `Create PDF (${images.length} ${images.length === 1 ? 'Page' : 'Pages'})`}
                </Button>

                {result && (
                  <Button
                    variant="outline"
                    size="md"
                    fullWidth
                    onClick={() => triggerDownload(result.url, outputName)}
                  >
                    Download PDF Again
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
