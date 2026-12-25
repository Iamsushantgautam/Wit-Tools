import React, { useState, useRef, useEffect, useCallback } from 'react';
import Button from '../../components/Common/Button/Button';
import { upscaleImage, downloadUpscaledBlob } from './upscaleApi';
import './ImgUpscaler.css';

const SAMPLE_IMAGES = [
  {
    id: 'portrait',
    label: 'Portrait',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=640&q=75',
  },
  {
    id: 'watch',
    label: 'Watch',
    url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=640&q=75',
  },
  {
    id: 'car',
    label: 'Sports Car',
    url: 'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=640&q=75',
  },
  {
    id: 'sneaker',
    label: 'Sneaker',
    url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=640&q=75',
  },
];

const FORMAT_OPTIONS = [
  { value: 'png', label: 'PNG (Lossless)' },
  { value: 'webp', label: 'WebP (Crisp)' },
  { value: 'jpg', label: 'JPG (95%)' },
];

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function getDefaultName(name, scale) {
  const base = (name || 'image').replace(/\.[^/.]+$/, '').trim();
  return `${base || 'image'}-${scale}x`;
}

export default function ImgUpscaler() {
  const [sourceInfo, setSourceInfo] = useState(null); // { file?, name, previewUrl }
  const [resultInfo, setResultInfo] = useState(null); // { url, originalWidth, originalHeight, upscaledWidth, upscaledHeight, sizeBytes, wasPreScaled }

  const [scale, setScale] = useState(4);
  const [enhance, setEnhance] = useState(false);
  const [format, setFormat] = useState('png');
  const [appliedConfig, setAppliedConfig] = useState({ scale: 4, enhance: false, format: 'png' });

  const [isProcessing, setIsProcessing] = useState(false);
  const [stageText, setStageText] = useState('');
  const [error, setError] = useState(null);

  const [viewMode, setViewMode] = useState('side'); // 'side' | 'slider'
  const [sliderPos, setSliderPos] = useState(50);

  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInputValue, setUrlInputValue] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [customFileName, setCustomFileName] = useState('image-4x');

  const fileInputRef = useRef(null);
  const abortRef = useRef(null);
  const sourceObjectUrlRef = useRef(null);
  const resultObjectUrlRef = useRef(null);

  const revokeSourceObjectUrl = useCallback(() => {
    if (sourceObjectUrlRef.current) {
      URL.revokeObjectURL(sourceObjectUrlRef.current);
      sourceObjectUrlRef.current = null;
    }
  }, []);

  const revokeResultObjectUrl = useCallback(() => {
    if (resultObjectUrlRef.current) {
      URL.revokeObjectURL(resultObjectUrlRef.current);
      resultObjectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      revokeSourceObjectUrl();
      revokeResultObjectUrl();
    };
  }, [revokeResultObjectUrl, revokeSourceObjectUrl]);

  const runUpscale = useCallback(
    async (targetSource, opts = {}) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const targetScale = opts.scale ?? scale;
      const targetEnhance = opts.enhance ?? enhance;
      const targetFormat = opts.format ?? format;

      revokeResultObjectUrl();
      setIsProcessing(true);
      setError(null);
      setResultInfo(null);
      setStageText('Preparing image...');

      try {
        const res = await upscaleImage({
          source: targetSource,
          scale: targetScale,
          enhance: targetEnhance,
          format: targetFormat,
          onStatus: (msg) => setStageText(msg),
          signal: controller.signal,
        });
        resultObjectUrlRef.current = res.url;
        setResultInfo(res);
        setAppliedConfig({
          scale: targetScale,
          enhance: targetEnhance,
          format: targetFormat,
        });
        setSliderPos(50);
      } catch (err) {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'Image upscaling failed. Please try again.');
        }
      } finally {
        if (abortRef.current === controller) {
          setIsProcessing(false);
          setStageText('');
        }
      }
    },
    [enhance, format, revokeResultObjectUrl, scale]
  );

  const processFile = useCallback(
    (file) => {
      if (!file) return;
      const isImage =
        file.type.startsWith('image/') ||
        /\.(png|jpe?g|webp|bmp|avif)$/i.test(file.name);

      if (!isImage) {
        setError('Unsupported file format. Please choose PNG, JPG, or WebP.');
        return;
      }

      setShowUrlInput(false);
      revokeSourceObjectUrl();
      const previewUrl = URL.createObjectURL(file);
      sourceObjectUrlRef.current = previewUrl;

      const nextName = file.name || 'image.png';
      const nextSource = { file, name: nextName, previewUrl };
      setSourceInfo(nextSource);
      setCustomFileName(getDefaultName(nextName, scale));
      runUpscale(nextSource);
    },
    [revokeSourceObjectUrl, runUpscale, scale]
  );

  const processUrl = useCallback(
    (rawUrl) => {
      const trimmed = rawUrl.trim();
      if (!trimmed) {
        setError('Please enter a valid HTTP/HTTPS image URL.');
        return;
      }
      let parsed;
      try {
        parsed = new URL(trimmed);
      } catch {
        setError('Please enter a valid URL starting with https:// or http://.');
        return;
      }
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        setError('Only http:// or https:// URLs are supported.');
        return;
      }

      setShowUrlInput(false);
      revokeSourceObjectUrl();
      const fileName = decodeURIComponent(
        parsed.pathname.split('/').filter(Boolean).pop() || 'remote-image'
      );
      const nextSource = { name: fileName, previewUrl: trimmed };
      setSourceInfo(nextSource);
      setCustomFileName(getDefaultName(fileName, scale));
      runUpscale(nextSource);
    },
    [revokeSourceObjectUrl, runUpscale, scale]
  );

  useEffect(() => {
    const handlePaste = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            processFile(file);
            return;
          }
        }
      }

      const text = e.clipboardData?.getData('text/plain')?.trim();
      if (text && /^https?:\/\//i.test(text)) {
        e.preventDefault();
        processUrl(text);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [processFile, processUrl]);

  const handleReset = () => {
    abortRef.current?.abort();
    revokeSourceObjectUrl();
    revokeResultObjectUrl();
    setSourceInfo(null);
    setResultInfo(null);
    setIsProcessing(false);
    setStageText('');
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDownload = () => {
    if (!resultInfo?.url || !sourceInfo) return;
    const cleaned = customFileName.trim().replace(/[<>:"/\\|?*]+/g, '-');
    const base = cleaned || getDefaultName(sourceInfo.name, appliedConfig.scale);
    downloadUpscaledBlob(resultInfo.url, `${base}.${appliedConfig.format}`);
  };

  const handleApplySettings = () => {
    if (!sourceInfo || isProcessing) return;
    setCustomFileName(getDefaultName(sourceInfo.name, scale));
    runUpscale(sourceInfo, { scale, enhance, format });
  };

  const hasPendingChanges =
    resultInfo &&
    (appliedConfig.scale !== scale ||
      appliedConfig.enhance !== enhance ||
      appliedConfig.format !== format);

  return (
    <div className="img-upscaler-page">
      {!sourceInfo ? (
        <section className="ups-hero">
          <div className="ups-hero-left">
            <div className="ups-brand-badge">
              <span className="ups-badge-pill">AI Super-Resolution</span>
              <span>Up to 4× resolution boost</span>
            </div>

            <h1 className="ups-title">Image Upscaler</h1>
            <p className="ups-subtitle">
              Make blurry or low-resolution photos razor sharp in seconds.
            </p>
            <p className="ups-caption">
              Upload any photo, paste from clipboard, or enter a public image URL.
            </p>

            <div className="ups-feature-pills">
              <span>2× &amp; 4× AI Scaling</span>
              <span>Detail Enhancement</span>
              <span>Before / After Slider</span>
            </div>
          </div>

          <div className="ups-hero-right">
            <div
              className={`ups-drop-card ${isDragging ? 'dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer?.files?.[0];
                if (file) processFile(file);
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/bmp,image/avif,.png,.jpg,.jpeg,.webp"
                className="ups-hidden-input"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processFile(file);
                }}
              />

              <Button
                variant="primary"
                size="lg"
                className="ups-upload-cta"
                onClick={() => fileInputRef.current?.click()}
                icon={
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                }
              >
                Upload image
              </Button>

              <p className="ups-drop-helper">
                or drop a file, paste an image or{' '}
                <Button
                  variant="ghost"
                  size="sm"
                  className="ups-inline-btn"
                  onClick={() => setShowUrlInput((prev) => !prev)}
                >
                  a URL
                </Button>
              </p>

              <p className="ups-size-note">
                Supports PNG, JPG, WebP (including 2K–4K+ photos) · Cloud step cap: <strong>10 MB</strong>
              </p>

              {showUrlInput && (
                <form
                  className="ups-url-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    processUrl(urlInputValue);
                  }}
                >
                  <input
                    type="url"
                    className="ups-url-input"
                    placeholder="https://example.com/photo.jpg"
                    value={urlInputValue}
                    onChange={(e) => setUrlInputValue(e.target.value)}
                    autoFocus
                  />
                  <Button type="submit" variant="primary" size="md">
                    Go
                  </Button>
                </form>
              )}

              <div className="ups-preconfig">
                <div className="ups-scale-switch" role="group" aria-label="Upscale factor">
                  {[2, 4].map((factor) => (
                    <Button
                      key={factor}
                      variant={scale === factor ? 'primary' : 'secondary'}
                      size="sm"
                      className="ups-toggle-btn"
                      onClick={() => setScale(factor)}
                    >
                      {factor}× Upscale
                    </Button>
                  ))}
                </div>

                <label className="ups-checkbox-label">
                  <input
                    type="checkbox"
                    checked={enhance}
                    onChange={(e) => setEnhance(e.target.checked)}
                  />
                  <span>Enhance colors &amp; clarity</span>
                </label>
              </div>

              <div className="ups-samples-block">
                <p className="ups-samples-heading">
                  No image? <span>Try an example ↓</span>
                </p>
                <div className="ups-samples-grid">
                  {SAMPLE_IMAGES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      className="ups-sample-thumb"
                      title={`Upscale ${sample.label}`}
                      onClick={() => processUrl(sample.url)}
                    >
                      <img src={sample.url} alt={sample.label} loading="lazy" />
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="ups-error-banner" role="alert">
                  <span>{error}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ups-error-close"
                    onClick={() => setError(null)}
                    aria-label="Dismiss error"
                  >
                    ×
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="ups-studio">
          <div className="ups-studio-topbar">
            <div className="ups-studio-meta">
              <span className="ups-mode-badge">{appliedConfig.scale}× AI Upscale</span>
              <label className="ups-rename-field" title="Rename download file">
                <svg
                  className="ups-rename-icon"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
                <input
                  type="text"
                  className="ups-filename-input"
                  value={customFileName}
                  onChange={(e) => setCustomFileName(e.target.value)}
                  placeholder="Output file name"
                  aria-label="Output file name"
                />
                <span className="ups-ext-chip">.{appliedConfig.format}</span>
              </label>
            </div>

            <div className="ups-studio-actions">
              <Button variant="secondary" size="md" onClick={handleReset}>
                New Image
              </Button>
              {resultInfo && (
                <Button variant="primary" size="md" onClick={handleDownload}>
                  Download {appliedConfig.format.toUpperCase()}
                </Button>
              )}
            </div>
          </div>

          {error && (
            <div className="ups-error-banner" role="alert">
              <span>{error}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => runUpscale(sourceInfo)}
              >
                Retry
              </Button>
            </div>
          )}

          <div className="ups-controls-bar">
            <div className="ups-controls-left">
              <div className="ups-scale-switch" role="group" aria-label="Upscale factor">
                {[2, 4].map((factor) => (
                  <Button
                    key={factor}
                    variant={scale === factor ? 'primary' : 'secondary'}
                    size="sm"
                    className="ups-toggle-btn"
                    onClick={() => setScale(factor)}
                    disabled={isProcessing}
                  >
                    {factor}×
                  </Button>
                ))}
              </div>

              <label className="ups-checkbox-label">
                <input
                  type="checkbox"
                  checked={enhance}
                  onChange={(e) => setEnhance(e.target.checked)}
                  disabled={isProcessing}
                />
                <span>Enhance</span>
              </label>

              <select
                className="ups-format-select"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                disabled={isProcessing}
                aria-label="Output format"
              >
                {FORMAT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {hasPendingChanges && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleApplySettings}
                  disabled={isProcessing}
                >
                  Apply Upscale
                </Button>
              )}
            </div>

            <div className="ups-controls-right">
              <span className="ups-max-note">Max 10 MB output</span>
              {resultInfo && (
                <span className="ups-dims-chip">
                  {resultInfo.originalWidth}×{resultInfo.originalHeight} →{' '}
                  <strong>
                    {resultInfo.upscaledWidth}×{resultInfo.upscaledHeight}
                  </strong>{' '}
                  ({formatBytes(resultInfo.sizeBytes)})
                </span>
              )}

              {resultInfo && (
                <div className="ups-view-tabs" role="tablist" aria-label="Comparison view">
                  <Button
                    variant={viewMode === 'side' ? 'primary' : 'secondary'}
                    size="sm"
                    className="ups-toggle-btn"
                    onClick={() => setViewMode('side')}
                  >
                    Side by Side
                  </Button>
                  <Button
                    variant={viewMode === 'slider' ? 'primary' : 'secondary'}
                    size="sm"
                    className="ups-toggle-btn"
                    onClick={() => setViewMode('slider')}
                  >
                    Split
                  </Button>
                </div>
              )}
            </div>
          </div>

          {isProcessing ? (
            <div className="ups-stage-card ups-processing-card">
              <div className="ups-wave-overlay" aria-hidden="true">
                <span className="ups-wave-sweep" />
              </div>
              <div className="ups-loading-state">
                <div className="ups-wave-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <p className="ups-loading-text">{stageText || 'Upscaling image...'}</p>
                <Button variant="secondary" size="sm" onClick={handleReset}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : resultInfo ? (
            viewMode === 'slider' ? (
              <div className="ups-slider-stage">
                <div className="ups-slider-frame">
                  <img
                    className="ups-slider-after"
                    src={resultInfo.url}
                    alt="Upscaled result"
                  />
                  <div
                    className="ups-slider-before-clip"
                    style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  >
                    <img
                      className="ups-slider-before"
                      src={sourceInfo.previewUrl}
                      alt="Original before upscale"
                    />
                  </div>

                  <span className="ups-tag-before">Original</span>
                  <span className="ups-tag-after">
                    Upscaled {appliedConfig.scale}×
                  </span>

                  <div
                    className="ups-slider-divider"
                    style={{ left: `${sliderPos}%` }}
                    aria-hidden="true"
                  >
                    <span className="ups-slider-knob">⇄</span>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    className="ups-slider-range"
                    aria-label="Compare original and upscaled image"
                  />
                </div>
              </div>
            ) : (
              <div className="ups-compare-grid">
                <div className="ups-media-panel">
                  <div className="ups-panel-header">
                    Original ({resultInfo.originalWidth}×{resultInfo.originalHeight})
                  </div>
                  <div className="ups-stage-card">
                    <img src={sourceInfo.previewUrl} alt="Original uploaded image" />
                  </div>
                </div>
                <div className="ups-media-panel ups-result-panel">
                  <div className="ups-panel-header">
                    Upscaled {appliedConfig.scale}× ({resultInfo.upscaledWidth}×
                    {resultInfo.upscaledHeight})
                  </div>
                  <div className="ups-stage-card">
                    <img src={resultInfo.url} alt="Upscaled result" />
                  </div>
                </div>
              </div>
            )
          ) : (
            <div className="ups-stage-card ups-empty-card">
              <p>{error ? 'Could not upscale image.' : 'Waiting to start...'}</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
