import React, { useState, useRef, useEffect, useCallback } from 'react';
import Button from '../../components/Common/Button/Button';
import presetCampaignImg from './assets/preset-campaign.jpg';
import presetMultichannelImg from './assets/preset-multichannel.jpg';
import presetLayeredImg from './assets/preset-layered.jpg';
import presetCreativeImg from './assets/preset-creative.jpg';
import {
  fileToCompactReference,
  enhanceCreativeBrief,
  generateCreativeImage,
  downloadGeneratedImage,
} from './imgGenApi';
import { upscaleImage } from '../ImgUpscaler/upscaleApi';
import './ImgGenerator.css';

const ASPECT_OPTIONS = [
  { value: 'auto', label: 'Auto' },
  { value: '1:1', label: '1:1' },
  { value: '16:9', label: '16:9' },
  { value: '9:16', label: '9:16' },
  { value: '4:3', label: '4:3' },
  { value: '3:4', label: '3:4' },
];

const STYLE_OPTIONS = [
  { value: 'auto', label: 'Auto' },
  { value: 'photorealistic', label: 'Photorealistic' },
  { value: 'ad-creative', label: 'Ad Creative' },
  { value: 'product-studio', label: 'Product Studio' },
  { value: '3d-render', label: '3D Render' },
  { value: 'vector-art', label: 'Vector Art' },
];

const PRESET_WORKFLOWS = [
  {
    id: 'brief-to-campaign',
    title: 'Brief to campaign',
    desc: 'Create a complete, on-brand visual creative from a short product brief.',
    thumb: presetCampaignImg,
    aspectRatio: '16:9',
    style: 'ad-creative',
    prompt:
      'High-impact athletic running sneaker product campaign visual on dramatic dark rocky horizon at golden hour, crisp rim lighting, clean negative space for bold headline.',
  },
  {
    id: 'multi-channel',
    title: 'Multi channel adaptation',
    desc: 'Adapt an approved creative concept across square feed, story, and wide banners.',
    thumb: presetMultichannelImg,
    aspectRatio: '1:1',
    style: 'ad-creative',
    prompt:
      'Vibrant summer citrus beverage glasses splashing in ice droplets on a coral pink gradient backdrop, sunlit studio reflections, fresh lime and strawberry garnish.',
  },
  {
    id: 'layered-studio',
    title: 'Layered product studio',
    desc: 'Generate clean studio compositions framed for typography, badges, and callouts.',
    thumb: presetLayeredImg,
    aspectRatio: '4:3',
    style: 'product-studio',
    prompt:
      'Minimalist pastel lilac studio pedestal with matte insulated sport bottle surrounded by sculptural forms, soft diffused editorial lighting.',
  },
  {
    id: 'brief-to-creative',
    title: 'Brief to creative',
    desc: 'Describe your idea and get a production-ready studio visual tailored to your brief.',
    thumb: presetCreativeImg,
    aspectRatio: '16:9',
    style: 'photorealistic',
    prompt:
      'Close-up editorial portrait holding an amber luxury glass perfume bottle in dramatic sculpted studio shadows, crisp specular highlights, 85mm shallow depth of field.',
  },
];

export default function ImgGenerator() {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('auto');
  const [style, setStyle] = useState('auto');
  const [activeWorkflow, setActiveWorkflow] = useState('');

  const [reference, setReference] = useState(null);
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUpscaling, setIsUpscaling] = useState(false);
  const [upscaleStatus, setUpscaleStatus] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState(null);

  const [currentResult, setCurrentResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [downloadFormat, setDownloadFormat] = useState('png');
  const [customFilename, setCustomFilename] = useState('wit-creation');

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const menuRef = useRef(null);
  const recognitionRef = useRef(null);
  const abortRef = useRef(null);
  const resultSectionRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 68), 220)}px`;
  }, [prompt]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowModeMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      recognitionRef.current?.stop?.();
    };
  }, []);

  const handleReferenceFile = useCallback(async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPG, PNG, or WebP) as a reference.');
      return;
    }
    try {
      setError(null);
      const compact = await fileToCompactReference(file);
      setReference(compact);
    } catch (err) {
      setError(err?.message || 'Could not load reference image.');
    }
  }, []);

  const handleVoiceToggle = useCallback(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice input is not supported in this browser. Type your brief directly.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setPrompt((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    setError(null);
    setIsListening(true);
    rec.start();
  }, [isListening]);

  const handleEnhanceBrief = async () => {
    if (!prompt.trim() && !reference) {
      setError('Type a short idea or attach a reference image first so AI can enhance it.');
      return;
    }
    setIsEnhancing(true);
    setError(null);
    try {
      const res = await enhanceCreativeBrief({
        prompt: prompt.trim() || 'Create a studio product visual matching this reference.',
        style,
        aspectRatio,
        workflow: activeWorkflow,
        reference,
      });
      if (res?.enhancedPrompt) {
        setPrompt(res.enhancedPrompt);
      }
    } catch (err) {
      setError(err?.message || 'Could not enhance prompt.');
    } finally {
      setIsEnhancing(false);
    }
  };

  const runGeneration = useCallback(
    async ({
      nextPrompt = prompt,
      nextAspect = aspectRatio,
      nextStyle = style,
      nextWorkflow = activeWorkflow,
      bypassCache = false,
      seed,
    } = {}) => {
      const cleanPrompt = nextPrompt.trim();
      if (!cleanPrompt && !reference) {
        setError('Describe what you want to create or upload a reference image.');
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsGenerating(true);
      setError(null);
      setShowModeMenu(false);

      setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);

      try {
        const result = await generateCreativeImage({
          prompt: cleanPrompt,
          aspectRatio: nextAspect,
          style: nextStyle,
          workflow: nextWorkflow,
          reference,
          seed,
          bypassCache,
          signal: controller.signal,
        });

        const entry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ...result,
          originalPrompt: cleanPrompt,
          style: nextStyle,
        };

        setCurrentResult(entry);
        setHistory((prev) => [entry, ...prev.filter((item) => item.imageUrl !== entry.imageUrl)].slice(0, 8));
        const slug = (result.title || 'wit-creation')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
        setCustomFilename(slug || 'wit-creation');
        setDownloadFormat('png');
      } catch (err) {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'Failed to generate image. Please try again.');
        }
      } finally {
        setIsGenerating(false);
      }
    },
    [activeWorkflow, aspectRatio, prompt, reference, style]
  );

  const handleSelectPreset = (preset) => {
    setPrompt(preset.prompt);
    setAspectRatio(preset.aspectRatio);
    setStyle(preset.style);
    setActiveWorkflow(preset.title);
    setError(null);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating && !isUpscaling && (prompt.trim() || reference)) {
        runGeneration();
      }
    }
  };

  const handleUpscaleResult = useCallback(async () => {
    if (!currentResult || isGenerating || isUpscaling || currentResult.isUpscaled) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsUpscaling(true);
    setUpscaleStatus('Preparing 4× AI upscale...');
    setError(null);

    try {
      const targetFormat = downloadFormat === 'svg' ? 'png' : downloadFormat;
      const upscaled = await upscaleImage({
        source: {
          previewUrl: currentResult.imageUrl,
          name: `${customFilename || 'wit-creation'}.png`,
        },
        scale: 4,
        enhance: false,
        format: targetFormat,
        onStatus: (msg) => setUpscaleStatus(msg),
        signal: controller.signal,
      });

      const nextEntry = {
        ...currentResult,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        imageUrl: upscaled.url,
        width: upscaled.upscaledWidth,
        height: upscaled.upscaledHeight,
        svgMarkup: null,
        isUpscaled: true,
        model: `${currentResult.model || 'Flux'} · 4× Upscaled`,
      };

      setCurrentResult(nextEntry);
      setHistory((prev) => [nextEntry, ...prev].slice(0, 8));
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || 'Upscaling failed. Please try again.');
      }
    } finally {
      setIsUpscaling(false);
      setUpscaleStatus('');
    }
  }, [currentResult, customFilename, downloadFormat, isGenerating, isUpscaling]);

  const modeLabel =
    aspectRatio === 'auto' && style === 'auto'
      ? 'Auto'
      : [
          aspectRatio !== 'auto' ? aspectRatio : null,
          style !== 'auto' ? STYLE_OPTIONS.find((s) => s.value === style)?.label : null,
        ]
          .filter(Boolean)
          .join(' · ');

  const canSubmit = Boolean(prompt.trim() || reference) && !isGenerating && !isUpscaling;

  return (
    <div className="igen-page">
      <div className="igen-ambient-glow" aria-hidden="true" />

      <div className="igen-shell">
        <header className="igen-hero">
          <h1 className="igen-hero-title">What would you like to create today?</h1>
        </header>

        <section
          className={`igen-composer ${isDragging ? 'is-dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleReferenceFile(file);
          }}
        >
          {reference && (
            <div className="igen-ref-bar">
              <div className="igen-ref-chip">
                <img src={reference.previewUrl} alt={reference.name} />
                <span>{reference.name}</span>
                <button
                  type="button"
                  className="igen-ref-remove"
                  onClick={() => setReference(null)}
                  title="Remove reference image"
                  aria-label="Remove reference image"
                >
                  ×
                </button>
              </div>
              {activeWorkflow && (
                <span className="igen-workflow-tag">Workflow: {activeWorkflow}</span>
              )}
            </div>
          )}

          {!reference && activeWorkflow && (
            <div className="igen-ref-bar">
              <span className="igen-workflow-tag">
                Workflow: {activeWorkflow}
                <button
                  type="button"
                  onClick={() => setActiveWorkflow('')}
                  aria-label="Clear workflow"
                >
                  ×
                </button>
              </span>
            </div>
          )}

          <textarea
            ref={textareaRef}
            className="igen-prompt-input"
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Start with a brief, a product, or a reference image."
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            className="igen-hidden-file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleReferenceFile(file);
              e.target.value = '';
            }}
          />

          <div className="igen-composer-bar">
            <div className="igen-bar-left">
              <button
                type="button"
                className="igen-ref-upload-btn"
                onClick={() => fileInputRef.current?.click()}
                title="Attach reference image"
                aria-label="Attach reference image"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
              </button>

              <div className="igen-mode-dropdown" ref={menuRef}>
                <button
                  type="button"
                  className={`igen-mode-trigger ${showModeMenu ? 'is-open' : ''}`}
                  onClick={() => setShowModeMenu((v) => !v)}
                >
                  <span>{modeLabel}</span>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {showModeMenu && (
                  <div className="igen-mode-popover">
                    <div className="igen-popover-group">
                      <span className="igen-popover-label">Aspect Ratio</span>
                      <div className="igen-popover-grid">
                        {ASPECT_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            className={`igen-popover-opt ${aspectRatio === opt.value ? 'is-active' : ''}`}
                            onClick={() => setAspectRatio(opt.value)}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="igen-popover-group">
                      <span className="igen-popover-label">Visual Style</span>
                      <div className="igen-popover-list">
                        {STYLE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            className={`igen-popover-opt ${style === opt.value ? 'is-active' : ''}`}
                            onClick={() => setStyle(opt.value)}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="igen-bar-right">
              <button
                type="button"
                className="igen-enhance-btn"
                onClick={handleEnhanceBrief}
                disabled={isEnhancing || isGenerating || isUpscaling}
                title="Expand brief with AI"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z" />
                  <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
                </svg>
                <span>{isEnhancing ? 'Refining...' : 'Enhance'}</span>
              </button>

              <button
                type="button"
                className={`igen-mic-btn ${isListening ? 'is-listening' : ''}`}
                onClick={handleVoiceToggle}
                title={isListening ? 'Stop voice dictation' : 'Voice prompt'}
                aria-label="Voice prompt"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                </svg>
              </button>

              <button
                type="button"
                className={`igen-submit-btn ${canSubmit ? 'is-ready' : ''}`}
                onClick={() => runGeneration()}
                disabled={!canSubmit}
                title="Generate Image"
                aria-label="Generate Image"
              >
                {isGenerating ? (
                  <span className="igen-spinner" />
                ) : (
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
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </section>

        {error && (
          <div className="igen-error-banner" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
              ×
            </button>
          </div>
        )}

        {(isGenerating || isUpscaling || currentResult) && (
          <section className="igen-studio-section" ref={resultSectionRef}>
            <div className="igen-studio-grid">
              <div className="igen-preview-stage">
                {isGenerating || isUpscaling ? (
                  <div
                    className="igen-wave-skeleton"
                    style={{
                      aspectRatio:
                        aspectRatio === 'auto' ? '1 / 1' : aspectRatio.replace(':', ' / '),
                    }}
                  >
                    <div className="igen-wave-glow" />
                    <div className="igen-wave-bars">
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                    <p>{isUpscaling ? upscaleStatus || 'Upscaling 4×...' : 'Generating studio visual...'}</p>
                  </div>
                ) : (
                  currentResult && (
                    <div className="igen-image-frame">
                      <img src={currentResult.imageUrl} alt={currentResult.title} />
                    </div>
                  )
                )}
              </div>

              {currentResult && !isGenerating && !isUpscaling && (
                <div className="igen-result-meta">
                  <div className="igen-meta-header">
                    <div>
                      <div className="igen-meta-badges">
                        <span className="igen-meta-badge">
                          {currentResult.aspectRatio} · {currentResult.width}×{currentResult.height}
                        </span>
                        <span className="igen-model-badge">
                          {currentResult.model || 'Flux'}
                        </span>
                      </div>
                      <h2>{currentResult.title}</h2>
                    </div>
                  </div>

                  <div className="igen-quick-adapt">
                    <span className="igen-adapt-label">Adapt ratio:</span>
                    {['1:1', '16:9', '9:16'].map((ratio) => (
                      <Button
                        key={ratio}
                        variant={currentResult.aspectRatio === ratio ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => {
                          setAspectRatio(ratio);
                          runGeneration({
                            nextPrompt: currentResult.originalPrompt || prompt,
                            nextAspect: ratio,
                          });
                        }}
                      >
                        {ratio}
                      </Button>
                    ))}
                  </div>

                  <div className="igen-export-box">
                    <div className="igen-export-row">
                      <input
                        type="text"
                        className="igen-filename-input"
                        value={customFilename}
                        onChange={(e) => setCustomFilename(e.target.value)}
                        placeholder="File name"
                      />
                      <select
                        className="igen-format-select"
                        value={downloadFormat}
                        onChange={(e) => setDownloadFormat(e.target.value)}
                      >
                        <option value="png">PNG</option>
                        <option value="webp">WebP</option>
                        <option value="jpg">JPG</option>
                        {currentResult.svgMarkup && <option value="svg">SVG</option>}
                      </select>
                    </div>

                    <div className="igen-action-buttons">
                      <Button
                        variant="primary"
                        size="md"
                        fullWidth
                        onClick={() =>
                          downloadGeneratedImage({
                            imageUrl: currentResult.imageUrl,
                            svgMarkup: currentResult.svgMarkup,
                            format: downloadFormat,
                            filename: customFilename,
                          })
                        }
                      >
                        Download {downloadFormat.toUpperCase()}
                      </Button>
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={handleUpscaleResult}
                        disabled={currentResult.isUpscaled}
                      >
                        {currentResult.isUpscaled ? 'Upscaled 4×' : 'Upscale 4×'}
                      </Button>
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() =>
                          runGeneration({
                            bypassCache: true,
                            seed: Math.floor(Math.random() * 999999),
                          })
                        }
                      >
                        Regenerate
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {history.length > 1 && (
              <div className="igen-history-strip">
                <span className="igen-history-label">Recent creations</span>
                <div className="igen-history-list">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`igen-history-item ${currentResult?.id === item.id ? 'is-active' : ''}`}
                      onClick={() => setCurrentResult(item)}
                      title={item.title}
                    >
                      <img src={item.imageUrl} alt={item.title} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <section className="igen-presets-section">
          <p className="igen-presets-label">Or start from a preset workflow</p>
          <div className="igen-presets-grid">
            {PRESET_WORKFLOWS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`igen-preset-card ${activeWorkflow === preset.title ? 'is-selected' : ''}`}
                onClick={() => handleSelectPreset(preset)}
              >
                <div className="igen-thumb">
                  <img src={preset.thumb} alt={preset.title} loading="lazy" />
                </div>
                <div className="igen-preset-body">
                  <h3>{preset.title}</h3>
                  <p>{preset.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
