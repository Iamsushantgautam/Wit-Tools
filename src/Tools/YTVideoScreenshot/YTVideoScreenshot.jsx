import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import './YTVideoScreenshot.css';

const FORMAT_OPTIONS = [
  { id: 'jpeg', mime: 'image/jpeg', ext: 'jpg', label: 'JPG' },
  { id: 'png', mime: 'image/png', ext: 'png', label: 'PNG' },
];

function extractYoutubeId(url) {
  const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*).*/;
  const match = (url || '').match(regExp);
  return match && match[2]?.length === 11 ? match[2] : null;
}

function formatTime(seconds) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function canvasToBlobAsync(canvas, mime, quality = 0.92) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Frame encoding failed.'));
        },
        mime,
        mime === 'image/jpeg' ? quality : undefined
      );
    } catch (err) {
      reject(err);
    }
  });
}

let frameSeq = 0;

export default function YTVideoScreenshot() {
  const [videoFile, setVideoFile] = useState(null);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoSrc, setVideoSrc] = useState(null);
  const [youtubeId, setYoutubeId] = useState(null);

  const [videoMeta, setVideoMeta] = useState({ duration: 0, width: 0, height: 0 });
  const [intervalSec, setIntervalSec] = useState(5);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [outputFormat, setOutputFormat] = useState('jpeg'); // 'jpeg' | 'png'

  const [isProcessing, setIsProcessing] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [progress, setProgress] = useState(0);
  const [screenshots, setScreenshots] = useState([]);
  const [error, setError] = useState('');

  const videoRef = useRef(null);
  const videoObjectUrlRef = useRef(null);
  const frameUrlsRef = useRef([]);
  const cancelRef = useRef(false);

  const revokeVideoUrl = useCallback(() => {
    if (videoObjectUrlRef.current) {
      URL.revokeObjectURL(videoObjectUrlRef.current);
      videoObjectUrlRef.current = null;
    }
  }, []);

  const revokeFrames = useCallback(() => {
    frameUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    frameUrlsRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      revokeVideoUrl();
      revokeFrames();
    };
  }, [revokeVideoUrl, revokeFrames]);

  const handleFileUpload = (selectedFile) => {
    if (!selectedFile) return;
    const isVideo =
      selectedFile.type?.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v|mkv|ogg|avi)$/i.test(selectedFile.name || '');

    if (!isVideo) {
      setError('Unsupported file format. Please select an MP4, WebM, MOV, or MKV video.');
      return;
    }

    cancelRef.current = true;
    revokeVideoUrl();
    revokeFrames();

    const url = URL.createObjectURL(selectedFile);
    videoObjectUrlRef.current = url;

    setVideoFile(selectedFile);
    setVideoSrc(url);
    setYoutubeId(null);
    setVideoMeta({ duration: 0, width: 0, height: 0 });
    setStartSec(0);
    setEndSec(0);
    setScreenshots([]);
    setProgress(0);
    setError('');
  };

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    const clean = videoUrlInput.trim();
    if (!clean) {
      setError('Paste a direct MP4/WebM video URL or a YouTube link.');
      return;
    }

    cancelRef.current = true;
    revokeVideoUrl();
    revokeFrames();
    setError('');
    setScreenshots([]);
    setProgress(0);
    setVideoMeta({ duration: 0, width: 0, height: 0 });
    setStartSec(0);
    setEndSec(0);

    const ytId = extractYoutubeId(clean);
    if (ytId) {
      setYoutubeId(ytId);
      setVideoSrc(null);
      setVideoFile({ name: `youtube-${ytId}` });
    } else {
      setYoutubeId(null);
      setVideoSrc(clean);
      setVideoFile({ name: 'video-url' });
    }
  };

  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    const dur = Number.isFinite(v.duration) ? v.duration : 0;
    setVideoMeta({
      duration: dur,
      width: v.videoWidth || 0,
      height: v.videoHeight || 0,
    });
    setStartSec(0);
    setEndSec(Math.ceil(dur));
    setError('');
  };

  const captureSingleCanvasFrame = useCallback(async (video, formatId) => {
    if (!video.videoWidth || !video.videoHeight) {
      throw new Error('Video dimensions are unavailable yet. Wait a moment for the video to load.');
    }
    const fmt = FORMAT_OPTIONS.find((f) => f.id === formatId) || FORMAT_OPTIONS[0];
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await canvasToBlobAsync(canvas, fmt.mime, 0.92);
    const url = URL.createObjectURL(blob);
    frameUrlsRef.current.push(url);
    return {
      id: `frame-${++frameSeq}`,
      time: Number((video.currentTime || 0).toFixed(2)),
      blob,
      url,
      ext: fmt.ext,
    };
  }, []);

  const handleCaptureCurrentFrame = async () => {
    const video = videoRef.current;
    if (!video || youtubeId) return;
    setError('');
    try {
      const frame = await captureSingleCanvasFrame(video, outputFormat);
      setScreenshots((prev) => [...prev, frame]);
    } catch (err) {
      setError(
        err?.name === 'SecurityError'
          ? 'This remote video URL blocks cross-origin frame capture (CORS). Download the video and upload it directly.'
          : err?.message || 'Failed to capture current video frame.'
      );
    }
  };

  const seekVideoTo = (video, targetTime) =>
    new Promise((resolve, reject) => {
      if (Math.abs(video.currentTime - targetTime) < 0.01 && video.readyState >= 2) {
        resolve();
        return;
      }

      let finished = false;
      const cleanup = () => {
        video.removeEventListener('seeked', onSeeked);
        video.removeEventListener('error', onErr);
        clearTimeout(timer);
      };
      const onSeeked = () => {
        if (finished) return;
        finished = true;
        cleanup();
        resolve();
      };
      const onErr = () => {
        if (finished) return;
        finished = true;
        cleanup();
        reject(new Error('Could not decode video frame at this timestamp.'));
      };
      const timer = setTimeout(() => {
        if (finished) return;
        finished = true;
        cleanup();
        resolve();
      }, 4000);

      video.addEventListener('seeked', onSeeked);
      video.addEventListener('error', onErr);
      video.currentTime = targetTime;
    });

  const handleStartCapture = async () => {
    const video = videoRef.current;
    if (!video || youtubeId) return;

    const dur = Number.isFinite(video.duration) ? video.duration : 0;
    if (!dur || !video.videoWidth) {
      setError('Video is still loading or unsupported in this browser.');
      return;
    }

    const safeInterval = Math.max(0.25, Number(intervalSec) || 1);
    const rangeStart = Math.max(0, Math.min(dur, Number(startSec) || 0));
    const rawEnd = Number(endSec) > 0 ? Math.min(dur, Number(endSec)) : dur;
    const rangeEnd = Math.max(rangeStart, rawEnd);

    const timestamps = [];
    for (let t = rangeStart; t <= rangeEnd + 0.001; t += safeInterval) {
      timestamps.push(Math.min(dur, Number(t.toFixed(3))));
    }
    if (timestamps.length === 0) timestamps.push(rangeStart);

    cancelRef.current = false;
    revokeFrames();
    setScreenshots([]);
    setIsProcessing(true);
    setProgress(0);
    setError('');

    video.pause();

    try {
      for (let i = 0; i < timestamps.length; i++) {
        if (cancelRef.current) break;
        const target = timestamps[i];
        await seekVideoTo(video, target);
        if (cancelRef.current) break;

        const frame = await captureSingleCanvasFrame(video, outputFormat);
        setScreenshots((prev) => [...prev, frame]);
        setProgress(Math.round(((i + 1) / timestamps.length) * 100));
      }
    } catch (err) {
      setError(
        err?.name === 'SecurityError'
          ? 'Cross-origin restriction blocked frame capture for this URL. Upload the local video file instead.'
          : err?.message || 'Frame capture stopped unexpectedly.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelCapture = () => {
    cancelRef.current = true;
    setIsProcessing(false);
  };

  const handleRemoveFrame = (id) => {
    setScreenshots((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) {
        URL.revokeObjectURL(target.url);
        frameUrlsRef.current = frameUrlsRef.current.filter((u) => u !== target.url);
      }
      return prev.filter((f) => f.id !== id);
    });
  };

  const handleClearFrames = () => {
    revokeFrames();
    setScreenshots([]);
    setProgress(0);
  };

  const handleDownloadSingle = (frame) => {
    const base = (videoFile?.name || 'video').replace(/\.[^/.]+$/, '').trim() || 'video';
    saveAs(frame.blob, `${base}_${frame.time}s.${frame.ext}`);
  };

  const handleDownloadZip = async () => {
    if (screenshots.length === 0) return;
    setIsZipping(true);
    setError('');
    try {
      const zip = new JSZip();
      const folder = zip.folder('screenshots');
      screenshots.forEach((frame, idx) => {
        const padded = String(idx + 1).padStart(3, '0');
        folder.file(`frame_${padded}_${frame.time}s.${frame.ext}`, frame.blob);
      });
      const content = await zip.generateAsync({ type: 'blob' });
      const base = (videoFile?.name || 'video').replace(/\.[^/.]+$/, '').trim() || 'video';
      saveAs(content, `${base}-screenshots.zip`);
    } catch {
      setError('Could not create ZIP archive.');
    } finally {
      setIsZipping(false);
    }
  };

  const handleReset = () => {
    cancelRef.current = true;
    revokeVideoUrl();
    revokeFrames();
    setVideoSrc(null);
    setYoutubeId(null);
    setVideoFile(null);
    setVideoUrlInput('');
    setVideoMeta({ duration: 0, width: 0, height: 0 });
    setScreenshots([]);
    setProgress(0);
    setIsProcessing(false);
    setError('');
  };

  const estimatedFrames = useMemo(() => {
    if (!videoMeta.duration) return 0;
    const step = Math.max(0.25, Number(intervalSec) || 1);
    const start = Math.max(0, Math.min(videoMeta.duration, Number(startSec) || 0));
    const end =
      Number(endSec) > 0 ? Math.min(videoMeta.duration, Number(endSec)) : videoMeta.duration;
    if (end < start) return 1;
    return Math.floor((end - start) / step) + 1;
  }, [videoMeta.duration, intervalSec, startSec, endSec]);

  return (
    <div className="tool-container yts-page">
      <div className="tool-header-card">
        <h2>Video Screenshotter</h2>
        <p>Capture crisp frames from videos at custom intervals or grab the exact paused frame locally</p>
      </div>

      {!videoSrc && !youtubeId ? (
        <div className="yts-upload-wrap">
          {error && (
            <div className="yts-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}

          <Upload
            id="video-upload"
            accept="video/*"
            onUpload={handleFileUpload}
            title="Upload Video File"
            subtitle="Supports MP4, WebM, MOV, and local video files"
            limitText="100% browser-side · Capture single frames or bulk ZIP export"
          />

          <div className="yts-url-divider">
            <span>OR Load Direct Video URL / YouTube Preview</span>
          </div>

          <form onSubmit={handleUrlSubmit} className="yts-url-form">
            <input
              type="text"
              className="input-field yts-url-input"
              placeholder="Paste direct MP4 / WebM URL or YouTube link"
              value={videoUrlInput}
              onChange={(e) => setVideoUrlInput(e.target.value)}
              aria-label="Video URL"
            />
            <Button type="submit" variant="primary" size="md">
              Load Video
            </Button>
          </form>
        </div>
      ) : (
        <section className="yts-workspace">
          <div className="yts-topbar">
            <div className="yts-file-meta">
              <span className="yts-badge">
                {youtubeId ? 'YOUTUBE EMBED' : 'VIDEO'}
                {videoMeta.width > 0 ? ` · ${videoMeta.width} × ${videoMeta.height} px` : ''}
                {videoMeta.duration > 0 ? ` · ${formatTime(videoMeta.duration)}` : ''}
                {videoFile?.size ? ` · ${formatBytes(videoFile.size)}` : ''}
              </span>
            </div>

            <div className="yts-top-actions">
              <Button variant="secondary" size="md" onClick={handleReset}>
                New Video
              </Button>
              {screenshots.length > 0 && (
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleDownloadZip}
                  disabled={isZipping}
                >
                  {isZipping ? 'Zipping...' : `Download ZIP (${screenshots.length})`}
                </Button>
              )}
            </div>
          </div>

          {error && (
            <div className="yts-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}

          <div className="yts-studio-grid">
            {/* Left Column: Video Player + Captured Frames */}
            <div className="yts-main-col">
              <div className="yts-player-stage">
                {youtubeId ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${youtubeId}`}
                    title="YouTube video player"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <video
                    ref={videoRef}
                    src={videoSrc}
                    controls
                    preload="metadata"
                    crossOrigin={videoSrc?.startsWith('blob:') ? undefined : 'anonymous'}
                    onLoadedMetadata={handleLoadedMetadata}
                    onError={() =>
                      setError(
                        'Could not load video from this source. Check the format or upload a local video file.'
                      )
                    }
                  />
                )}

                {isProcessing && (
                  <div className="yts-processing-overlay">
                    <div className="yts-progress-label">Capturing frames... {progress}%</div>
                    <div className="yts-progress-track">
                      <div className="yts-progress-fill" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                )}
              </div>

              {screenshots.length > 0 && (
                <div className="yts-frames-section">
                  <div className="yts-col-head">
                    <span className="yts-col-label">
                      Captured Frames ({screenshots.length})
                    </span>
                    <button
                      type="button"
                      className="yts-clear-link"
                      onClick={handleClearFrames}
                    >
                      Clear Frames
                    </button>
                  </div>

                  <div className="yts-frames-grid">
                    {screenshots.map((frame) => (
                      <div key={frame.id} className="yts-frame-card">
                        <img
                          src={frame.url}
                          alt={`Frame at ${frame.time}s`}
                          onClick={() => handleDownloadSingle(frame)}
                          title="Click to download this frame"
                        />
                        <span className="yts-frame-time">{formatTime(frame.time)}</span>
                        <button
                          type="button"
                          className="yts-frame-remove"
                          onClick={() => handleRemoveFrame(frame.id)}
                          aria-label="Remove frame"
                          title="Remove frame"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Capture Controls */}
            <div className="yts-controls-col">
              <div className="yts-col-head">
                <span className="yts-col-label">Capture Settings</span>
                {estimatedFrames > 0 && !youtubeId && (
                  <span className="yts-est-pill">~{estimatedFrames} frames</span>
                )}
              </div>

              {youtubeId && (
                <div className="yts-notice-warn">
                  YouTube iframes block browser pixel capture due to cross-origin restrictions. Upload a local MP4/WebM file to capture screenshots.
                </div>
              )}

              <div className="yts-control-block">
                <label htmlFor="yts-interval" className="yts-field-label">
                  Capture Interval (Seconds)
                </label>
                <input
                  id="yts-interval"
                  type="number"
                  min="0.25"
                  max="3600"
                  step="0.25"
                  className="input-field yts-input"
                  value={intervalSec}
                  onChange={(e) =>
                    setIntervalSec(Math.max(0.25, Number(e.target.value) || 0.25))
                  }
                  disabled={Boolean(youtubeId)}
                />
              </div>

              {!youtubeId && videoMeta.duration > 0 && (
                <div className="yts-range-grid">
                  <div className="yts-control-block">
                    <label htmlFor="yts-start" className="yts-field-label">
                      Start (sec)
                    </label>
                    <input
                      id="yts-start"
                      type="number"
                      min="0"
                      max={Math.floor(videoMeta.duration)}
                      step="1"
                      className="input-field yts-input"
                      value={startSec}
                      onChange={(e) =>
                        setStartSec(Math.max(0, Number(e.target.value) || 0))
                      }
                    />
                  </div>
                  <div className="yts-control-block">
                    <label htmlFor="yts-end" className="yts-field-label">
                      End (sec)
                    </label>
                    <input
                      id="yts-end"
                      type="number"
                      min="0"
                      max={Math.ceil(videoMeta.duration)}
                      step="1"
                      className="input-field yts-input"
                      value={endSec}
                      onChange={(e) =>
                        setEndSec(Math.max(0, Number(e.target.value) || 0))
                      }
                    />
                  </div>
                </div>
              )}

              <div className="yts-control-block">
                <span className="yts-field-label">Output Format</span>
                <div className="yts-seg-group">
                  {FORMAT_OPTIONS.map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      className={`yts-seg-btn ${outputFormat === fmt.id ? 'active' : ''}`}
                      onClick={() => setOutputFormat(fmt.id)}
                      disabled={isProcessing}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="yts-actions-stack">
                {isProcessing ? (
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    onClick={handleCancelCapture}
                  >
                    Stop Capturing ({progress}%)
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={handleStartCapture}
                    disabled={Boolean(youtubeId) || !videoMeta.duration}
                  >
                    Capture Every {intervalSec}s
                  </Button>
                )}

                <Button
                  variant="outline"
                  size="md"
                  fullWidth
                  onClick={handleCaptureCurrentFrame}
                  disabled={isProcessing || Boolean(youtubeId) || !videoMeta.duration}
                >
                  Capture Current Frame
                </Button>

                {screenshots.length > 0 && (
                  <Button
                    variant="secondary"
                    size="md"
                    fullWidth
                    onClick={handleDownloadZip}
                    disabled={isZipping}
                  >
                    {isZipping
                      ? 'Building ZIP...'
                      : `Download ZIP (${screenshots.length} images)`}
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
