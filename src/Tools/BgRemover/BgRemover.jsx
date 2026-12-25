import React, { useState, useRef, useEffect, useCallback } from 'react';
import Button from '../../components/Common/Button/Button';
import heroOriginalImg from './assets/hero-original.jpg';
import heroCutoutImg from './assets/hero-cutout.png';
import {
  removeImageBackground,
  removeImageBackgroundWithCloudinary,
  composeAndDownloadImage,
} from './clearBackdropApi';
import {
  suggestBackgroundPrompts,
  generateBackgroundImageWithGoogle,
} from './geminiApi';
import { upscaleImage } from '../ImgUpscaler/upscaleApi';
import './BgRemover.css';

const SAMPLE_IMAGES = [
  {
    id: 'sneaker',
    label: 'Sneaker',
    url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'portrait',
    label: 'Portrait',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'dog',
    label: 'Dog',
    url: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'watch',
    label: 'Watch',
    url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'car',
    label: 'Sports Car',
    url: 'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=900&q=80',
  },
];

const PRESET_BG_COLORS = [
  { id: '#ffffff', label: 'White', hex: '#ffffff' },
  { id: '#111827', label: 'Dark', hex: '#111827' },
  { id: '#e5322d', label: 'Red', hex: '#e5322d' },
  { id: '#2563eb', label: 'Blue', hex: '#2563eb' },
];

const DEFAULT_BG_PROMPT_SUGGESTIONS = [
  { label: 'Studio Marble', prompt: 'Minimalist white marble studio pedestal, soft diffused lighting' },
  { label: 'Sunlit Desk', prompt: 'Modern sunlit wooden desk interior, soft natural bokeh background' },
  { label: 'Pastel Gradient', prompt: 'Soft pastel lavender and peach studio backdrop, clean gradient' },
  { label: 'Nature Bokeh', prompt: 'Sunlit green botanical garden blur, shallow depth of field' },
];

function getNearestAspectLabel(width, height) {
  if (!width || !height) return '1:1';
  const ratio = width / height;
  if (ratio > 1.35) return '16:9';
  if (ratio > 1.1) return '4:3';
  if (ratio < 0.72) return '9:16';
  if (ratio < 0.9) return '3:4';
  return '1:1';
}

function getDefaultDownloadBase(name) {
  const base = (name || 'cutout').replace(/\.[^/.]+$/, '').trim();
  return `${base || 'cutout'}-nobg`;
}

export default function BgRemover() {
  const [sourceInfo, setSourceInfo] = useState(null); // { name, previewUrl }
  const [resultUrl, setResultUrl] = useState(null);
  const [bgModel, setBgModel] = useState('primary'); // 'primary' | 'secondary'
  const [isUpscaled, setIsUpscaled] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [stageText, setStageText] = useState('');
  const [error, setError] = useState(null);

  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInputValue, setUrlInputValue] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Output filename rename & background customization
  const [customFileName, setCustomFileName] = useState('cutout-nobg');
  const [imageBackdrop, setImageBackdrop] = useState({ type: 'transparent' });
  const [customBgColor, setCustomBgColor] = useState('#10b981');
  const [customBgOptions, setCustomBgOptions] = useState([]); // [{ id, url, label }]
  const [bgPrompt, setBgPrompt] = useState('');
  const [promptSuggestions, setPromptSuggestions] = useState(DEFAULT_BG_PROMPT_SUGGESTIONS);
  const [detectedSubject, setDetectedSubject] = useState('');
  const [isSuggestingPrompts, setIsSuggestingPrompts] = useState(false);
  const [isGeneratingBg, setIsGeneratingBg] = useState(false);
  const [bgError, setBgError] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const fileInputRef = useRef(null);
  const customBgInputRef = useRef(null);
  const abortRef = useRef(null);
  const bgAbortRef = useRef(null);
  const promptAbortRef = useRef(null);
  const sourceObjectUrlRef = useRef(null);
  const resultObjectUrlRef = useRef(null);
  const bgObjectUrlsRef = useRef([]);
  const cutoutAspectRef = useRef('1:1');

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

  const revokeBgObjectUrls = useCallback(() => {
    bgObjectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    bgObjectUrlsRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      bgAbortRef.current?.abort();
      promptAbortRef.current?.abort();
      revokeSourceObjectUrl();
      revokeResultObjectUrl();
      revokeBgObjectUrls();
    };
  }, [revokeBgObjectUrls, revokeResultObjectUrl, revokeSourceObjectUrl]);

  const loadAutoPrompts = useCallback(
    async (
      previewUrl,
      cutoutUrl,
      { userHint = '', forceReplace = false, bypassCache = false } = {}
    ) => {
      promptAbortRef.current?.abort();
      const controller = new AbortController();
      promptAbortRef.current = controller;
      setIsSuggestingPrompts(true);

      try {
        const { subject, bestPrompt, suggestions } = await suggestBackgroundPrompts({
          previewUrl,
          resultUrl: cutoutUrl,
          userHint,
          bypassCache,
          signal: controller.signal,
        });
        setDetectedSubject(subject);
        setPromptSuggestions(suggestions);
        if (bestPrompt) {
          setBgPrompt((prev) => (forceReplace || !prev.trim() ? bestPrompt : prev));
        }
      } catch (err) {
        if (err?.name !== 'AbortError' && forceReplace) {
          setBgError(err?.message || 'Could not auto-generate prompts.');
        }
      } finally {
        if (promptAbortRef.current === controller) {
          setIsSuggestingPrompts(false);
        }
      }
    },
    []
  );

  const runRemoval = useCallback(
    async (targetSource, model = 'primary') => {
      abortRef.current?.abort();
      promptAbortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      revokeResultObjectUrl();
      setBgModel(model);
      setIsUpscaled(false);
      setIsProcessing(true);
      setError(null);
      setResultUrl(null);
      setBgPrompt('');
      setDetectedSubject('');
      setPromptSuggestions(DEFAULT_BG_PROMPT_SUGGESTIONS);
      setIsSuggestingPrompts(false);
      cutoutAspectRef.current = '1:1';
      setStageText('Preparing image...');

      try {
        const removeFn =
          model === 'secondary'
            ? removeImageBackgroundWithCloudinary
            : removeImageBackground;
        const cutoutBlobUrl = await removeFn({
          source: targetSource,
          onStatus: (msg) => setStageText(msg),
          signal: controller.signal,
        });
        resultObjectUrlRef.current = cutoutBlobUrl;
        setResultUrl(cutoutBlobUrl);
        loadAutoPrompts(targetSource.previewUrl, cutoutBlobUrl);
      } catch (err) {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'Background removal failed. Please try again.');
        }
      } finally {
        if (abortRef.current === controller) {
          setIsProcessing(false);
          setStageText('');
        }
      }
    },
    [loadAutoPrompts, revokeResultObjectUrl]
  );

  const processFile = useCallback(
    (file) => {
      if (!file) return;

      const isImageFile =
        file.type.startsWith('image/') ||
        /\.(png|jpe?g|webp|bmp|avif)$/i.test(file.name);

      if (!isImageFile) {
        setError('Unsupported file format. Please choose an image (PNG, JPG, WebP).');
        return;
      }

      setShowUrlInput(false);
      revokeSourceObjectUrl();
      const previewUrl = URL.createObjectURL(file);
      sourceObjectUrlRef.current = previewUrl;

      const nextName = file.name || 'image.png';
      const nextSource = { file, name: nextName, previewUrl };
      setSourceInfo(nextSource);
      setCustomFileName(getDefaultDownloadBase(nextName));
      setImageBackdrop({ type: 'transparent' });
      setBgError(null);
      runRemoval(nextSource);
    },
    [revokeSourceObjectUrl, runRemoval]
  );

  const processUrl = useCallback(
    (rawUrl) => {
      const trimmed = rawUrl.trim();
      if (!trimmed) {
        setError('Please enter a valid public HTTP/HTTPS image URL.');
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
        setError('Only http:// or https:// image URLs are supported.');
        return;
      }

      setShowUrlInput(false);
      revokeSourceObjectUrl();
      const fileName = decodeURIComponent(
        parsed.pathname.split('/').filter(Boolean).pop() || 'remote-image'
      );
      const nextSource = { name: fileName, previewUrl: trimmed };
      setSourceInfo(nextSource);
      setCustomFileName(getDefaultDownloadBase(fileName));
      setImageBackdrop({ type: 'transparent' });
      setBgError(null);
      runRemoval(nextSource);
    },
    [revokeSourceObjectUrl, runRemoval]
  );

  // Support Ctrl+V pasting of images or image URLs
  useEffect(() => {
    const handlePaste = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const pastedFile = item.getAsFile();
          if (pastedFile) {
            e.preventDefault();
            processFile(pastedFile);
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
    bgAbortRef.current?.abort();
    promptAbortRef.current?.abort();
    revokeSourceObjectUrl();
    revokeResultObjectUrl();
    setSourceInfo(null);
    setResultUrl(null);
    setIsUpscaled(false);
    setIsProcessing(false);
    setIsGeneratingBg(false);
    setIsSuggestingPrompts(false);
    setStageText('');
    setError(null);
    setBgError(null);
    setBgPrompt('');
    setDetectedSubject('');
    setPromptSuggestions(DEFAULT_BG_PROMPT_SUGGESTIONS);
    setImageBackdrop({ type: 'transparent' });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDownload = async () => {
    if (!resultUrl || !sourceInfo || isDownloading) return;
    const cleaned = customFileName.trim().replace(/[<>:"/\\|?*]+/g, '-');
    const baseName = cleaned || getDefaultDownloadBase(sourceInfo.name);

    setIsDownloading(true);
    setError(null);
    try {
      await composeAndDownloadImage({
        cutoutUrl: resultUrl,
        backdrop: imageBackdrop,
        filename: `${baseName}.png`,
      });
    } catch (err) {
      setError(err?.message || 'Could not download composited image.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleUpscaleCutout = async () => {
    if (!resultUrl || !sourceInfo || isProcessing || isUpscaled) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsProcessing(true);
    setError(null);
    setStageText('Preparing 4× AI upscale...');

    try {
      const upscaled = await upscaleImage({
        source: {
          previewUrl: resultUrl,
          name: `${customFileName || 'cutout'}.png`,
        },
        scale: 4,
        enhance: false,
        format: 'png',
        preserveAlpha: true,
        onStatus: (msg) => setStageText(msg),
        signal: controller.signal,
      });

      revokeResultObjectUrl();
      resultObjectUrlRef.current = upscaled.url;
      setResultUrl(upscaled.url);
      setIsUpscaled(true);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || 'Upscaling failed. Please try again.');
      }
    } finally {
      if (abortRef.current === controller) {
        setIsProcessing(false);
        setStageText('');
      }
    }
  };

  const handleCustomBgUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    if (!file.type.startsWith('image/')) {
      setBgError('Please choose a valid image file for the background.');
      return;
    }
    const url = URL.createObjectURL(file);
    bgObjectUrlsRef.current.push(url);
    const option = {
      id: `upload-${Date.now()}`,
      url,
      label: file.name || 'Custom image',
    };
    setCustomBgOptions((prev) => [option, ...prev].slice(0, 8));
    setImageBackdrop({ type: 'image', url, label: option.label });
    setBgError(null);
  };

  const handleRemoveCustomBgOption = (opt) => {
    setCustomBgOptions((prev) => prev.filter((item) => item.id !== opt.id));
    if (imageBackdrop.type === 'image' && imageBackdrop.url === opt.url) {
      setImageBackdrop({ type: 'transparent' });
    }
  };

  const handleGeneratePromptBg = async (e) => {
    e.preventDefault();
    const prompt = bgPrompt.trim();
    if (!prompt || isGeneratingBg) return;

    bgAbortRef.current?.abort();
    const controller = new AbortController();
    bgAbortRef.current = controller;

    setIsGeneratingBg(true);
    setBgError(null);
    try {
      const { url } = await generateBackgroundImageWithGoogle({
        prompt,
        aspectRatio: cutoutAspectRef.current,
        signal: controller.signal,
      });
      bgObjectUrlsRef.current.push(url);
      const option = {
        id: `prompt-${Date.now()}`,
        url,
        label: prompt,
      };
      setCustomBgOptions((prev) => [option, ...prev].slice(0, 8));
      setImageBackdrop({ type: 'image', url, label: prompt });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setBgError(err?.message || 'Failed to generate background image.');
      }
    } finally {
      if (bgAbortRef.current === controller) {
        setIsGeneratingBg(false);
      }
    }
  };

  const handleCutoutLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.target;
    cutoutAspectRef.current = getNearestAspectLabel(naturalWidth, naturalHeight);
  };

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    processUrl(urlInputValue);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const isCustomHexActive =
    imageBackdrop.type === 'color' &&
    !PRESET_BG_COLORS.some(
      (preset) => preset.hex.toLowerCase() === imageBackdrop.color.toLowerCase()
    );

  return (
    <div className="bg-remover-page">
      {!sourceInfo ? (
        <section className="bgr-hero">
          <div className="bgr-hero-left">
            <div className="bgr-showcase-card">
              <div className="bgr-showcase-split">
                <div className="bgr-showcase-half bgr-showcase-original">
                  <img src={heroOriginalImg} alt="Original subject preview" />
                  <span className="bgr-split-tag">Original</span>
                </div>
                <div className="bgr-showcase-half bgr-showcase-cutout">
                  <img src={heroCutoutImg} alt="Clean cutout preview" />
                  <span className="bgr-split-tag bgr-split-tag-accent">Cutout</span>
                </div>
              </div>
            </div>

            <div className="bgr-brand-badge">
              <span className="bgr-badge-pill">Wit</span>
              <span>Instant transparent PNGs for photos &amp; products</span>
            </div>

            <h1 className="bgr-title">Background Remover</h1>
            <p className="bgr-subtitle">
              The cleanest cutout, from any image.
            </p>
            <p className="bgr-caption">
              Drop any image, paste from clipboard, or enter a public image URL.
            </p>
          </div>

          <div className="bgr-hero-right">
            <div
              className={`bgr-drop-card ${isDragging ? 'dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/bmp,image/avif,.png,.jpg,.jpeg,.webp"
                className="bgr-hidden-input"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processFile(file);
                }}
              />

              <Button
                variant="primary"
                size="lg"
                className="bgr-upload-cta"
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

              <p className="bgr-drop-helper">
                or drop a file, paste an image or{' '}
                <button
                  type="button"
                  className="bgr-inline-link"
                  onClick={() => setShowUrlInput((prev) => !prev)}
                >
                  a URL
                </button>
              </p>

              {showUrlInput && (
                <form className="bgr-url-form" onSubmit={handleUrlSubmit}>
                  <input
                    type="url"
                    className="bgr-url-input"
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

              <div className="bgr-samples-block">
                <p className="bgr-samples-heading">
                  No image? <span>Try an example ↓</span>
                </p>

                <div className="bgr-samples-grid">
                  {SAMPLE_IMAGES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      className="bgr-sample-thumb"
                      title={`Try ${sample.label}`}
                      onClick={() => processUrl(sample.url)}
                    >
                      <img src={sample.url} alt={sample.label} loading="lazy" />
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="bgr-error-banner" role="alert">
                  <span>{error}</span>
                  <button
                    type="button"
                    className="bgr-error-close"
                    onClick={() => setError(null)}
                    aria-label="Dismiss error"
                  >
                    ×
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="bgr-studio">
          <div className="bgr-studio-topbar">
            <div className="bgr-studio-meta">
              <span className="bgr-mode-badge">
                {bgModel === 'secondary' ? 'Alt Model Cutout' : 'Image Cutout'}
                {isUpscaled ? ' · 4× HD' : ''}
              </span>
              <label className="bgr-rename-field" title="Rename download file">
                <svg
                  className="bgr-rename-icon"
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
                  className="bgr-filename-input"
                  value={customFileName}
                  onChange={(e) => setCustomFileName(e.target.value)}
                  placeholder="Output file name"
                  aria-label="Output file name"
                />
                <span className="bgr-ext-chip">.png</span>
              </label>
            </div>

            <div className="bgr-studio-actions">
              <Button variant="secondary" size="md" onClick={handleReset}>
                New Image
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={() =>
                  runRemoval(
                    sourceInfo,
                    bgModel === 'primary' ? 'secondary' : 'primary'
                  )
                }
                disabled={isProcessing}
              >
                {bgModel === 'primary' ? 'Try Other Model' : 'Use Default Model'}
              </Button>
              {resultUrl && (
                <>
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={handleUpscaleCutout}
                    disabled={isProcessing || isUpscaled}
                  >
                    {isUpscaled ? 'Upscaled 4×' : 'Upscale 4×'}
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleDownload}
                    disabled={isDownloading}
                  >
                    {isDownloading ? 'Preparing...' : 'Download PNG'}
                  </Button>
                </>
              )}
            </div>
          </div>

          {error && (
            <div className="bgr-error-banner" role="alert">
              <span>{error}</span>
              <div className="bgr-error-actions">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => runRemoval(sourceInfo, bgModel)}
                >
                  Retry
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    runRemoval(
                      sourceInfo,
                      bgModel === 'primary' ? 'secondary' : 'primary'
                    )
                  }
                >
                  {bgModel === 'primary' ? 'Try Other Model' : 'Use Default Model'}
                </Button>
              </div>
            </div>
          )}

          {resultUrl && (
            <div className="bgr-backdrop-panel">
              <div className="bgr-backdrop-row">
                <span className="bgr-toolbar-label">Background:</span>
                <div className="bgr-backdrop-pills">
                  <button
                    type="button"
                    title="Transparent"
                    className={`bgr-backdrop-dot checker ${imageBackdrop.type === 'transparent' ? 'active' : ''
                      }`}
                    onClick={() => setImageBackdrop({ type: 'transparent' })}
                  />
                  {PRESET_BG_COLORS.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      title={bg.label}
                      className={`bgr-backdrop-dot ${imageBackdrop.type === 'color' &&
                        imageBackdrop.color.toLowerCase() === bg.hex.toLowerCase()
                        ? 'active'
                        : ''
                        }`}
                      style={{ backgroundColor: bg.hex }}
                      onClick={() => setImageBackdrop({ type: 'color', color: bg.hex })}
                    />
                  ))}

                  <label
                    className={`bgr-custom-color-btn ${isCustomHexActive ? 'active' : ''}`}
                    title="Pick custom color"
                  >
                    <input
                      type="color"
                      value={customBgColor}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomBgColor(val);
                        setImageBackdrop({ type: 'color', color: val });
                      }}
                      aria-label="Custom background color"
                    />
                    <span
                      className="bgr-custom-color-swatch"
                      style={
                        isCustomHexActive
                          ? { background: imageBackdrop.color }
                          : undefined
                      }
                    />
                    <span className="bgr-custom-color-text">
                      {isCustomHexActive ? imageBackdrop.color.toUpperCase() : 'Custom'}
                    </span>
                  </label>
                </div>

                <div className="bgr-backdrop-divider" />

                <input
                  ref={customBgInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/bmp,image/avif,.png,.jpg,.jpeg,.webp"
                  className="bgr-hidden-input"
                  onChange={handleCustomBgUpload}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  className="bgr-custom-img-btn"
                  onClick={() => customBgInputRef.current?.click()}
                >
                  + Custom Image
                </Button>

                {customBgOptions.length > 0 && (
                  <div className="bgr-custom-bg-list">
                    {customBgOptions.map((opt) => {
                      const isSelected =
                        imageBackdrop.type === 'image' && imageBackdrop.url === opt.url;
                      return (
                        <div
                          key={opt.id}
                          className={`bgr-bg-thumb-chip ${isSelected ? 'active' : ''}`}
                        >
                          <button
                            type="button"
                            className="bgr-bg-thumb-select"
                            title={opt.label}
                            onClick={() =>
                              setImageBackdrop({
                                type: 'image',
                                url: opt.url,
                                label: opt.label,
                              })
                            }
                          >
                            <img src={opt.url} alt={opt.label} />
                          </button>
                          <button
                            type="button"
                            className="bgr-bg-thumb-remove"
                            aria-label={`Remove ${opt.label}`}
                            onClick={() => handleRemoveCustomBgOption(opt)}
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {bgError && (
                <div className="bgr-inline-error" role="alert">
                  <span>{bgError}</span>
                  <button
                    type="button"
                    className="bgr-error-close"
                    onClick={() => setBgError(null)}
                    aria-label="Dismiss background error"
                  >
                    ×
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="bgr-compare-grid">
            <div className="bgr-media-panel bgr-original-panel">
              <div className="bgr-panel-header">Original</div>
              <div className="bgr-media-stage">
                <img src={sourceInfo.previewUrl} alt="Original uploaded image" />
              </div>
            </div>

            <div className="bgr-media-panel bgr-result-panel">
              <div className="bgr-panel-header">
                {imageBackdrop.type !== 'transparent'
                  ? 'Custom Background Preview'
                  : 'Background Removed'}
              </div>
              <div
                className={`bgr-media-stage ${
                  isProcessing || !resultUrl ? 'bgr-stage-placeholder' : ''
                } ${isProcessing || isGeneratingBg ? 'is-wave-active' : ''}`}
              >
                {isProcessing ? (
                  <>
                    <div className="bgr-wave-overlay bgr-wave-subtle" aria-hidden="true">
                      <span className="bgr-wave-sweep" />
                    </div>
                    <div className="bgr-loading-state">
                      <div className="bgr-wave-bars" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                        <span />
                        <span />
                      </div>
                      <p className="bgr-loading-text">{stageText || 'Removing background...'}</p>
                      <Button variant="secondary" size="sm" onClick={handleReset}>
                        Cancel
                      </Button>
                    </div>
                  </>
                ) : resultUrl ? (
                  <div
                    className={`bgr-composite-frame ${
                      imageBackdrop.type === 'transparent' ? 'checkerboard' : ''
                    }`}
                    style={
                      imageBackdrop.type === 'color'
                        ? { backgroundColor: imageBackdrop.color }
                        : undefined
                    }
                  >
                    {imageBackdrop.type === 'image' && imageBackdrop.url && (
                      <img
                        className="bgr-composite-bg"
                        src={imageBackdrop.url}
                        alt="Selected background"
                      />
                    )}
                    <img
                      className="bgr-composite-fg"
                      src={resultUrl}
                      alt="Removed background result"
                      onLoad={handleCutoutLoad}
                    />

                    {isGeneratingBg && (
                      <div className="bgr-wave-overlay" role="status" aria-live="polite">
                        <span className="bgr-wave-sweep" />
                        <span className="bgr-wave-sweep bgr-wave-sweep-secondary" />
                        <div className="bgr-wave-pill">
                          <div className="bgr-wave-bars" aria-hidden="true">
                            <span />
                            <span />
                            <span />
                            <span />
                            <span />
                          </div>
                          <span>Generating background...</span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bgr-empty-result">
                    {error ? 'Could not generate result.' : 'Waiting to start...'}
                  </div>
                )}
              </div>
            </div>
          </div>

          {resultUrl && (
            <div className="bgr-prompt-section">
              <div className="bgr-prompt-header">
                <div className="bgr-prompt-title-group">
                  <span>Generate a custom background by prompt</span>
                  {detectedSubject && !isSuggestingPrompts && (
                    <span className="bgr-subject-pill">{detectedSubject}</span>
                  )}
                  {isSuggestingPrompts && (
                    <span className="bgr-suggesting-status">
                      Generating prompt ideas...
                    </span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    loadAutoPrompts(sourceInfo.previewUrl, resultUrl, {
                      userHint: bgPrompt,
                      forceReplace: true,
                      bypassCache: true,
                    })
                  }
                  disabled={isSuggestingPrompts || isGeneratingBg}
                >
                  {isSuggestingPrompts ? 'Thinking...' : 'Auto Prompt'}
                </Button>
              </div>

              <form className="bgr-prompt-composer" onSubmit={handleGeneratePromptBg}>
                <textarea
                  rows={2}
                  className="bgr-prompt-textarea"
                  placeholder="Describe the background you want (e.g. modern sunlit marble desk, soft studio lighting)..."
                  value={bgPrompt}
                  onChange={(e) => setBgPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleGeneratePromptBg(e);
                    }
                  }}
                  disabled={isGeneratingBg}
                />

                <div className="bgr-prompt-footer">
                  <div className="bgr-prompt-suggestions">
                    {promptSuggestions.map((item) => {
                      const isSelected = bgPrompt.trim() === item.prompt.trim();
                      return (
                        <Button
                          key={item.label}
                          variant={isSelected ? 'primary' : 'secondary'}
                          size="sm"
                          onClick={() => setBgPrompt(item.prompt)}
                          disabled={isGeneratingBg}
                        >
                          {item.label}
                        </Button>
                      );
                    })}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    className="bgr-prompt-submit"
                    disabled={!bgPrompt.trim() || isGeneratingBg}
                    aria-label="Generate background from prompt"
                    icon={isGeneratingBg ? <span className="bgr-btn-spinner" /> : undefined}
                    iconRight={
                      !isGeneratingBg ? (
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <line x1="5" y1="12" x2="19" y2="12" />
                          <polyline points="12 5 19 12 12 19" />
                        </svg>
                      ) : undefined
                    }
                  >
                    {isGeneratingBg ? 'Generating...' : 'Generate BG'}
                  </Button>
                </div>
              </form>

              {bgError && (
                <div className="bgr-inline-error" role="alert">
                  <span>{bgError}</span>
                  <button
                    type="button"
                    className="bgr-error-close"
                    onClick={() => setBgError(null)}
                    aria-label="Dismiss background error"
                  >
                    ×
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
