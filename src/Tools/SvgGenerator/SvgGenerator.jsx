import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Button from '../../components/Common/Button/Button';
import './SvgGenerator.css';

const WAVE_PRESETS = [
  { id: 'smooth', name: 'Smooth', layers: 3, points: 5, amplitude: 60, smoothness: 80, spacing: 15, type: 'smooth', fillType: 'gradient' },
  { id: 'gentle', name: 'Gentle', layers: 2, points: 4, amplitude: 35, smoothness: 90, spacing: 10, type: 'simple', fillType: 'gradient' },
  { id: 'flowing', name: 'Flowing', layers: 4, points: 6, amplitude: 80, smoothness: 75, spacing: 18, type: 'smooth', fillType: 'gradient' },
  { id: 'subtle', name: 'Subtle', layers: 2, points: 3, amplitude: 20, smoothness: 95, spacing: 8, type: 'simple', fillType: 'solid' },
  { id: 'layered', name: 'Layered', layers: 5, points: 5, amplitude: 70, smoothness: 65, spacing: 20, type: 'smooth', fillType: 'gradient' },
  { id: 'scallops', name: 'Scallops', layers: 3, points: 7, amplitude: 85, smoothness: 80, spacing: 15, type: 'scallops', fillType: 'gradient' },
  { id: 'striped', name: 'Striped', layers: 3, points: 5, amplitude: 55, smoothness: 80, spacing: 12, type: 'smooth', fillType: 'striped', color1: '#fca5a5', color2: '#e5322d' },
  { id: 'peaks', name: 'Peaks', layers: 3, points: 7, amplitude: 75, smoothness: 50, spacing: 16, type: 'peaks', fillType: 'gradient' },
];

const WAVE_TYPES = [
  { id: 'smooth', label: 'Organic' },
  { id: 'simple', label: 'Sine' },
  { id: 'peaks', label: 'Peaks' },
  { id: 'steps', label: 'Steps' },
  { id: 'scallops', label: 'Scallops' },
];

const PATTERN_TYPES = [
  { id: 'polka-dots', label: 'Polka Dots' },
  { id: 'graph-grid', label: 'Graph Grid' },
  { id: 'isometric-3d', label: 'Isometric 3D' },
  { id: 'waves-stripe', label: 'Wave Stripes' },
  { id: 'diagonal-lines', label: 'Diagonal Lines' },
];

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function interpolateHex(colorStart, colorEnd, factor) {
  const cS = /^#[0-9a-f]{6}$/i.test(colorStart) ? colorStart : '#e5322d';
  const cE = /^#[0-9a-f]{6}$/i.test(colorEnd) ? colorEnd : '#fb923c';

  const r1 = parseInt(cS.slice(1, 3), 16);
  const g1 = parseInt(cS.slice(3, 5), 16);
  const b1 = parseInt(cS.slice(5, 7), 16);

  const r2 = parseInt(cE.slice(1, 3), 16);
  const g2 = parseInt(cE.slice(3, 5), 16);
  const b2 = parseInt(cE.slice(5, 7), 16);

  const r = Math.round(r1 + factor * (r2 - r1));
  const g = Math.round(g1 + factor * (g2 - g1));
  const b = Math.round(b1 + factor * (b2 - b1));

  const toHex = (val) => Math.max(0, Math.min(255, val)).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export default function SvgGenerator() {
  const [activeTab, setActiveTab] = useState('waves'); // 'waves' | 'patterns'
  const [canvasTheme, setCanvasTheme] = useState('grid'); // 'grid' | 'light' | 'dark'
  const [codeTab, setCodeTab] = useState('svg'); // 'svg' | 'css'

  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Wave Generator State
  const [activePreset, setActivePreset] = useState('smooth');
  const [waveLayers, setWaveLayers] = useState(3);
  const [wavePoints, setWavePoints] = useState(5);
  const [waveAmplitude, setWaveAmplitude] = useState(65);
  const [waveOpacity, setWaveOpacity] = useState(0.85);
  const [isTopWave, setIsTopWave] = useState(false);
  const [waveType, setWaveType] = useState('smooth');
  const [smoothness, setSmoothness] = useState(80);
  const [layerSpacing, setLayerSpacing] = useState(16);
  const [direction, setDirection] = useState('horizontal'); // horizontal (default), vertical, diagonal
  const [randomSeed, setRandomSeed] = useState(1.2);
  const [animate, setAnimate] = useState(false);

  // Colors & Export
  const [fillType, setFillType] = useState('gradient'); // solid | gradient | striped | rainbow
  const [color1, setColor1] = useState('#e5322d');
  const [color2, setColor2] = useState('#f97316');
  const [canvasWidth, setCanvasWidth] = useState(1440);

  // Pattern Generator State
  const [patternType, setPatternType] = useState('polka-dots');
  const [patternSize, setPatternSize] = useState(40);
  const [patternStroke, setPatternStroke] = useState(1.5);
  const [patternDotRadius, setPatternDotRadius] = useState(4);
  const [bgColor, setBgColor] = useState('#f8fafc');
  const [patternColor, setPatternColor] = useState('#e5322d');

  // Throttled smooth animation loop (~24fps)
  useEffect(() => {
    if (!animate || activeTab !== 'waves') return;
    let animId;
    let lastTick = 0;
    const tick = (now) => {
      if (now - lastTick >= 42) {
        lastTick = now;
        setRandomSeed((prev) => (prev + 0.03) % 100);
      }
      animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [animate, activeTab]);

  const applyPreset = (preset) => {
    setActivePreset(preset.id);
    setWaveLayers(preset.layers);
    setWavePoints(preset.points);
    setWaveAmplitude(preset.amplitude);
    setSmoothness(preset.smoothness);
    setLayerSpacing(preset.spacing);
    setWaveType(preset.type);
    setFillType(preset.fillType || 'gradient');
    if (preset.color1) setColor1(preset.color1);
    if (preset.color2) setColor2(preset.color2);
    showToast(`Applied "${preset.name}" preset`);
  };

  const generateWavePath = useCallback(
    (layerIndex) => {
      const width = 900;
      const height = 300;
      const points = [];
      const step = width / (wavePoints - 1);
      const layerSeed = randomSeed + layerIndex * 15.7;

      for (let i = 0; i < wavePoints; i++) {
        const x = i * step;
        const waveFactor =
          waveType === 'simple'
            ? Math.sin(i + layerSeed)
            : Math.sin(i * 1.2 + layerSeed) * 0.45 + Math.cos(i * 0.8 - layerSeed) * 0.55;

        const baseHeight = isTopWave ? height * 0.28 : height * 0.72;
        const spacingOffset = layerIndex * layerSpacing - waveLayers * layerSpacing * 0.5;
        const y = baseHeight + waveFactor * waveAmplitude + spacingOffset;
        points.push({ x, y: Math.max(0, Math.min(height, y)) });
      }

      let d = `M 0,${isTopWave ? 0 : height} L ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;

      if (waveType === 'smooth' || waveType === 'simple') {
        const sFactor = smoothness / 100;
        for (let i = 0; i < points.length - 1; i++) {
          const p0 = points[i];
          const p1 = points[i + 1];
          const cp1x = p0.x + (step * sFactor) / 2;
          const cp2x = p1.x - (step * sFactor) / 2;
          d += ` C ${cp1x.toFixed(1)},${p0.y.toFixed(1)} ${cp2x.toFixed(1)},${p1.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
        }
      } else if (waveType === 'peaks') {
        for (let i = 1; i < points.length; i++) {
          d += ` L ${points[i].x.toFixed(1)},${points[i].y.toFixed(1)}`;
        }
      } else if (waveType === 'steps') {
        for (let i = 0; i < points.length - 1; i++) {
          const p0 = points[i];
          const p1 = points[i + 1];
          const midX = (p0.x + p1.x) / 2;
          d += ` L ${midX.toFixed(1)},${p0.y.toFixed(1)} L ${midX.toFixed(1)},${p1.y.toFixed(1)} L ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
        }
      } else if (waveType === 'scallops') {
        for (let i = 0; i < points.length - 1; i++) {
          const p0 = points[i];
          const p1 = points[i + 1];
          const midX = (p0.x + p1.x) / 2;
          const cpY = isTopWave
            ? Math.max(0, Math.min(height, Math.min(p0.y, p1.y) - waveAmplitude * 0.5))
            : Math.max(0, Math.min(height, Math.max(p0.y, p1.y) + waveAmplitude * 0.5));
          d += ` Q ${midX.toFixed(1)},${cpY.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
        }
      }

      d += ` L ${width},${isTopWave ? 0 : height} Z`;
      return d;
    },
    [wavePoints, randomSeed, waveType, isTopWave, layerSpacing, waveLayers, waveAmplitude, smoothness]
  );

  const wavesSvgCode = useMemo(() => {
    const width = 900;
    const height = 300;
    let defs = '';

    if (fillType === 'gradient') {
      for (let i = 0; i < waveLayers; i++) {
        defs += `    <linearGradient id="wave-grad-${i}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${color1}" />
      <stop offset="100%" stop-color="${color2}" />
    </linearGradient>\n`;
      }
    } else if (fillType === 'striped') {
      for (let i = 0; i < waveLayers; i++) {
        defs += `    <clipPath id="wave-clip-${i}">
      <path d="${generateWavePath(i)}" />
    </clipPath>\n`;
      }
    }

    const defsBlock = defs ? `  <defs>\n${defs}  </defs>\n` : '';
    let groupAttr = '';
    if (direction === 'vertical') {
      groupAttr = ' transform="translate(450 150) rotate(90) scale(0.36 3) translate(-450 -150)"';
    } else if (direction === 'diagonal') {
      groupAttr = ' transform="translate(450 150) rotate(-18) scale(1.32) translate(-450 -150)"';
    }

    let layersMarkup = '';
    for (let i = 0; i < waveLayers; i++) {
      const path = generateWavePath(i);
      const opacityVal = Math.max(0.18, waveOpacity - i * (waveOpacity / (waveLayers + 1)));

      if (fillType === 'striped') {
        layersMarkup += `    <g clip-path="url(#wave-clip-${i})" opacity="${opacityVal.toFixed(2)}">\n`;
        const numBars = 48;
        const barWidth = width / numBars;
        for (let j = 0; j < numBars; j++) {
          const factor = j / (numBars - 1);
          const shifted1 = interpolateHex(color1, '#ffffff', i * 0.06);
          const shifted2 = interpolateHex(color2, '#0f172a', i * 0.06);
          const col = interpolateHex(shifted1, shifted2, factor);
          layersMarkup += `      <rect x="${(j * barWidth).toFixed(2)}" y="0" width="${(barWidth + 0.6).toFixed(2)}" height="${height}" fill="${col}" />\n`;
        }
        layersMarkup += `    </g>\n`;
      } else {
        let fill = color1;
        if (fillType === 'gradient') fill = `url(#wave-grad-${i})`;
        else if (fillType === 'rainbow') fill = `hsl(${Math.round((i * 360) / waveLayers)}, 80%, 56%)`;
        layersMarkup += `    <path d="${path}" fill="${fill}" opacity="${opacityVal.toFixed(2)}" />\n`;
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%" preserveAspectRatio="none">
${defsBlock}  <g${groupAttr}>
${layersMarkup}  </g>
</svg>`;
  }, [fillType, waveLayers, color1, color2, direction, waveOpacity, generateWavePath]);

  const patternSvgCode = useMemo(() => {
    const size = patternSize;
    const strokeWidth = patternStroke;
    const radius = patternDotRadius;
    let id = 'p-dot';
    let patternDef = '';

    if (patternType === 'polka-dots') {
      id = 'p-dot';
      patternDef = `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">
      <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="${patternColor}" />
    </pattern>`;
    } else if (patternType === 'graph-grid') {
      id = 'p-grid';
      patternDef = `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">
      <path d="M ${size} 0 L 0 0 0 ${size}" fill="none" stroke="${patternColor}" stroke-width="${strokeWidth}" />
    </pattern>`;
    } else if (patternType === 'isometric-3d') {
      id = 'p-iso';
      const isoHeight = Number((size * 1.732).toFixed(2));
      const midX = size / 2;
      const qH = Number((isoHeight / 4).toFixed(2));
      const tqH = Number((isoHeight * 0.75).toFixed(2));
      patternDef = `<pattern id="${id}" width="${size}" height="${isoHeight}" patternUnits="userSpaceOnUse">
      <path d="M 0 0 L ${midX} ${qH} L ${size} 0 M ${midX} ${qH} L ${midX} ${tqH} M 0 ${isoHeight / 2} L ${midX} ${tqH} L ${size} ${isoHeight / 2} M 0 ${isoHeight / 2} L 0 0 M ${size} ${isoHeight / 2} L ${size} 0" fill="none" stroke="${patternColor}" stroke-width="${strokeWidth}" />
    </pattern>`;
    } else if (patternType === 'waves-stripe') {
      id = 'p-stripe';
      const half = size / 2;
      patternDef = `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">
      <path d="M 0 ${half} Q ${size / 4} ${half - 10}, ${half} ${half} T ${size} ${half}" fill="none" stroke="${patternColor}" stroke-width="${strokeWidth}" />
    </pattern>`;
    } else {
      id = 'p-diag';
      patternDef = `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">
      <path d="M -${size / 4} ${size / 4} l ${size / 2} -${size / 2} M 0 ${size} L ${size} 0 M ${(size * 3) / 4} ${(size * 5) / 4} l ${size / 2} -${size / 2}" fill="none" stroke="${patternColor}" stroke-width="${strokeWidth}" />
    </pattern>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
  <defs>
    ${patternDef}
  </defs>
  <rect width="100%" height="100%" fill="${bgColor}" />
  <rect width="100%" height="100%" fill="url(#${id})" />
</svg>`;
  }, [patternType, patternSize, patternStroke, patternDotRadius, bgColor, patternColor]);

  const patternCssCode = useMemo(() => {
    const base64 = toBase64Utf8(patternSvgCode);
    return `background-color: ${bgColor};\nbackground-image: url("data:image/svg+xml;base64,${base64}");`;
  }, [bgColor, patternSvgCode]);

  const activeSvgCode = activeTab === 'waves' ? wavesSvgCode : patternSvgCode;

  const handleCopy = async (text, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg);
    } catch {
      showToast('Clipboard permission denied');
    }
  };

  const handleDownloadSvg = () => {
    const blob = new Blob([activeSvgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeTab === 'waves' ? 'wittools-wave.svg' : 'wittools-pattern.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('SVG file downloaded');
  };

  const handleDownloadPng = () => {
    const targetH = activeTab === 'waves' ? Math.round(canvasWidth / 3) : Math.round(canvasWidth * 0.625);
    let exportMarkup = activeSvgCode;

    if (activeTab === 'waves') {
      exportMarkup = exportMarkup.replace(
        'width="100%" height="100%"',
        `width="${canvasWidth}" height="${targetH}"`
      );
    } else {
      exportMarkup = exportMarkup.replace(
        'width="100%" height="100%"',
        `viewBox="0 0 ${canvasWidth} ${targetH}" width="${canvasWidth}" height="${targetH}"`
      );
    }

    const svgBlob = new Blob([exportMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const blobUrl = URL.createObjectURL(svgBlob);
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, canvasWidth, targetH);

      canvas.toBlob((pngBlob) => {
        URL.revokeObjectURL(blobUrl);
        if (!pngBlob) {
          showToast('Could not generate PNG');
          return;
        }
        const pngUrl = URL.createObjectURL(pngBlob);
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download =
          activeTab === 'waves'
            ? `wittools-wave-${canvasWidth}w.png`
            : `wittools-pattern-${canvasWidth}w.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(pngUrl);
        showToast(`PNG exported (${canvasWidth} × ${targetH})`);
      }, 'image/png');
    };

    image.onerror = () => {
      URL.revokeObjectURL(blobUrl);
      showToast('Failed to rasterize SVG to PNG');
    };

    image.src = blobUrl;
  };

  return (
    <div className="tool-container svg-studio-page">
      <div className="tool-header-card">
        <h2>SVG Wave &amp; Pattern Studio</h2>
        <p>Design layered vector waves and seamless CSS/SVG patterns for hero banners and UI backgrounds</p>
      </div>

      {toastMessage && (
        <div className="svg-studio-toast" role="status">
          {toastMessage}
        </div>
      )}

      <div className="svg-mode-bar" role="tablist" aria-label="Studio mode">
        <Button
          variant={activeTab === 'waves' ? 'primary' : 'outline'}
          size="md"
          role="tab"
          aria-selected={activeTab === 'waves'}
          onClick={() => {
            setActiveTab('waves');
            setCodeTab('svg');
          }}
        >
          Wave Generator
        </Button>
        <Button
          variant={activeTab === 'patterns' ? 'primary' : 'outline'}
          size="md"
          role="tab"
          aria-selected={activeTab === 'patterns'}
          onClick={() => setActiveTab('patterns')}
        >
          Seamless Patterns
        </Button>
      </div>

      <div className="svg-workspace">
        {/* Left Controls Column */}
        <aside className="svg-controls-panel">
          {activeTab === 'waves' ? (
            <div className="svg-controls-stack">
              {/* Presets */}
              <div className="svg-section">
                <div className="svg-label-row">
                  <span className="svg-label">Wave Presets</span>
                  <button
                    type="button"
                    className="svg-text-action"
                    onClick={() => setRandomSeed(Number((Math.random() * 50 + 1).toFixed(2)))}
                  >
                    Randomize Curve
                  </button>
                </div>
                <div className="svg-presets-grid">
                  {WAVE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={`svg-preset-btn ${activePreset === preset.id ? 'active' : ''}`}
                      onClick={() => applyPreset(preset)}
                    >
                      <svg viewBox="0 0 80 24" className="svg-preset-thumb" aria-hidden="true">
                        {preset.type === 'smooth' && (
                          <path d="M 0,15 C 20,5 30,20 50,10 C 65,5 70,12 80,8" fill="none" stroke="currentColor" strokeWidth="2.2" />
                        )}
                        {preset.type === 'simple' && (
                          <path d="M 0,12 C 20,2 40,22 60,2 C 70,12 80,12 80,12" fill="none" stroke="currentColor" strokeWidth="2.2" />
                        )}
                        {preset.type === 'peaks' && (
                          <path d="M 0,17 L 18,5 L 38,18 L 58,5 L 80,16" fill="none" stroke="currentColor" strokeWidth="2.2" />
                        )}
                        {preset.type === 'scallops' && (
                          <path d="M 0,16 Q 15,2 30,16 Q 45,2 60,16 Q 70,5 80,14" fill="none" stroke="currentColor" strokeWidth="2.2" />
                        )}
                      </svg>
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Wave Geometry Style */}
              <div className="svg-section">
                <span className="svg-label">Wave Style</span>
                <div className="svg-pill-grid">
                  {WAVE_TYPES.map((wt) => (
                    <button
                      key={wt.id}
                      type="button"
                      className={`svg-seg-btn ${waveType === wt.id ? 'active' : ''}`}
                      onClick={() => {
                        setWaveType(wt.id);
                        setActivePreset('');
                      }}
                    >
                      {wt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Direction */}
              <div className="svg-section">
                <span className="svg-label">Orientation</span>
                <div className="svg-seg-group">
                  {['horizontal', 'vertical', 'diagonal'].map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      className={`svg-seg-btn ${direction === dir ? 'active' : ''}`}
                      onClick={() => setDirection(dir)}
                    >
                      {dir.charAt(0).toUpperCase() + dir.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sliders */}
              <div className="svg-section">
                <div className="svg-label-row">
                  <span className="svg-label">Segments</span>
                  <span className="svg-val-pill">{wavePoints - 1}</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="12"
                  value={wavePoints}
                  onChange={(e) => setWavePoints(Number(e.target.value))}
                  className="svg-range"
                />
              </div>

              <div className="svg-section">
                <div className="svg-label-row">
                  <span className="svg-label">Wave Height</span>
                  <span className="svg-val-pill">{waveAmplitude}px</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="160"
                  value={waveAmplitude}
                  onChange={(e) => setWaveAmplitude(Number(e.target.value))}
                  className="svg-range"
                />
              </div>

              <div className="svg-section">
                <div className="svg-label-row">
                  <span className="svg-label">Layers</span>
                  <span className="svg-val-pill">{waveLayers}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="6"
                  value={waveLayers}
                  onChange={(e) => setWaveLayers(Number(e.target.value))}
                  className="svg-range"
                />
              </div>

              {(waveType === 'smooth' || waveType === 'simple') && (
                <div className="svg-section">
                  <div className="svg-label-row">
                    <span className="svg-label">Curve Smoothness</span>
                    <span className="svg-val-pill">{smoothness}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={smoothness}
                    onChange={(e) => setSmoothness(Number(e.target.value))}
                    className="svg-range"
                  />
                </div>
              )}

              {waveLayers > 1 && (
                <div className="svg-section">
                  <div className="svg-label-row">
                    <span className="svg-label">Layer Spacing</span>
                    <span className="svg-val-pill">{layerSpacing}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    value={layerSpacing}
                    onChange={(e) => setLayerSpacing(Number(e.target.value))}
                    className="svg-range"
                  />
                </div>
              )}

              {/* Fill Type */}
              <div className="svg-section svg-divider-top">
                <span className="svg-label">Fill Style</span>
                <div className="svg-seg-group">
                  {['solid', 'gradient', 'striped', 'rainbow'].map((ft) => (
                    <button
                      key={ft}
                      type="button"
                      className={`svg-seg-btn ${fillType === ft ? 'active' : ''}`}
                      onClick={() => setFillType(ft)}
                    >
                      {ft.charAt(0).toUpperCase() + ft.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {fillType !== 'rainbow' && (
                <div className="svg-color-pair">
                  <div className="svg-section">
                    <span className="svg-label">
                      {fillType === 'solid' ? 'Wave Color' : 'Primary Color'}
                    </span>
                    <label className="svg-color-pill">
                      <input
                        type="color"
                        value={color1}
                        onChange={(e) => setColor1(e.target.value)}
                      />
                      <span>{color1.toUpperCase()}</span>
                    </label>
                  </div>

                  {(fillType === 'gradient' || fillType === 'striped') && (
                    <div className="svg-section">
                      <span className="svg-label">Secondary Color</span>
                      <label className="svg-color-pill">
                        <input
                          type="color"
                          value={color2}
                          onChange={(e) => setColor2(e.target.value)}
                        />
                        <span>{color2.toUpperCase()}</span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Opacity & Switches */}
              <div className="svg-section">
                <div className="svg-label-row">
                  <span className="svg-label">Layer Opacity</span>
                  <span className="svg-val-pill">{Math.round(waveOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.15"
                  max="1"
                  step="0.05"
                  value={waveOpacity}
                  onChange={(e) => setWaveOpacity(Number(e.target.value))}
                  className="svg-range"
                />
              </div>

              <div className="svg-check-row">
                <label className="svg-checkbox">
                  <input
                    type="checkbox"
                    checked={isTopWave}
                    onChange={(e) => setIsTopWave(e.target.checked)}
                  />
                  <span>Flip to Top Edge</span>
                </label>

                <label className="svg-checkbox">
                  <input
                    type="checkbox"
                    checked={animate}
                    onChange={(e) => setAnimate(e.target.checked)}
                  />
                  <span>Animate Motion</span>
                </label>
              </div>
            </div>
          ) : (
            <div className="svg-controls-stack">
              <div className="svg-section">
                <span className="svg-label">Pattern Style</span>
                <div className="svg-pill-grid">
                  {PATTERN_TYPES.map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      className={`svg-seg-btn ${patternType === pt.id ? 'active' : ''}`}
                      onClick={() => setPatternType(pt.id)}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="svg-section">
                <div className="svg-label-row">
                  <span className="svg-label">Tile Size / Spacing</span>
                  <span className="svg-val-pill">{patternSize}px</span>
                </div>
                <input
                  type="range"
                  min="16"
                  max="120"
                  value={patternSize}
                  onChange={(e) => setPatternSize(Number(e.target.value))}
                  className="svg-range"
                />
              </div>

              {patternType === 'polka-dots' ? (
                <div className="svg-section">
                  <div className="svg-label-row">
                    <span className="svg-label">Dot Radius</span>
                    <span className="svg-val-pill">{patternDotRadius}px</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="16"
                    value={patternDotRadius}
                    onChange={(e) => setPatternDotRadius(Number(e.target.value))}
                    className="svg-range"
                  />
                </div>
              ) : (
                <div className="svg-section">
                  <div className="svg-label-row">
                    <span className="svg-label">Stroke Width</span>
                    <span className="svg-val-pill">{patternStroke}px</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="6"
                    step="0.5"
                    value={patternStroke}
                    onChange={(e) => setPatternStroke(Number(e.target.value))}
                    className="svg-range"
                  />
                </div>
              )}

              <div className="svg-color-pair svg-divider-top">
                <div className="svg-section">
                  <span className="svg-label">Background</span>
                  <label className="svg-color-pill">
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                    />
                    <span>{bgColor.toUpperCase()}</span>
                  </label>
                </div>

                <div className="svg-section">
                  <span className="svg-label">Pattern Ink</span>
                  <label className="svg-color-pill">
                    <input
                      type="color"
                      value={patternColor}
                      onChange={(e) => setPatternColor(e.target.value)}
                    />
                    <span>{patternColor.toUpperCase()}</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Shared PNG Width + Export Actions */}
          <div className="svg-export-section svg-divider-top">
            <div className="svg-section">
              <span className="svg-label">PNG Export Width</span>
              <div className="svg-seg-group">
                {[800, 1200, 1440, 1920].map((w) => (
                  <button
                    key={w}
                    type="button"
                    className={`svg-seg-btn ${canvasWidth === w ? 'active' : ''}`}
                    onClick={() => setCanvasWidth(w)}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <div className="svg-export-grid">
              <Button variant="primary" size="md" fullWidth onClick={handleDownloadSvg}>
                Download SVG
              </Button>
              <Button variant="outline" size="md" fullWidth onClick={handleDownloadPng}>
                Download PNG
              </Button>
            </div>

            <div className="svg-export-actions">
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => handleCopy(activeSvgCode, 'SVG markup copied to clipboard')}
              >
                Copy SVG Code
              </Button>
              {activeTab === 'patterns' && (
                <Button
                  variant="secondary"
                  size="md"
                  fullWidth
                  onClick={() => handleCopy(patternCssCode, 'CSS background code copied')}
                >
                  Copy CSS Background
                </Button>
              )}
            </div>
          </div>
        </aside>

        {/* Right Live Preview & Code Output */}
        <div className="svg-preview-col">
          <div className="svg-canvas-bar">
            <div className="svg-canvas-meta">
              <span className="svg-col-label">Live Vector Preview</span>
              <span className="svg-dim-chip">
                {activeTab === 'waves'
                  ? `900 × 300 viewBox (${canvasWidth}px PNG)`
                  : `Tileable ${patternSize}×${patternSize}px`}
              </span>
            </div>

            {activeTab === 'waves' && (
              <div className="svg-backdrop-switch" role="group" aria-label="Preview backdrop">
                {['grid', 'light', 'dark'].map((theme) => (
                  <button
                    key={theme}
                    type="button"
                    className={`svg-backdrop-btn ${canvasTheme === theme ? 'active' : ''}`}
                    onClick={() => setCanvasTheme(theme)}
                  >
                    {theme.charAt(0).toUpperCase() + theme.slice(1)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            className={`svg-canvas-stage svg-stage-${
              activeTab === 'patterns' ? 'light' : canvasTheme
            }`}
          >
            <div
              className={activeTab === 'waves' ? 'svg-waves-render' : 'svg-patterns-render'}
              dangerouslySetInnerHTML={{ __html: activeSvgCode }}
            />
          </div>

          {/* Clean Output Code Viewer */}
          <div className="svg-code-panel">
            <div className="svg-code-bar">
              <div className="svg-code-tabs">
                <button
                  type="button"
                  className={`svg-code-tab ${codeTab === 'svg' ? 'active' : ''}`}
                  onClick={() => setCodeTab('svg')}
                >
                  SVG Markup
                </button>
                {activeTab === 'patterns' && (
                  <button
                    type="button"
                    className={`svg-code-tab ${codeTab === 'css' ? 'active' : ''}`}
                    onClick={() => setCodeTab('css')}
                  >
                    CSS Background
                  </button>
                )}
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  handleCopy(
                    activeTab === 'patterns' && codeTab === 'css' ? patternCssCode : activeSvgCode,
                    activeTab === 'patterns' && codeTab === 'css'
                      ? 'CSS code copied'
                      : 'SVG markup copied'
                  )
                }
              >
                Copy
              </Button>
            </div>

            <pre className="svg-code-box">
              <code>
                {activeTab === 'patterns' && codeTab === 'css' ? patternCssCode : activeSvgCode}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
