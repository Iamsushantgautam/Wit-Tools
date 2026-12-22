import React, { useState, useRef, useEffect, useCallback } from 'react';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import './ImgResizer.css';

const SCALE_PRESETS = [
  { label: '25%', factor: 0.25 },
  { label: '50%', factor: 0.5 },
  { label: '75%', factor: 0.75 },
  { label: '150%', factor: 1.5 },
  { label: '200%', factor: 2 },
];

const FORMAT_OPTIONS = [
  { value: 'auto', label: 'Keep Original' },
  { value: 'image/png', label: 'PNG' },
  { value: 'image/webp', label: 'WebP' },
  { value: 'image/jpeg', label: 'JPG' },
];

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function getDefaultName(fileName) {
  const base = (fileName || 'image').replace(/\.[^/.]+$/, '').trim();
  return `${base || 'image'}-resized`;
}

function getExtForMime(mime, fallbackName) {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/jpeg') return 'jpg';
  const extMatch = (fallbackName || '').match(/\.([a-z0-9]+)$/i);
  return extMatch ? extMatch[1].toLowerCase() : 'png';
}

export default function ImgResizer() {
  const [originalFile, setOriginalFile] = useState(null);
  const [originalImage, setOriginalImage] = useState(null);
  const [resizedImage, setResizedImage] = useState(null);
  const [resizedBlob, setResizedBlob] = useState(null);
  const [loading, setLoading] = useState(false);

  const [originalDim, setOriginalDim] = useState({ w: 0, h: 0 });
  const [targetDim, setTargetDim] = useState({ w: 0, h: 0 });
  const [maintainRatio, setMaintainRatio] = useState(true);
  const [outputFormat, setOutputFormat] = useState('auto');
  const [customName, setCustomName] = useState('image-resized');

  const origUrlRef = useRef(null);
  const resizedUrlRef = useRef(null);

  const revokeOrig = useCallback(() => {
    if (origUrlRef.current) {
      URL.revokeObjectURL(origUrlRef.current);
      origUrlRef.current = null;
    }
  }, []);

  const revokeResized = useCallback(() => {
    if (resizedUrlRef.current) {
      URL.revokeObjectURL(resizedUrlRef.current);
      resizedUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeOrig();
      revokeResized();
    };
  }, [revokeOrig, revokeResized]);

  const handleUpload = (file) => {
    if (!file) return;

    revokeOrig();
    revokeResized();

    const url = URL.createObjectURL(file);
    origUrlRef.current = url;

    setOriginalFile(file);
    setOriginalImage(url);
    setResizedImage(null);
    setResizedBlob(null);
    setCustomName(getDefaultName(file.name));

    const img = new Image();
    img.onload = () => {
      setOriginalDim({ w: img.naturalWidth, h: img.naturalHeight });
      setTargetDim({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.src = url;
  };

  const changeWidth = (val) => {
    const w = Math.max(0, parseInt(val, 10) || 0);
    setTargetDim((prev) => ({
      w,
      h:
        maintainRatio && originalDim.w > 0
          ? Math.max(1, Math.round((w / originalDim.w) * originalDim.h))
          : prev.h,
    }));
    if (resizedImage) {
      revokeResized();
      setResizedImage(null);
      setResizedBlob(null);
    }
  };

  const changeHeight = (val) => {
    const h = Math.max(0, parseInt(val, 10) || 0);
    setTargetDim((prev) => ({
      h,
      w:
        maintainRatio && originalDim.h > 0
          ? Math.max(1, Math.round((h / originalDim.h) * originalDim.w))
          : prev.w,
    }));
    if (resizedImage) {
      revokeResized();
      setResizedImage(null);
      setResizedBlob(null);
    }
  };

  const applyPreset = (factor) => {
    if (!originalDim.w || !originalDim.h) return;
    setTargetDim({
      w: Math.max(1, Math.round(originalDim.w * factor)),
      h: Math.max(1, Math.round(originalDim.h * factor)),
    });
    if (resizedImage) {
      revokeResized();
      setResizedImage(null);
      setResizedBlob(null);
    }
  };

  const processResize = async () => {
    if (!originalFile || !targetDim.w || !targetDim.h) return;
    setLoading(true);

    try {
      const img = new Image();
      img.src = originalImage;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const canvas = document.createElement('canvas');
      canvas.width = targetDim.w;
      canvas.height = targetDim.h;
      const ctx = canvas.getContext('2d');

      const targetMime =
        outputFormat === 'auto'
          ? originalFile.type || 'image/png'
          : outputFormat;

      if (targetMime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetDim.w, targetDim.h);
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetDim.w, targetDim.h);

      const quality = targetMime === 'image/png' ? undefined : 0.94;
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, targetMime, quality)
      );

      if (blob) {
        revokeResized();
        const url = URL.createObjectURL(blob);
        resizedUrlRef.current = url;
        setResizedBlob(blob);
        setResizedImage(url);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!resizedImage || !originalFile) return;
    const targetMime =
      outputFormat === 'auto' ? originalFile.type || 'image/png' : outputFormat;
    const ext = getExtForMime(targetMime, originalFile.name);
    const cleaned = customName.trim().replace(/[<>:"/\\|?*]+/g, '-') || 'resized-image';

    const link = document.createElement('a');
    link.href = resizedImage;
    link.download = `${cleaned}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleResetAll = () => {
    revokeOrig();
    revokeResized();
    setOriginalFile(null);
    setOriginalImage(null);
    setResizedImage(null);
    setResizedBlob(null);
    setOriginalDim({ w: 0, h: 0 });
    setTargetDim({ w: 0, h: 0 });
  };

  const resolvedExt = originalFile
    ? getExtForMime(
        outputFormat === 'auto' ? originalFile.type : outputFormat,
        originalFile.name
      )
    : 'png';

  return (
    <div className="tool-container irz-page">
      <div className="tool-header-card">
        <h2>Image Resizer</h2>
        <p>Change dimensions with high precision</p>
      </div>

      {!originalImage ? (
        <div className="irz-upload-wrap">
          <Upload
            id="resizer-input"
            accept="image/*"
            onUpload={handleUpload}
            title="Select Image"
            subtitle="Resize images with high precision"
            limitText="Supports JPG, PNG, WebP, and more"
          />
        </div>
      ) : (
        <section className="irz-workspace">
          <div className="irz-topbar">
            <div className="irz-file-meta">
              <span className="irz-badge">
                {originalDim.w} × {originalDim.h} px
                {originalFile?.size ? ` · ${formatBytes(originalFile.size)}` : ''}
              </span>

              <label className="irz-rename-field" title="Output file name">
                <input
                  type="text"
                  className="irz-filename-input"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="File name"
                  aria-label="Output file name"
                />
                <span className="irz-ext-chip">.{resolvedExt}</span>
              </label>
            </div>

            <div className="irz-top-actions">
              <Button variant="secondary" size="md" onClick={handleResetAll}>
                New Image
              </Button>
              {resizedImage ? (
                <Button variant="primary" size="md" onClick={handleDownload}>
                  Download {resolvedExt.toUpperCase()}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  onClick={processResize}
                  disabled={loading || !targetDim.w || !targetDim.h}
                >
                  {loading ? 'Resizing...' : 'Resize Image'}
                </Button>
              )}
            </div>
          </div>

          <div className="irz-studio-grid">
            <div className="irz-preview-col">
              <div className="irz-preview-label">
                {resizedImage
                  ? `Resized (${targetDim.w} × ${targetDim.h}${resizedBlob ? ` · ${formatBytes(resizedBlob.size)}` : ''})`
                  : `Original (${originalDim.w} × ${originalDim.h})`}
              </div>
              <div className="irz-image-stage">
                <img
                  src={resizedImage || originalImage}
                  alt={resizedImage ? 'Resized preview' : 'Original preview'}
                />
              </div>
            </div>

            <div className="irz-controls-col">
              <div className="irz-control-block">
                <span className="irz-label">Quick Scale</span>
                <div className="irz-presets-row">
                  {SCALE_PRESETS.map((preset) => {
                    const isMatch =
                      originalDim.w > 0 &&
                      targetDim.w === Math.max(1, Math.round(originalDim.w * preset.factor));
                    return (
                      <Button
                        key={preset.label}
                        variant={isMatch ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => applyPreset(preset.factor)}
                      >
                        {preset.label}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="irz-dim-grid">
                <div className="irz-field">
                  <label htmlFor="irz-width" className="irz-label">
                    Width (px)
                  </label>
                  <input
                    id="irz-width"
                    type="number"
                    min="1"
                    className="input-field irz-num-input"
                    value={targetDim.w || ''}
                    onChange={(e) => changeWidth(e.target.value)}
                  />
                </div>

                <span className="irz-dim-sep" aria-hidden="true">
                  ×
                </span>

                <div className="irz-field">
                  <label htmlFor="irz-height" className="irz-label">
                    Height (px)
                  </label>
                  <input
                    id="irz-height"
                    type="number"
                    min="1"
                    className="input-field irz-num-input"
                    value={targetDim.h || ''}
                    onChange={(e) => changeHeight(e.target.value)}
                  />
                </div>
              </div>

              <div className="irz-inline-options">
                <label className="irz-checkbox">
                  <input
                    type="checkbox"
                    checked={maintainRatio}
                    onChange={(e) => setMaintainRatio(e.target.checked)}
                  />
                  <span>Lock Aspect Ratio</span>
                </label>

                <select
                  className="irz-format-select"
                  value={outputFormat}
                  onChange={(e) => {
                    setOutputFormat(e.target.value);
                    if (resizedImage) {
                      revokeResized();
                      setResizedImage(null);
                      setResizedBlob(null);
                    }
                  }}
                  aria-label="Output format"
                >
                  {FORMAT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="irz-actions-stack">
                {resizedImage ? (
                  <>
                    <Button
                      variant="primary"
                      size="lg"
                      fullWidth
                      onClick={handleDownload}
                    >
                      Download {resolvedExt.toUpperCase()} ({targetDim.w} × {targetDim.h})
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      fullWidth
                      onClick={() => {
                        revokeResized();
                        setResizedImage(null);
                        setResizedBlob(null);
                        setTargetDim({ w: originalDim.w, h: originalDim.h });
                      }}
                    >
                      Reset Dimensions
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={processResize}
                    disabled={loading || !targetDim.w || !targetDim.h}
                  >
                    {loading ? 'Processing...' : `Resize to ${targetDim.w} × ${targetDim.h}`}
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
