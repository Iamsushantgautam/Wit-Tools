import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import {
  buildColorRecord,
  extractDominantColors,
  exportPaletteCardBlob,
} from './colorExtractorEngine';
import './ImageColorExtractor.css';

const COLOR_FORMATS = ['hex', 'rgb', 'hsl'];
const LOUPE_GRID = 11;
const LOUPE_HALF = 5;
const LOUPE_CELL = 11;
const LOUPE_SIZE = LOUPE_GRID * LOUPE_CELL;

function drawLoupeCanvas(loupeCanvas, srcCanvas, px, py) {
  if (!loupeCanvas || !srcCanvas) return;
  const ctx = loupeCanvas.getContext('2d');
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !srcCtx) return;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const targetPx = Math.round(LOUPE_SIZE * dpr);
  if (loupeCanvas.width !== targetPx || loupeCanvas.height !== targetPx) {
    loupeCanvas.width = targetPx;
    loupeCanvas.height = targetPx;
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);

  const srcW = srcCanvas.width;
  const srcH = srcCanvas.height;

  for (let gy = 0; gy < LOUPE_GRID; gy++) {
    const iy = py + (gy - LOUPE_HALF);
    for (let gx = 0; gx < LOUPE_GRID; gx++) {
      const ix = px + (gx - LOUPE_HALF);
      const cellX = gx * LOUPE_CELL;
      const cellY = gy * LOUPE_CELL;

      // Subtle checkerboard fallback for transparent or edge pixels
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#F8FAFC' : '#E2E8F0';
      ctx.fillRect(cellX, cellY, LOUPE_CELL, LOUPE_CELL);

      if (ix >= 0 && ix < srcW && iy >= 0 && iy < srcH) {
        const d = srcCtx.getImageData(ix, iy, 1, 1).data;
        if (d[3] > 0) {
          ctx.fillStyle = `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${(d[3] / 255).toFixed(3)})`;
          ctx.fillRect(cellX, cellY, LOUPE_CELL, LOUPE_CELL);
        }
      }
    }
  }

  // Pixel grid lines inside circular lens
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < LOUPE_GRID; i++) {
    const pos = i * LOUPE_CELL + 0.5;
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, LOUPE_SIZE);
    ctx.moveTo(0, pos);
    ctx.lineTo(LOUPE_SIZE, pos);
  }
  ctx.stroke();

  // Center pixel selector square (white outer + dark inner border)
  const centerPos = LOUPE_HALF * LOUPE_CELL;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(centerPos, centerPos, LOUPE_CELL, LOUPE_CELL);

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(centerPos + 0.8, centerPos + 0.8, LOUPE_CELL - 1.6, LOUPE_CELL - 1.6);

  ctx.restore();
}

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function ImageColorExtractor() {
  const [file, setFile] = useState(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [dims, setDims] = useState({ w: 0, h: 0 });

  const [colorFormat, setColorFormat] = useState('hex'); // 'hex' | 'rgb' | 'hsl'
  const [palette, setPalette] = useState([]);
  const [pickedColor, setPickedColor] = useState(null);
  const [pickedPoint, setPickedPoint] = useState(null); // { relX, relY, px, py }
  const [hoverPoint, setHoverPoint] = useState(null); // Live loupe position while hovering
  const [copiedKey, setCopiedKey] = useState('');
  const [error, setError] = useState('');

  const imgRef = useRef(null);
  const sampleCanvasRef = useRef(null);
  const loupeCanvasRef = useRef(null);
  const imgUrlRef = useRef(null);
  const copyTimerRef = useRef(null);
  const isDraggingRef = useRef(false);

  const revokeUrl = useCallback(() => {
    if (imgUrlRef.current) {
      URL.revokeObjectURL(imgUrlRef.current);
      imgUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeUrl();
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, [revokeUrl]);

  const handleUpload = (selectedFile) => {
    if (!selectedFile) return;
    const isImg =
      selectedFile.type?.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(selectedFile.name || '');

    if (!isImg) {
      setError('Unsupported file format. Please choose a JPG, PNG, or WebP image.');
      return;
    }

    revokeUrl();
    const url = URL.createObjectURL(selectedFile);
    imgUrlRef.current = url;

    setFile(selectedFile);
    setImageUrl(url);
    setPalette([]);
    setPickedColor(null);
    setPickedPoint(null);
    setHoverPoint(null);
    setCopiedKey('');
    setError('');
  };

  const handleImageLoaded = (e) => {
    const img = e.currentTarget;
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    setDims({ w: natW, h: natH });

    // Prepare full-res offscreen canvas for pixel-accurate eyedropper sampling
    const offscreen = document.createElement('canvas');
    offscreen.width = natW;
    offscreen.height = natH;
    offscreen.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, natW, natH);
    sampleCanvasRef.current = offscreen;

    try {
      setPalette(extractDominantColors(img, null));
    } catch (err) {
      setError(err?.message || 'Failed to extract palette colors.');
    }
  };

  const relToCanvasPixel = useCallback((relX, relY) => {
    const canvas = sampleCanvasRef.current;
    if (!canvas) return null;
    const px = Math.min(canvas.width - 1, Math.max(0, Math.floor(relX * canvas.width)));
    const py = Math.min(canvas.height - 1, Math.max(0, Math.floor(relY * canvas.height)));
    return { relX, relY, px, py };
  }, []);

  const samplePixelAtRel = useCallback(
    (relX, relY) => {
      const canvas = sampleCanvasRef.current;
      const pt = relToCanvasPixel(relX, relY);
      if (!canvas || !pt) return;
      const pixel = canvas.getContext('2d', { willReadFrequently: true }).getImageData(pt.px, pt.py, 1, 1).data;
      setPickedColor(buildColorRecord(pixel[0], pixel[1], pixel[2], null));
      setPickedPoint(pt);
    },
    [relToCanvasPixel]
  );

  const getRelativePoint = (clientX, clientY) => {
    const imgEl = imgRef.current;
    if (!imgEl) return null;
    const rect = imgEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      relX: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      relY: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      rect,
    };
  };

  const handlePointerDown = (e) => {
    const pt = getRelativePoint(e.clientX, e.clientY);
    if (!pt) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    isDraggingRef.current = true;
    samplePixelAtRel(pt.relX, pt.relY);
    setHoverPoint(relToCanvasPixel(pt.relX, pt.relY));
  };

  const handlePointerMove = (e) => {
    const pt = getRelativePoint(e.clientX, e.clientY);
    if (!pt) return;
    const mapped = relToCanvasPixel(pt.relX, pt.relY);
    setHoverPoint(mapped);
    if (isDraggingRef.current) {
      samplePixelAtRel(pt.relX, pt.relY);
    }
  };

  const handlePointerLeave = () => {
    if (!isDraggingRef.current) {
      setHoverPoint(null);
    }
  };

  const handlePointerUp = (e) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const addPickedToPalette = () => {
    if (!pickedColor) return;
    setPalette((prev) => {
      if (prev.some((c) => c.hex === pickedColor.hex)) return prev;
      return [pickedColor, ...prev];
    });
  };

  const markCopied = (key) => {
    setCopiedKey(key);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(''), 1600);
  };

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      markCopied(key);
    } catch {
      setError('Clipboard access denied.');
    }
  };

  const cssVariablesText = useMemo(() => {
    if (palette.length === 0) return '';
    const lines = palette.map((c, idx) => `  --color-${idx + 1}: ${c[colorFormat]};`);
    return `:root {\n${lines.join('\n')}\n}`;
  }, [palette, colorFormat]);

  const jsonPaletteText = useMemo(
    () =>
      JSON.stringify(
        palette.map(({ hex, rgb, hsl, sharePct }) => ({
          hex,
          rgb,
          hsl,
          ...(sharePct !== null ? { percentage: sharePct } : {}),
        })),
        null,
        2
      ),
    [palette]
  );

  const handleDownloadPaletteCard = async () => {
    if (!imgRef.current || palette.length === 0) return;
    try {
      const blob = await exportPaletteCardBlob(imgRef.current, palette);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const base = (file?.name || 'image').replace(/\.[^/.]+$/, '').trim() || 'image';
      const link = document.createElement('a');
      link.href = url;
      link.download = `${base}-palette.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1200);
    } catch {
      setError('Could not export palette card.');
    }
  };

  const activeLoupePoint = hoverPoint || pickedPoint;

  useEffect(() => {
    if (activeLoupePoint && loupeCanvasRef.current && sampleCanvasRef.current) {
      drawLoupeCanvas(
        loupeCanvasRef.current,
        sampleCanvasRef.current,
        activeLoupePoint.px,
        activeLoupePoint.py
      );
    }
  }, [activeLoupePoint]);

  const handleReset = () => {
    revokeUrl();
    sampleCanvasRef.current = null;
    setFile(null);
    setImageUrl(null);
    setDims({ w: 0, h: 0 });
    setPalette([]);
    setPickedColor(null);
    setPickedPoint(null);
    setHoverPoint(null);
    setCopiedKey('');
    setError('');
  };

  return (
    <div className="tool-container ice-page">
      <div className="tool-header-card">
        <h2>Image Color Extractor</h2>
        <p>Extract dominant color palettes, sample any pixel with the eyedropper, and export CSS or PNG swatches</p>
      </div>

      {!imageUrl ? (
        <div className="ice-upload-wrap">
          {error && (
            <div className="ice-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}
          <Upload
            id="color-extractor-upload"
            accept="image/*"
            onUpload={handleUpload}
            title="Select Image to Extract Colors"
            subtitle="Supports JPG, PNG, and WebP photos or designs"
            limitText="100% browser-side · Instant palette & eyedropper"
          />
        </div>
      ) : (
        <section className="ice-workspace">
          <div className="ice-topbar">
            <div className="ice-file-meta">
              <span className="ice-badge">
                {dims.w > 0 ? `${dims.w} × ${dims.h} px` : 'Loading...'}
                {file?.size ? ` · ${formatBytes(file.size)}` : ''}
              </span>
            </div>

            <div className="ice-top-actions">
              <Button variant="outline" size="md" onClick={handleDownloadPaletteCard}>
                Download Palette PNG
              </Button>
              <Button variant="secondary" size="md" onClick={handleReset}>
                New Image
              </Button>
            </div>
          </div>

          {error && (
            <div className="ice-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}

          <div className="ice-studio-grid">
            {/* Left Column: Image + Pixel Loupe Picker */}
            <div className="ice-preview-col">
              <div className="ice-col-head">
                <span className="ice-col-label">Click Image to Pick Color</span>
              </div>

              <div className="ice-image-stage">
                <div
                  className="ice-img-frame is-point-mode"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onPointerLeave={handlePointerLeave}
                >
                  <img
                    ref={imgRef}
                    src={imageUrl}
                    alt={file?.name || 'Source image'}
                    onLoad={handleImageLoaded}
                    draggable={false}
                    className="ice-eyedropper-img"
                  />

                  {activeLoupePoint && (
                    <canvas
                      ref={loupeCanvasRef}
                      className="ice-loupe-canvas"
                      style={{
                        left: `${activeLoupePoint.relX * 100}%`,
                        top: `${activeLoupePoint.relY * 100}%`,
                      }}
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>

              {pickedColor && (
                <div className="ice-picked-bar">
                  <div className="ice-picked-info">
                    <span
                      className="ice-picked-dot"
                      style={{ backgroundColor: pickedColor.hex }}
                    />
                    <div className="ice-picked-vals">
                      <strong>{pickedColor[colorFormat]}</strong>
                      <span>
                        {pickedPoint
                          ? `Position (${pickedPoint.px}, ${pickedPoint.py} px)`
                          : 'Sampled Pixel'}
                      </span>
                    </div>
                  </div>
                  <div className="ice-picked-actions">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyText(pickedColor[colorFormat], 'picked')}
                    >
                      {copiedKey === 'picked' ? 'Copied!' : 'Copy'}
                    </Button>
                    <Button variant="primary" size="sm" onClick={addPickedToPalette}>
                      + Add Swatch
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Dominant Palette & Export */}
            <div className="ice-palette-col">
              <div className="ice-col-head">
                <span className="ice-col-label">
                  All Extracted Colors ({palette.length})
                </span>
                <div className="ice-format-switch" role="group" aria-label="Color value format">
                  {COLOR_FORMATS.map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      className={`ice-mini-btn ${colorFormat === fmt ? 'active' : ''}`}
                      onClick={() => setColorFormat(fmt)}
                    >
                      {fmt.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {palette.length > 0 && (
                <div className="ice-strip" aria-label="Palette strip preview">
                  {palette.map((c) => (
                    <button
                      key={`strip-${c.hex}`}
                      type="button"
                      className="ice-strip-cell"
                      style={{ backgroundColor: c.hex, color: c.contrast }}
                      onClick={() => copyText(c[colorFormat], `strip-${c.hex}`)}
                      title={`Copy ${c[colorFormat]}`}
                    >
                      <span>{copiedKey === `strip-${c.hex}` ? 'Copied' : c.hex}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="ice-swatch-list">
                {palette.map((col, idx) => {
                  const rowKey = `row-${col.hex}-${idx}`;
                  const value = col[colorFormat];
                  return (
                    <div key={rowKey} className="ice-swatch-row">
                      <div className="ice-swatch-left">
                        <span
                          className="ice-swatch-chip"
                          style={{ backgroundColor: col.hex }}
                        />
                        <div className="ice-swatch-text">
                          <strong>{value}</strong>
                          <span>
                            {colorFormat === 'hex' ? col.rgb : col.hex}
                            {col.sharePct !== null ? ` · ${col.sharePct}%` : ' · Picked'}
                          </span>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyText(value, rowKey)}
                      >
                        {copiedKey === rowKey ? 'Copied!' : 'Copy'}
                      </Button>
                    </div>
                  );
                })}
              </div>

              <div className="ice-export-actions">
                <Button
                  variant="primary"
                  size="md"
                  fullWidth
                  onClick={() => copyText(cssVariablesText, 'css')}
                >
                  {copiedKey === 'css' ? 'Copied CSS Variables!' : 'Copy CSS Variables'}
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  fullWidth
                  onClick={() => copyText(jsonPaletteText, 'json')}
                >
                  {copiedKey === 'json' ? 'Copied JSON Palette!' : 'Copy JSON Palette'}
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
