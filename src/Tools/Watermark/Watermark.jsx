import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import {
  drawWatermarkOnCanvas,
  renderPdfPagePreview,
  exportWatermarkedImageBlob,
  exportWatermarkedPdfBlob,
} from './watermarkEngine';
import './Watermark.css';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

const POSITION_PRESETS = [
  { id: 'tl', label: 'TL', x: 15, y: 15 },
  { id: 'tc', label: 'TC', x: 50, y: 15 },
  { id: 'tr', label: 'TR', x: 85, y: 15 },
  { id: 'ml', label: 'ML', x: 15, y: 50 },
  { id: 'mc', label: 'Center', x: 50, y: 50 },
  { id: 'mr', label: 'MR', x: 85, y: 50 },
  { id: 'bl', label: 'BL', x: 15, y: 85 },
  { id: 'bc', label: 'BC', x: 50, y: 85 },
  { id: 'br', label: 'BR', x: 85, y: 85 },
];

const ANGLE_OPTIONS = [-90, -60, -45, -35, -30, -15, 0, 15, 30, 45, 60, 90, 180];
const COLOR_PRESETS = ['#000000', '#FFFFFF', '#EB241E', '#0F172A', '#64748B'];

const IMAGE_OUTPUT_FORMATS = [
  { mime: 'image/png', ext: 'png', label: 'PNG' },
  { mime: 'image/jpeg', ext: 'jpg', label: 'JPG' },
  { mime: 'image/webp', ext: 'webp', label: 'WebP' },
];

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function getDefaultOutputBase(name) {
  const base = (name || 'file').replace(/\.[^/.]+$/, '').trim();
  return `${base || 'file'}-watermarked`;
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = src;
  });
}

export default function Watermark() {
  const [activeTab, setActiveTab] = useState('image'); // 'image' | 'pdf'
  const [file, setFile] = useState(null);
  const [outputName, setOutputName] = useState('file-watermarked');
  const [outputMime, setOutputMime] = useState('image/png');
  const [fileDims, setFileDims] = useState({ w: 0, h: 0 });
  const [previewScale, setPreviewScale] = useState(1);

  // PDF state
  const [pdfBuffer, setPdfBuffer] = useState(null);
  const [pdfPageCount, setPdfPageCount] = useState(0);
  const [previewPage, setPreviewPage] = useState(1);
  const [pdfApplyScope, setPdfApplyScope] = useState('all'); // 'all' | 'current'

  // Watermark options
  const [wmType, setWmType] = useState('text'); // 'text' | 'image'
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmImage, setWmImage] = useState(null);
  const [wmLogoPreview, setWmLogoPreview] = useState(null);
  const [layout, setLayout] = useState('single'); // 'single' | 'tile'
  const [x, setX] = useState(50);
  const [y, setY] = useState(50);
  const [opacity, setOpacity] = useState(0.45);
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(-35);
  const [color, setColor] = useState('#0F172A');
  const [fontSize, setFontSize] = useState(48);
  const [gapX, setGapX] = useState(160);
  const [gapY, setGapY] = useState(160);
  const [font, setFont] = useState('Helvetica');

  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  const canvasRef = useRef(null);
  const bgImgRef = useRef(null);
  const pdfProxyRef = useRef(null);
  const previewUrlRef = useRef(null);
  const logoUrlRef = useRef(null);
  const isDraggingRef = useRef(false);

  const revokePreviewUrl = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  }, []);

  const revokeLogoUrl = useCallback(() => {
    if (logoUrlRef.current) {
      URL.revokeObjectURL(logoUrlRef.current);
      logoUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokePreviewUrl();
      revokeLogoUrl();
      pdfProxyRef.current?.destroy?.();
    };
  }, [revokePreviewUrl, revokeLogoUrl]);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const bgImg = bgImgRef.current;
    if (!canvas || !bgImg) return;

    const targetW = Math.max(1, Math.round((bgImg.naturalWidth || bgImg.width) * previewScale));
    const targetH = Math.max(1, Math.round((bgImg.naturalHeight || bgImg.height) * previewScale));
    const safeCanvasScale =
      activeTab === 'pdf'
        ? previewScale
        : Math.min(1, 1100 / Math.max(bgImg.naturalWidth || 1, bgImg.naturalHeight || 1));

    if (activeTab === 'image') {
      canvas.width = Math.max(1, Math.round((bgImg.naturalWidth || bgImg.width) * safeCanvasScale));
      canvas.height = Math.max(1, Math.round((bgImg.naturalHeight || bgImg.height) * safeCanvasScale));
    } else {
      canvas.width = Math.max(1, bgImg.naturalWidth || bgImg.width || targetW);
      canvas.height = Math.max(1, bgImg.naturalHeight || bgImg.height || targetH);
    }

    drawWatermarkOnCanvas(canvas, bgImg, {
      wmType,
      wmText,
      wmImage,
      layout,
      x,
      y,
      opacity,
      scale,
      rotation,
      color,
      fontSize,
      gapX,
      gapY,
      font,
      baseScale: safeCanvasScale,
    });
  }, [
    activeTab,
    previewScale,
    wmType,
    wmText,
    wmImage,
    layout,
    x,
    y,
    opacity,
    scale,
    rotation,
    color,
    fontSize,
    gapX,
    gapY,
    font,
  ]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas, file, previewPage, isLoadingFile]);

  const loadPdfPage = async (pdfProxy, pageNum) => {
    const rendered = await renderPdfPagePreview(pdfProxy, pageNum, 1.5);
    const img = await loadImageElement(rendered.dataUrl);
    bgImgRef.current = img;
    setFileDims({
      w: Math.round(rendered.pdfWidth),
      h: Math.round(rendered.pdfHeight),
    });
    setPreviewScale(rendered.previewScale);
  };

  const handleUpload = async (selectedFile) => {
    if (!selectedFile) return;

    const isPdf =
      selectedFile.type === 'application/pdf' || /\.pdf$/i.test(selectedFile.name || '');
    const isImg =
      selectedFile.type?.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(selectedFile.name || '');

    if (!isPdf && !isImg) {
      setError('Unsupported file format. Please upload a JPG, PNG, WebP image or a PDF document.');
      return;
    }

    setError('');
    setStatusMessage('');
    setIsLoadingFile(true);
    revokePreviewUrl();
    pdfProxyRef.current?.destroy?.();
    pdfProxyRef.current = null;
    bgImgRef.current = null;

    const targetMode = isPdf ? 'pdf' : 'image';
    setActiveTab(targetMode);
    setFile(selectedFile);
    setOutputName(getDefaultOutputBase(selectedFile.name));

    try {
      if (targetMode === 'image') {
        if (selectedFile.type === 'image/jpeg') setOutputMime('image/jpeg');
        else if (selectedFile.type === 'image/webp') setOutputMime('image/webp');
        else setOutputMime('image/png');

        const url = URL.createObjectURL(selectedFile);
        previewUrlRef.current = url;
        const img = await loadImageElement(url);
        bgImgRef.current = img;

        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        setFileDims({ w: natW, h: natH });
        setPreviewScale(1);

        // Scale initial font size and spacing proportionally to image dimensions
        const minSide = Math.min(natW, natH);
        setFontSize(Math.max(20, Math.min(180, Math.round(minSide * 0.08))));
        const smartGap = Math.max(80, Math.min(500, Math.round(minSide * 0.25)));
        setGapX(smartGap);
        setGapY(smartGap);
      } else {
        const buffer = await selectedFile.arrayBuffer();
        const pdfProxy = await pdfjsLib.getDocument({ data: buffer.slice(0) }).promise;
        pdfProxyRef.current = pdfProxy;

        setPdfBuffer(buffer);
        setPdfPageCount(pdfProxy.numPages);
        setPreviewPage(1);
        setPdfApplyScope('all');

        await loadPdfPage(pdfProxy, 1);

        const page = await pdfProxy.getPage(1);
        const vp = page.getViewport({ scale: 1 });
        const minSide = Math.min(vp.width, vp.height);
        setFontSize(Math.max(24, Math.min(96, Math.round(minSide * 0.075))));
        setGapX(160);
        setGapY(160);
      }
    } catch (err) {
      setError(
        err?.name === 'PasswordException'
          ? 'This PDF is password-protected. Unlock it in PDF Lock & Unlock first.'
          : err?.message || 'Failed to load file for watermarking.'
      );
      setFile(null);
    } finally {
      setIsLoadingFile(false);
    }
  };

  const handlePageSwitch = async (nextPage) => {
    if (!pdfProxyRef.current || nextPage < 1 || nextPage > pdfPageCount) return;
    setIsLoadingFile(true);
    setError('');
    try {
      setPreviewPage(nextPage);
      await loadPdfPage(pdfProxyRef.current, nextPage);
    } catch (err) {
      setError(err?.message || 'Could not render PDF page preview.');
    } finally {
      setIsLoadingFile(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setError('');
    try {
      revokeLogoUrl();
      const url = URL.createObjectURL(selected);
      logoUrlRef.current = url;
      const img = await loadImageElement(url);
      setWmImage(img);
      setWmLogoPreview(url);
    } catch {
      setError('Could not read the selected logo image.');
    }
  };

  const updatePositionFromPointer = (clientX, clientY) => {
    if (layout !== 'single' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nextX = Math.round(Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)));
    const nextY = Math.round(Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100)));
    setX(nextX);
    setY(nextY);
  };

  const handleCanvasPointerDown = (e) => {
    if (layout !== 'single') return;
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updatePositionFromPointer(e.clientX, e.clientY);
  };

  const handleCanvasPointerMove = (e) => {
    if (!isDraggingRef.current || layout !== 'single') return;
    updatePositionFromPointer(e.clientX, e.clientY);
  };

  const handleCanvasPointerUp = (e) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const triggerDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDownload = async () => {
    if (!file) return;
    if (wmType === 'text' && !wmText.trim()) {
      setError('Enter watermark text before downloading.');
      return;
    }
    if (wmType === 'image' && !wmImage) {
      setError('Upload a logo image before downloading.');
      return;
    }

    setIsProcessing(true);
    setError('');
    setStatusMessage('');

    const safeBase = (outputName || 'watermarked').trim() || 'watermarked';
    const wmOptions = {
      wmType,
      wmText,
      wmImage,
      layout,
      x,
      y,
      opacity,
      scale,
      rotation,
      color,
      fontSize,
      gapX,
      gapY,
      font,
    };

    try {
      if (activeTab === 'image') {
        if (!bgImgRef.current) throw new Error('Image is still loading.');
        const blob = await exportWatermarkedImageBlob(bgImgRef.current, wmOptions, outputMime);
        const fmt = IMAGE_OUTPUT_FORMATS.find((f) => f.mime === outputMime) || IMAGE_OUTPUT_FORMATS[0];
        triggerDownload(blob, `${safeBase}.${fmt.ext}`);
        setStatusMessage(`Downloaded ${safeBase}.${fmt.ext} (${formatBytes(blob.size)})`);
      } else {
        if (!pdfBuffer) throw new Error('PDF is still loading.');
        const blob = await exportWatermarkedPdfBlob(pdfBuffer, {
          ...wmOptions,
          targetPageIndex: pdfApplyScope === 'current' ? previewPage - 1 : null,
        });
        triggerDownload(blob, `${safeBase}.pdf`);
        setStatusMessage(
          `Downloaded ${safeBase}.pdf (${pdfApplyScope === 'current' ? `page ${previewPage}` : `all ${pdfPageCount} pages`} · ${formatBytes(blob.size)})`
        );
      }
    } catch (err) {
      setError(
        err?.message?.includes('encrypted')
          ? 'This PDF is encrypted. Unlock it in PDF Lock & Unlock before watermarking.'
          : err?.message || 'Failed to export watermarked file.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    revokePreviewUrl();
    pdfProxyRef.current?.destroy?.();
    pdfProxyRef.current = null;
    bgImgRef.current = null;
    setFile(null);
    setPdfBuffer(null);
    setPdfPageCount(0);
    setPreviewPage(1);
    setFileDims({ w: 0, h: 0 });
    setStatusMessage('');
    setError('');
  };

  const activeExt =
    activeTab === 'pdf'
      ? 'pdf'
      : (IMAGE_OUTPUT_FORMATS.find((f) => f.mime === outputMime) || IMAGE_OUTPUT_FORMATS[0]).ext;

  const isMissingWatermark =
    (wmType === 'text' && !wmText.trim()) || (wmType === 'image' && !wmImage);

  return (
    <div className="tool-container wm-page">
      <div className="tool-header-card">
        <h2>Watermark Tool</h2>
        <p>Protect images and PDFs with custom text or logo watermarks locally in your browser</p>
      </div>

      {!file ? (
        <div className="wm-upload-wrap">
          <div className="wm-mode-bar" role="tablist" aria-label="Watermark file type">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'image'}
              className={`wm-mode-tab ${activeTab === 'image' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('image');
                setError('');
              }}
            >
              Image Watermark
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pdf'}
              className={`wm-mode-tab ${activeTab === 'pdf' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('pdf');
                setError('');
              }}
            >
              PDF Watermark
            </button>
          </div>

          {error && (
            <div className="wm-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}

          <Upload
            id="wm-upload"
            accept="image/*,.pdf,application/pdf"
            onUpload={handleUpload}
            title={`Upload ${activeTab === 'image' ? 'Image' : 'PDF'} to Watermark`}
            subtitle="Supports JPG, PNG, WebP images and PDF documents"
            limitText="100% browser-side · Single or tiled text & logo watermarks"
          />
        </div>
      ) : (
        <section className="wm-workspace">
          <div className="wm-topbar">
            <div className="wm-file-meta">
              <span className="wm-badge">
                {activeTab === 'pdf' ? 'PDF' : 'IMAGE'}
                {fileDims.w > 0
                  ? activeTab === 'pdf'
                    ? ` · ${fileDims.w} × ${fileDims.h} pt`
                    : ` · ${fileDims.w} × ${fileDims.h} px`
                  : ''}
                {activeTab === 'pdf' && pdfPageCount > 0
                  ? ` · ${pdfPageCount} ${pdfPageCount === 1 ? 'page' : 'pages'}`
                  : ''}
                {` · ${formatBytes(file.size)}`}
              </span>

              <label className="wm-rename-field" title="Output file name">
                <input
                  type="text"
                  className="wm-filename-input"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  placeholder="Output file name"
                  aria-label="Output file name"
                />
                <span className="wm-ext-chip">.{activeExt}</span>
              </label>
            </div>

            <div className="wm-top-actions">
              <Button variant="secondary" size="md" onClick={handleReset}>
                New File
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleDownload}
                disabled={isProcessing || isLoadingFile || isMissingWatermark}
              >
                {isProcessing ? 'Exporting...' : `Download .${activeExt.toUpperCase()}`}
              </Button>
            </div>
          </div>

          {error && (
            <div className="wm-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}

          {statusMessage && (
            <div className="wm-success-banner" role="status">
              {statusMessage}
            </div>
          )}

          <div className="wm-studio-grid">
            {/* Left Column: Live Interactive Canvas Preview */}
            <div className="wm-preview-col">
              <div className="wm-col-head">
                <span className="wm-col-label">
                  {layout === 'single' ? 'Live Preview (Drag to Position)' : 'Live Tiled Preview'}
                </span>

                {activeTab === 'pdf' && pdfPageCount > 1 && (
                  <div className="wm-page-nav">
                    <button
                      type="button"
                      className="wm-mini-btn"
                      onClick={() => handlePageSwitch(previewPage - 1)}
                      disabled={previewPage <= 1 || isLoadingFile}
                    >
                      Prev
                    </button>
                    <span className="wm-page-ind">
                      Page {previewPage} / {pdfPageCount}
                    </span>
                    <button
                      type="button"
                      className="wm-mini-btn"
                      onClick={() => handlePageSwitch(previewPage + 1)}
                      disabled={previewPage >= pdfPageCount || isLoadingFile}
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>

              <div className="wm-canvas-stage">
                <canvas
                  ref={canvasRef}
                  className={`wm-preview-canvas ${layout === 'single' ? 'is-draggable' : ''}`}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                />
              </div>

              {layout === 'single' && (
                <div className="wm-quick-pos">
                  <span className="wm-sub-label">Quick Position</span>
                  <div className="wm-pos-grid">
                    {POSITION_PRESETS.map((pos) => {
                      const active = Math.abs(x - pos.x) <= 2 && Math.abs(y - pos.y) <= 2;
                      return (
                        <button
                          key={pos.id}
                          type="button"
                          className={`wm-mini-btn ${active ? 'active' : ''}`}
                          onClick={() => {
                            setX(pos.x);
                            setY(pos.y);
                          }}
                        >
                          {pos.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Watermark Settings */}
            <div className="wm-controls-col">
              <div className="wm-seg-row">
                <div className="wm-control-block">
                  <span className="wm-field-label">Watermark Type</span>
                  <div className="wm-seg-group">
                    <button
                      type="button"
                      className={`wm-seg-btn ${wmType === 'text' ? 'active' : ''}`}
                      onClick={() => setWmType('text')}
                    >
                      Text
                    </button>
                    <button
                      type="button"
                      className={`wm-seg-btn ${wmType === 'image' ? 'active' : ''}`}
                      onClick={() => setWmType('image')}
                    >
                      Logo Image
                    </button>
                  </div>
                </div>

                <div className="wm-control-block">
                  <span className="wm-field-label">Layout</span>
                  <div className="wm-seg-group">
                    <button
                      type="button"
                      className={`wm-seg-btn ${layout === 'single' ? 'active' : ''}`}
                      onClick={() => setLayout('single')}
                    >
                      Single
                    </button>
                    <button
                      type="button"
                      className={`wm-seg-btn ${layout === 'tile' ? 'active' : ''}`}
                      onClick={() => setLayout('tile')}
                    >
                      Tile Grid
                    </button>
                  </div>
                </div>
              </div>

              {wmType === 'text' ? (
                <div className="wm-control-block">
                  <label htmlFor="wm-text-input" className="wm-field-label">
                    Watermark Text
                  </label>
                  <input
                    id="wm-text-input"
                    type="text"
                    className="input-field wm-input"
                    value={wmText}
                    onChange={(e) => setWmText(e.target.value)}
                    placeholder="e.g. CONFIDENTIAL or © Your Brand"
                  />
                </div>
              ) : (
                <div className="wm-control-block">
                  <span className="wm-field-label">Logo Image (PNG, JPG, WebP, SVG)</span>
                  <div className="wm-logo-picker">
                    {wmLogoPreview && (
                      <img src={wmLogoPreview} alt="Logo watermark" className="wm-logo-thumb" />
                    )}
                    <label htmlFor="wm-logo-upload" className="wm-upload-label">
                      {wmImage ? 'Change Logo Image' : 'Choose Logo Image'}
                    </label>
                    <input
                      id="wm-logo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      hidden
                    />
                  </div>
                </div>
              )}

              <div className="wm-props-grid">
                {layout === 'single' ? (
                  <>
                    <div className="wm-control-block">
                      <label htmlFor="wm-x" className="wm-field-label">
                        Position X (%)
                      </label>
                      <input
                        id="wm-x"
                        type="number"
                        min="0"
                        max="100"
                        className="input-field wm-input"
                        value={x}
                        onChange={(e) =>
                          setX(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                        }
                      />
                    </div>
                    <div className="wm-control-block">
                      <label htmlFor="wm-y" className="wm-field-label">
                        Position Y (%)
                      </label>
                      <input
                        id="wm-y"
                        type="number"
                        min="0"
                        max="100"
                        className="input-field wm-input"
                        value={y}
                        onChange={(e) =>
                          setY(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                        }
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="wm-control-block">
                      <label htmlFor="wm-gapx" className="wm-field-label">
                        Horizontal Gap (px)
                      </label>
                      <input
                        id="wm-gapx"
                        type="number"
                        min="20"
                        max="1200"
                        className="input-field wm-input"
                        value={gapX}
                        onChange={(e) => setGapX(Math.max(20, Number(e.target.value) || 20))}
                      />
                    </div>
                    <div className="wm-control-block">
                      <label htmlFor="wm-gapy" className="wm-field-label">
                        Vertical Gap (px)
                      </label>
                      <input
                        id="wm-gapy"
                        type="number"
                        min="20"
                        max="1200"
                        className="input-field wm-input"
                        value={gapY}
                        onChange={(e) => setGapY(Math.max(20, Number(e.target.value) || 20))}
                      />
                    </div>
                  </>
                )}

                <div className="wm-control-block">
                  <label htmlFor="wm-opacity" className="wm-field-label">
                    Opacity (%)
                  </label>
                  <input
                    id="wm-opacity"
                    type="number"
                    min="1"
                    max="100"
                    className="input-field wm-input"
                    value={Math.round(opacity * 100)}
                    onChange={(e) => {
                      const pct = Math.max(1, Math.min(100, Number(e.target.value) || 1));
                      setOpacity(pct / 100);
                    }}
                  />
                </div>

                <div className="wm-control-block">
                  <label htmlFor="wm-scale" className="wm-field-label">
                    Scale (×)
                  </label>
                  <input
                    id="wm-scale"
                    type="number"
                    min="0.1"
                    max="5"
                    step="0.1"
                    className="input-field wm-input"
                    value={scale}
                    onChange={(e) =>
                      setScale(Math.max(0.1, Math.min(5, Number(e.target.value) || 0.1)))
                    }
                  />
                </div>

                <div className="wm-control-block">
                  <label htmlFor="wm-angle-select" className="wm-field-label">
                    Angle Preset
                  </label>
                  <select
                    id="wm-angle-select"
                    className="input-field wm-input"
                    value={ANGLE_OPTIONS.includes(rotation) ? String(rotation) : 'custom'}
                    onChange={(e) => {
                      if (e.target.value !== 'custom') {
                        setRotation(Number(e.target.value));
                      }
                    }}
                  >
                    {ANGLE_OPTIONS.map((deg) => (
                      <option key={deg} value={String(deg)}>
                        {deg}°{deg === 0 ? ' (Horizontal)' : deg === -35 || deg === -45 ? ' (Diagonal)' : ''}
                      </option>
                    ))}
                    {!ANGLE_OPTIONS.includes(rotation) && (
                      <option value="custom">Custom ({rotation}°)</option>
                    )}
                  </select>
                </div>

                <div className="wm-control-block">
                  <label htmlFor="wm-rotation" className="wm-field-label">
                    Angle Value (°)
                  </label>
                  <input
                    id="wm-rotation"
                    type="number"
                    min="-180"
                    max="180"
                    className="input-field wm-input"
                    value={rotation}
                    onChange={(e) =>
                      setRotation(Math.max(-180, Math.min(180, Number(e.target.value) || 0)))
                    }
                  />
                </div>
              </div>

              {wmType === 'text' && (
                <div className="wm-props-grid">
                  <div className="wm-control-block">
                    <label htmlFor="wm-color" className="wm-field-label">
                      Text Color
                    </label>
                    <div className="wm-color-row">
                      <input
                        id="wm-color"
                        type="color"
                        className="wm-color-input"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                      />
                      <div className="wm-swatches">
                        {COLOR_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            className={`wm-swatch-btn ${color.toUpperCase() === hex ? 'active' : ''}`}
                            style={{ backgroundColor: hex }}
                            onClick={() => setColor(hex)}
                            aria-label={`Color ${hex}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="wm-control-block">
                    <label htmlFor="wm-fontsize" className="wm-field-label">
                      Font Size
                    </label>
                    <input
                      id="wm-fontsize"
                      type="number"
                      min="8"
                      max="300"
                      className="input-field wm-input"
                      value={fontSize}
                      onChange={(e) => setFontSize(Math.max(8, Number(e.target.value) || 8))}
                    />
                  </div>

                  <div className="wm-control-block wm-span-2">
                    <label htmlFor="wm-font" className="wm-field-label">
                      Font Family
                    </label>
                    <select
                      id="wm-font"
                      className="input-field wm-input"
                      value={font}
                      onChange={(e) => setFont(e.target.value)}
                    >
                      <option value="Helvetica">Helvetica (Sans-serif)</option>
                      <option value="Times Roman">Times Roman (Serif)</option>
                      <option value="Courier">Courier (Monospace)</option>
                    </select>
                  </div>
                </div>
              )}

              {activeTab === 'pdf' && pdfPageCount > 1 && (
                <div className="wm-control-block">
                  <span className="wm-field-label">Apply PDF Watermark To</span>
                  <div className="wm-seg-group">
                    <button
                      type="button"
                      className={`wm-seg-btn ${pdfApplyScope === 'all' ? 'active' : ''}`}
                      onClick={() => setPdfApplyScope('all')}
                    >
                      All {pdfPageCount} Pages
                    </button>
                    <button
                      type="button"
                      className={`wm-seg-btn ${pdfApplyScope === 'current' ? 'active' : ''}`}
                      onClick={() => setPdfApplyScope('current')}
                    >
                      Page {previewPage} Only
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'image' && (
                <div className="wm-control-block">
                  <span className="wm-field-label">Export Format</span>
                  <div className="wm-seg-group">
                    {IMAGE_OUTPUT_FORMATS.map((fmt) => (
                      <button
                        key={fmt.mime}
                        type="button"
                        className={`wm-seg-btn ${outputMime === fmt.mime ? 'active' : ''}`}
                        onClick={() => setOutputMime(fmt.mime)}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="wm-actions-stack">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={handleDownload}
                  disabled={isProcessing || isLoadingFile || isMissingWatermark}
                >
                  {isProcessing
                    ? 'Exporting File...'
                    : `Download Watermarked .${activeExt.toUpperCase()}`}
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
