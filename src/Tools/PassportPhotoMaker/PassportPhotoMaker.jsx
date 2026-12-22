import React, { useState, useRef, useCallback, useEffect } from 'react';
import ReactCrop, {
  centerCrop,
  makeAspectCrop,
  convertToPixelCrop,
} from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import { removeImageBackgroundWithCloudinary } from '../BgRemover/clearBackdropApi';
import './PassportPhotoMaker.css';

const STEPS = { UPLOAD: 1, CROP: 2, BACKGROUND: 3 };

const ASPECT_PRESETS = [
  { key: 'passport', label: '35×45 mm', sub: 'IN / UK / EU', aspect: 35 / 45 },
  { key: 'us-2x2', label: '2×2 in', sub: 'US / Visa', aspect: 1 },
  { key: '3x4', label: '3 : 4', sub: 'Standard ID', aspect: 3 / 4 },
  { key: '4x5', label: '4 : 5', sub: 'Portrait', aspect: 4 / 5 },
  { key: 'free', label: 'Free', sub: 'Custom Ratio', aspect: null },
];

const BG_PRESETS = [
  { color: '#FFFFFF', label: 'White' },
  { color: '#F1F5F9', label: 'Off White' },
  { color: '#E0F2FE', label: 'Light Blue' },
  { color: '#93C5FD', label: 'Sky Blue' },
  { color: '#1D4ED8', label: 'Royal Blue' },
  { color: '#334155', label: 'Slate' },
  { color: '#E2E8F0', label: 'Silver' },
  { color: 'transparent', label: 'Transparent' },
];

function computeCenteredPctCrop(width, height, aspect) {
  if (aspect == null) {
    return { unit: '%', x: 8, y: 8, width: 84, height: 84 };
  }
  return centerCrop(
    makeAspectCrop({ unit: '%', width: 78 }, aspect, width, height),
    width,
    height
  );
}

const StepBar = ({ current }) => (
  <div className="ppm-step-bar" aria-label="Progress steps">
    {[
      { n: 1, label: 'Upload' },
      { n: 2, label: 'Crop' },
      { n: 3, label: 'Background & Export' },
    ].map(({ n, label }, idx) => (
      <React.Fragment key={n}>
        <div
          className={`ppm-step-item ${current === n ? 'active' : ''} ${
            current > n ? 'done' : ''
          }`}
        >
          <span className="ppm-step-num">
            {current > n ? (
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path
                  d="M2.5 7.5L5.5 10.5L11.5 3.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              n
            )}
          </span>
          <span className="ppm-step-label">{label}</span>
        </div>
        {idx < 2 && <div className={`ppm-step-line ${current > n ? 'done' : ''}`} />}
      </React.Fragment>
    ))}
  </div>
);

export default function PassportPhotoMaker() {
  const [imgSrc, setImgSrc] = useState(null);
  const [crop, setCrop] = useState();
  const [completedCrop, setCompletedCrop] = useState(null);
  const [step, setStep] = useState(STEPS.UPLOAD);

  const [loading, setLoading] = useState(false);
  const [stageText, setStageText] = useState('');
  const [error, setError] = useState('');

  const [resultImage, setResultImage] = useState(null);
  const [croppedFallbackUrl, setCroppedFallbackUrl] = useState(null);
  const [bgRemoved, setBgRemoved] = useState(false);

  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [aspectKey, setAspectKey] = useState('passport');
  const [exportFormat, setExportFormat] = useState('png'); // 'png' | 'jpg'
  const [exportLayout, setExportLayout] = useState('single'); // 'single' | 'sheet'
  const [outputName, setOutputName] = useState('passport-photo');

  const imgRef = useRef(null);
  const abortRef = useRef(null);
  const srcUrlRef = useRef(null);
  const cutoutUrlRef = useRef(null);
  const fallbackUrlRef = useRef(null);

  const revokeUrl = (ref) => {
    if (ref.current) {
      URL.revokeObjectURL(ref.current);
      ref.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
      revokeUrl(srcUrlRef);
      revokeUrl(cutoutUrlRef);
      revokeUrl(fallbackUrlRef);
    };
  }, []);

  const activePreset = ASPECT_PRESETS.find((p) => p.key === aspectKey) || ASPECT_PRESETS[0];
  const currentAspect = activePreset.aspect;

  const syncCrop = useCallback((width, height, aspect) => {
    const pct = computeCenteredPctCrop(width, height, aspect);
    setCrop(pct);
    setCompletedCrop(convertToPixelCrop(pct, width, height));
  }, []);

  const onSelectFile = (selectedFile) => {
    if (!selectedFile) return;
    revokeUrl(srcUrlRef);
    revokeUrl(cutoutUrlRef);
    revokeUrl(fallbackUrlRef);

    const url = URL.createObjectURL(selectedFile);
    srcUrlRef.current = url;
    setImgSrc(url);
    setResultImage(null);
    setCroppedFallbackUrl(null);
    setBgRemoved(false);
    setError('');

    const base = (selectedFile.name || 'passport-photo').replace(/\.[^/.]+$/, '').trim();
    setOutputName(base ? `${base}-passport` : 'passport-photo');
    setStep(STEPS.CROP);
  };

  const onImageLoad = (e) => {
    const { width, height } = e.currentTarget;
    syncCrop(width, height, currentAspect);
  };

  const handleAspectChange = (preset) => {
    setAspectKey(preset.key);
    if (imgRef.current) {
      const { width, height } = imgRef.current;
      syncCrop(width, height, preset.aspect);
    }
  };

  const getOutputDimensions = useCallback(() => {
    const aspect = currentAspect;
    if (aspect == null) {
      if (!completedCrop?.width || !completedCrop?.height) return { w: 1200, h: 1200 };
      const ratio = completedCrop.width / completedCrop.height;
      return { w: 1200, h: Math.max(200, Math.round(1200 / ratio)) };
    }
    return { w: 1200, h: Math.round(1200 / aspect) };
  }, [currentAspect, completedCrop]);

  const getCroppedBlob = (image, pxCrop) => {
    const canvas = document.createElement('canvas');
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    const { w, h } = getOutputDimensions();

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(
      image,
      pxCrop.x * scaleX,
      pxCrop.y * scaleY,
      pxCrop.width * scaleX,
      pxCrop.height * scaleY,
      0,
      0,
      w,
      h
    );

    return new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Failed to crop image.'))),
        'image/png'
      )
    );
  };

  const handleCropConfirm = async () => {
    if (!completedCrop || !imgRef.current) return;

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');
    setStageText('Preparing cropped photo...');

    try {
      const croppedBlob = await getCroppedBlob(imgRef.current, completedCrop);
      revokeUrl(fallbackUrlRef);
      const fbUrl = URL.createObjectURL(croppedBlob);
      fallbackUrlRef.current = fbUrl;
      setCroppedFallbackUrl(fbUrl);

      const croppedFile = new File([croppedBlob], 'cropped-passport.png', {
        type: 'image/png',
      });

      const cutoutBlobUrl = await removeImageBackgroundWithCloudinary({
        source: { file: croppedFile, previewUrl: fbUrl },
        onStatus: (msg) => setStageText(msg || 'Removing background...'),
        signal: controller.signal,
      });

      revokeUrl(cutoutUrlRef);
      cutoutUrlRef.current = cutoutBlobUrl;
      setResultImage(cutoutBlobUrl);
      setBgRemoved(true);
      setStep(STEPS.BACKGROUND);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || 'Background removal failed. You can retry or continue as-is.');
      }
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
        setStageText('');
      }
    }
  };

  const handleSkipBgRemoval = async () => {
    if (!completedCrop || !imgRef.current) return;
    setError('');
    try {
      let url = croppedFallbackUrl;
      if (!url) {
        const blob = await getCroppedBlob(imgRef.current, completedCrop);
        revokeUrl(fallbackUrlRef);
        url = URL.createObjectURL(blob);
        fallbackUrlRef.current = url;
        setCroppedFallbackUrl(url);
      }
      setResultImage(url);
      setBgRemoved(false);
      setStep(STEPS.BACKGROUND);
    } catch (err) {
      setError(err?.message || 'Could not prepare cropped image.');
    }
  };

  const handleDownload = () => {
    if (!resultImage) return;
    const { w, h } = getOutputDimensions();
    const mime = exportFormat === 'jpg' ? 'image/jpeg' : 'image/png';
    const effectiveBg =
      bgColor === 'transparent' && exportFormat === 'jpg' ? '#FFFFFF' : bgColor;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (exportLayout === 'sheet') {
        // 4x6 inch printable sheet at 300 DPI (1800 x 1200 px)
        const sheetW = 1800;
        const sheetH = 1200;
        canvas.width = sheetW;
        canvas.height = sheetH;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, sheetW, sheetH);

        const cols = 4;
        const rows = 2;
        const padX = 48;
        const padY = 48;
        const gap = 36;
        const cellW = (sheetW - padX * 2 - gap * (cols - 1)) / cols;
        const cellH = (sheetH - padY * 2 - gap * (rows - 1)) / rows;
        const scale = Math.min(cellW / w, cellH / h);
        const drawW = Math.round(w * scale);
        const drawH = Math.round(h * scale);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = Math.round(padX + c * (cellW + gap) + (cellW - drawW) / 2);
            const y = Math.round(padY + r * (cellH + gap) + (cellH - drawH) / 2);
            if (effectiveBg !== 'transparent') {
              ctx.fillStyle = effectiveBg;
              ctx.fillRect(x, y, drawW, drawH);
            }
            ctx.drawImage(img, x, y, drawW, drawH);
            ctx.strokeStyle = '#CBD5E1';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, drawW, drawH);
          }
        }
      } else {
        canvas.width = w;
        canvas.height = h;
        if (effectiveBg !== 'transparent') {
          ctx.fillStyle = effectiveBg;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
      }

      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          const dlUrl = URL.createObjectURL(blob);
          const safeName = (outputName || 'passport-photo').trim() || 'passport-photo';
          const suffix = exportLayout === 'sheet' ? '-4x6-sheet' : '';
          const link = document.createElement('a');
          link.href = dlUrl;
          link.download = `${safeName}${suffix}.${exportFormat}`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(dlUrl), 1200);
        },
        mime,
        0.95
      );
    };
    img.src = resultImage;
  };

  const resetAll = () => {
    if (abortRef.current) abortRef.current.abort();
    revokeUrl(srcUrlRef);
    revokeUrl(cutoutUrlRef);
    revokeUrl(fallbackUrlRef);
    setImgSrc(null);
    setCrop(undefined);
    setCompletedCrop(null);
    setResultImage(null);
    setCroppedFallbackUrl(null);
    setBgRemoved(false);
    setBgColor('#FFFFFF');
    setAspectKey('passport');
    setLoading(false);
    setStageText('');
    setError('');
    setStep(STEPS.UPLOAD);
  };

  const previewAspect =
    currentAspect ??
    (completedCrop?.width && completedCrop?.height
      ? completedCrop.width / completedCrop.height
      : 35 / 45);

  return (
    <div className="tool-container ppm-page">
      <div className="tool-header-card">
        <h2>Passport Photo Maker</h2>
        <p>Crop to official ID dimensions, remove background cleanly, and export single or print sheets</p>
      </div>

      <StepBar current={step} />

      {error && (
        <div className="ppm-error-banner" role="alert">
          <span>{error}</span>
          <div className="ppm-error-actions">
            {step === STEPS.CROP && completedCrop && (
              <Button variant="outline" size="sm" onClick={handleSkipBgRemoval}>
                Continue Without BG Removal
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => setError('')}>
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {/* Step 1: Upload */}
      {step === STEPS.UPLOAD && (
        <div className="ppm-upload-wrap">
          <Upload
            id="pm-upload"
            accept="image/*"
            onUpload={onSelectFile}
            title="Select Portrait Photo"
            subtitle="JPG, PNG, or WebP supported"
            limitText="Front-facing photo in good lighting works best"
          />
        </div>
      )}

      {/* Step 2: Crop & Remove Background */}
      {step === STEPS.CROP && (
        <section className="ppm-crop-stage">
          <div className="ppm-aspect-bar" role="group" aria-label="Aspect ratio presets">
            {ASPECT_PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                className={`ppm-aspect-btn ${aspectKey === preset.key ? 'active' : ''}`}
                onClick={() => handleAspectChange(preset)}
              >
                <span className="ppm-aspect-title">{preset.label}</span>
                <span className="ppm-aspect-sub">{preset.sub}</span>
              </button>
            ))}
          </div>

          <div className="ppm-crop-canvas-wrap">
            <ReactCrop
              crop={crop}
              onChange={(_, pct) => setCrop(pct)}
              onComplete={(c) => setCompletedCrop(c)}
              aspect={currentAspect ?? undefined}
            >
              <img
                ref={imgRef}
                alt="Crop source"
                src={imgSrc}
                onLoad={onImageLoad}
                className="ppm-crop-img"
              />
            </ReactCrop>
          </div>

          <div className="ppm-crop-actions">
            <Button variant="secondary" size="md" onClick={resetAll} disabled={loading}>
              Change Photo
            </Button>

            <div className="ppm-crop-right-actions">
              <Button
                variant="outline"
                size="md"
                onClick={handleSkipBgRemoval}
                disabled={loading || !completedCrop}
              >
                Keep Original BG
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleCropConfirm}
                disabled={loading || !completedCrop}
              >
                {loading ? stageText || 'Removing Background...' : 'Remove Background & Continue'}
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Step 3: Background & Export */}
      {step === STEPS.BACKGROUND && resultImage && (
        <section className="ppm-bg-stage">
          <div className="ppm-topbar">
            <div className="ppm-file-meta">
              <span className="ppm-badge">
                {activePreset.label} ({activePreset.sub}) · 1200px wide
              </span>
              {bgRemoved && <span className="ppm-clean-pill">Background Removed</span>}

              <label className="ppm-rename-field" title="Output file name">
                <input
                  type="text"
                  className="ppm-filename-input"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  placeholder="File name"
                  aria-label="Output file name"
                />
                <span className="ppm-ext-chip">.{exportFormat}</span>
              </label>
            </div>

            <div className="ppm-top-actions">
              <Button variant="outline" size="md" onClick={() => setStep(STEPS.CROP)}>
                Adjust Crop
              </Button>
              <Button variant="secondary" size="md" onClick={resetAll}>
                New Photo
              </Button>
            </div>
          </div>

          <div className="ppm-bg-grid">
            {/* Preview Column */}
            <div className="ppm-preview-col">
              <span className="ppm-col-label">
                {exportLayout === 'sheet' ? '4×6 Print Sheet (8 Photos)' : 'Photo Preview'}
              </span>

              {exportLayout === 'single' ? (
                <div
                  className={`ppm-passport-frame ${
                    bgColor === 'transparent' ? 'ppm-checker' : ''
                  }`}
                  style={{
                    backgroundColor: bgColor === 'transparent' ? undefined : bgColor,
                    aspectRatio: `${previewAspect}`,
                  }}
                >
                  <img src={resultImage} alt="Passport photo preview" className="ppm-passport-img" />
                </div>
              ) : (
                <div className="ppm-sheet-preview">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="ppm-sheet-cell"
                      style={{
                        backgroundColor: bgColor === 'transparent' ? '#FFFFFF' : bgColor,
                        aspectRatio: `${previewAspect}`,
                      }}
                    >
                      <img src={resultImage} alt="" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Controls Column */}
            <div className="ppm-controls-col">
              <div className="ppm-ctrl-group">
                <span className="ppm-ctrl-label">Background Color</span>
                <div className="ppm-swatch-grid">
                  {BG_PRESETS.map(({ color, label }) => (
                    <button
                      key={color}
                      type="button"
                      className={`ppm-swatch ${color === 'transparent' ? 'ppm-checker' : ''} ${
                        bgColor === color ? 'selected' : ''
                      }`}
                      style={color === 'transparent' ? undefined : { backgroundColor: color }}
                      onClick={() => setBgColor(color)}
                      title={label}
                      aria-label={label}
                    />
                  ))}
                </div>

                <label className="ppm-custom-color">
                  <input
                    type="color"
                    value={bgColor === 'transparent' ? '#FFFFFF' : bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                  />
                  <span>
                    Custom:{' '}
                    {bgColor === 'transparent' ? 'TRANSPARENT' : bgColor.toUpperCase()}
                  </span>
                </label>
              </div>

              <div className="ppm-ctrl-group">
                <span className="ppm-ctrl-label">Export Layout</span>
                <div className="ppm-pill-row">
                  <Button
                    variant={exportLayout === 'single' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setExportLayout('single')}
                  >
                    Single Photo
                  </Button>
                  <Button
                    variant={exportLayout === 'sheet' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setExportLayout('sheet')}
                  >
                    4×6 Print Sheet (8×)
                  </Button>
                </div>
              </div>

              <div className="ppm-ctrl-group">
                <span className="ppm-ctrl-label">File Format</span>
                <div className="ppm-pill-row">
                  <Button
                    variant={exportFormat === 'png' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setExportFormat('png')}
                  >
                    PNG (Lossless)
                  </Button>
                  <Button
                    variant={exportFormat === 'jpg' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setExportFormat('jpg')}
                  >
                    JPG (Print Ready)
                  </Button>
                </div>
              </div>

              <Button variant="primary" size="lg" fullWidth onClick={handleDownload}>
                Download {exportLayout === 'sheet' ? 'Print Sheet' : 'Passport Photo'} (.
                {exportFormat.toUpperCase()})
              </Button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
