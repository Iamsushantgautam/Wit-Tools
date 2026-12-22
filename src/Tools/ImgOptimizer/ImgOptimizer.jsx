import React, { useState, useRef, useEffect, useCallback } from 'react';
import imageCompression from 'browser-image-compression';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import './ImgOptimizer.css';

const SCALE_PRESETS = [
  { label: '25%', factor: 0.25 },
  { label: '50%', factor: 0.5 },
  { label: '75%', factor: 0.75 },
  { label: '100%', factor: 1 },
];

const SIZE_PRESETS_KB = [
  { label: '100 KB', kb: 100 },
  { label: '250 KB', kb: 250 },
  { label: '500 KB', kb: 500 },
  { label: '1 MB', kb: 1024 },
];

const FORMAT_OPTIONS = [
  { value: 'original', label: 'Keep Original' },
  { value: 'image/jpeg', label: 'JPG' },
  { value: 'image/png', label: 'PNG' },
  { value: 'image/webp', label: 'WebP' },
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
  return `${base || 'image'}-optimized`;
}

function resolveExt(targetFormat, fileName) {
  if (targetFormat === 'image/jpeg') return 'jpg';
  if (targetFormat === 'image/png') return 'png';
  if (targetFormat === 'image/webp') return 'webp';
  const match = (fileName || '').match(/\.([a-z0-9]+)$/i);
  return match ? match[1].toLowerCase() : 'png';
}

export default function ImgOptimizer() {
  const [originalFile, setOriginalFile] = useState(null);
  const [originalImage, setOriginalImage] = useState(null);
  const [processedImage, setProcessedImage] = useState(null);
  const [processedFile, setProcessedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [targetKB, setTargetKB] = useState(500);
  const [targetFormat, setTargetFormat] = useState('original');
  const [originalDim, setOriginalDim] = useState({ w: 0, h: 0 });
  const [targetDim, setTargetDim] = useState({ w: 0, h: 0 });
  const [maintainRatio, setMaintainRatio] = useState(true);
  const [customName, setCustomName] = useState('image-optimized');

  const origUrlRef = useRef(null);
  const procUrlRef = useRef(null);

  const revokeOrig = useCallback(() => {
    if (origUrlRef.current) {
      URL.revokeObjectURL(origUrlRef.current);
      origUrlRef.current = null;
    }
  }, []);

  const revokeProc = useCallback(() => {
    if (procUrlRef.current) {
      URL.revokeObjectURL(procUrlRef.current);
      procUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeOrig();
      revokeProc();
    };
  }, [revokeOrig, revokeProc]);

  const clearProcessed = useCallback(() => {
    revokeProc();
    setProcessedImage(null);
    setProcessedFile(null);
  }, [revokeProc]);

  const handleUpload = (file) => {
    if (!file) return;
    revokeOrig();
    clearProcessed();
    setError(null);

    const url = URL.createObjectURL(file);
    origUrlRef.current = url;

    setOriginalFile(file);
    setOriginalImage(url);
    setCustomName(getDefaultBase(file.name));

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
    clearProcessed();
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
    clearProcessed();
  };

  const applyScalePreset = (factor) => {
    if (!originalDim.w || !originalDim.h) return;
    setTargetDim({
      w: Math.max(1, Math.round(originalDim.w * factor)),
      h: Math.max(1, Math.round(originalDim.h * factor)),
    });
    clearProcessed();
  };

  const processOptimize = async () => {
    if (!originalFile || !targetDim.w || !targetDim.h) return;
    setLoading(true);
    setError(null);

    try {
      const safeKB = Math.max(5, Number(targetKB) || 500);
      const options = {
        maxSizeMB: safeKB / 1024,
        maxWidthOrHeight: Math.max(targetDim.w, targetDim.h),
        useWebWorker: true,
        initialQuality: 0.9,
        fileType: targetFormat !== 'original' ? targetFormat : originalFile.type,
      };

      const blob = await imageCompression(originalFile, options);
      clearProcessed();
      const outUrl = URL.createObjectURL(blob);
      procUrlRef.current = outUrl;
      setProcessedFile(blob);
      setProcessedImage(outUrl);
    } catch (err) {
      setError(err?.message || 'Optimization failed. Try another image or target size.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!processedImage || !originalFile) return;
    const ext = resolveExt(targetFormat, originalFile.name);
    const safeName = customName.trim().replace(/[<>:"/\\|?*]+/g, '-') || 'optimized-image';
    const link = document.createElement('a');
    link.href = processedImage;
    link.download = `${safeName}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleResetAll = () => {
    revokeOrig();
    clearProcessed();
    setOriginalFile(null);
    setOriginalImage(null);
    setOriginalDim({ w: 0, h: 0 });
    setTargetDim({ w: 0, h: 0 });
    setError(null);
  };

  const activeExt = originalFile ? resolveExt(targetFormat, originalFile.name) : 'png';
  const savingsPct =
    originalFile && processedFile && originalFile.size > 0
      ? Math.round(((originalFile.size - processedFile.size) / originalFile.size) * 100)
      : 0;

  return (
    <div className="tool-container iopt-page">
      <div className="tool-header-card">
        <h2>All-in-One Image Optimizer</h2>
        <p>Resize dimensions and compress file size in one go</p>
      </div>

      {!originalImage ? (
        <div className="iopt-upload-wrap">
          <Upload
            id="optimize-input"
            accept="image/*"
            onUpload={handleUpload}
            title="Select Image"
            subtitle="High-quality optimization (JPG, PNG, WebP)"
            limitText="Resize AND compress in one go"
          />
        </div>
      ) : (
        <section className="iopt-workspace">
          <div className="iopt-topbar">
            <div className="iopt-file-meta">
              <span className="iopt-badge">
                {originalDim.w} × {originalDim.h} px · {formatBytes(originalFile.size)}
              </span>

              <label className="iopt-rename-field" title="Output file name">
                <input
                  type="text"
                  className="iopt-filename-input"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="File name"
                  aria-label="Output file name"
                />
                <span className="iopt-ext-chip">.{activeExt}</span>
              </label>
            </div>

            <div className="iopt-top-actions">
              <Button variant="secondary" size="md" onClick={handleResetAll}>
                New Image
              </Button>
              {processedImage ? (
                <Button variant="primary" size="md" onClick={handleDownload}>
                  Download {activeExt.toUpperCase()}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  onClick={processOptimize}
                  disabled={loading || !targetDim.w || !targetDim.h}
                >
                  {loading ? 'Optimizing...' : 'Optimize Now'}
                </Button>
              )}
            </div>
          </div>

          {error && (
            <div className="iopt-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError(null)}>
                ×
              </Button>
            </div>
          )}

          <div className="iopt-studio-grid">
            <div className="iopt-preview-col">
              <div className="iopt-preview-label">
                {processedImage && processedFile ? (
                  <>
                    Optimized ({targetDim.w} × {targetDim.h} · {formatBytes(processedFile.size)}
                    {savingsPct > 0 ? ` · -${savingsPct}%` : ''})
                  </>
                ) : (
                  <>Original ({originalDim.w} × {originalDim.h} · {formatBytes(originalFile.size)})</>
                )}
              </div>
              <div className="iopt-image-stage">
                <img
                  src={processedImage || originalImage}
                  alt={processedImage ? 'Optimized preview' : 'Original preview'}
                />
              </div>
            </div>

            <div className="iopt-controls-col">
              <div className="iopt-control-group">
                <span className="iopt-label">Resize Dimensions</span>
                <div className="iopt-presets-row">
                  {SCALE_PRESETS.map((preset) => {
                    const isMatch =
                      originalDim.w > 0 &&
                      targetDim.w === Math.max(1, Math.round(originalDim.w * preset.factor));
                    return (
                      <Button
                        key={preset.label}
                        variant={isMatch ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => applyScalePreset(preset.factor)}
                      >
                        {preset.label}
                      </Button>
                    );
                  })}
                </div>

                <div className="iopt-dim-grid">
                  <div className="iopt-field">
                    <input
                      type="number"
                      min="1"
                      className="input-field iopt-num-input"
                      value={targetDim.w || ''}
                      onChange={(e) => changeWidth(e.target.value)}
                      aria-label="Target Width (px)"
                    />
                    <span className="iopt-hint">Width (px)</span>
                  </div>
                  <span className="iopt-dim-sep" aria-hidden="true">×</span>
                  <div className="iopt-field">
                    <input
                      type="number"
                      min="1"
                      className="input-field iopt-num-input"
                      value={targetDim.h || ''}
                      onChange={(e) => changeHeight(e.target.value)}
                      aria-label="Target Height (px)"
                    />
                    <span className="iopt-hint">Height (px)</span>
                  </div>
                </div>

                <label className="iopt-checkbox">
                  <input
                    type="checkbox"
                    checked={maintainRatio}
                    onChange={(e) => setMaintainRatio(e.target.checked)}
                  />
                  <span>Lock Aspect Ratio</span>
                </label>
              </div>

              <div className="iopt-control-group">
                <span className="iopt-label">Target Max File Size (KB) &amp; Format</span>
                <div className="iopt-presets-row">
                  {SIZE_PRESETS_KB.map((preset) => (
                    <Button
                      key={preset.label}
                      variant={targetKB === preset.kb ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => {
                        setTargetKB(preset.kb);
                        clearProcessed();
                      }}
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>

                <div className="iopt-size-format-row">
                  <input
                    type="number"
                    min="5"
                    className="input-field iopt-num-input"
                    value={targetKB}
                    onChange={(e) => {
                      setTargetKB(Number(e.target.value));
                      clearProcessed();
                    }}
                    aria-label="Target Max KB"
                  />
                  <select
                    className="iopt-format-select"
                    value={targetFormat}
                    onChange={(e) => {
                      setTargetFormat(e.target.value);
                      clearProcessed();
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
              </div>

              <div className="iopt-actions-stack">
                {processedImage ? (
                  <>
                    <Button
                      variant="primary"
                      size="lg"
                      fullWidth
                      onClick={handleDownload}
                    >
                      Download {activeExt.toUpperCase()} ({formatBytes(processedFile?.size)})
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      fullWidth
                      onClick={clearProcessed}
                    >
                      Adjust Settings
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={processOptimize}
                    disabled={loading || !targetDim.w || !targetDim.h}
                  >
                    {loading ? 'Optimizing...' : 'Optimize Now'}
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
