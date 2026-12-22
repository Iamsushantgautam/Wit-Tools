import React, { useState, useCallback, useRef } from 'react';
import { saveAs } from 'file-saver';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import { inspectPptxFile, convertPptxToPdf } from './pptToPdfEngine';
import './PptToPdf.css';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function defaultOutputName(name) {
  const base = (name || 'presentation').replace(/\.(pptx?|ppt)$/i, '').trim();
  return base || 'presentation';
}

export default function PptToPdf() {
  const [file, setFile] = useState(null);
  const [slideCount, setSlideCount] = useState(0);
  const [outputName, setOutputName] = useState('presentation');

  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const activeRunIdRef = useRef(0);

  const runConversion = useCallback(async (targetFile, runId) => {
    setIsConverting(true);
    setError(null);
    setResult(null);
    setProgress(0);
    setStatusText('Reading PowerPoint deck...');

    try {
      const info = await inspectPptxFile(targetFile);
      if (activeRunIdRef.current !== runId) return;
      setSlideCount(info.slideCount);

      const converted = await convertPptxToPdf({
        file: targetFile,
        onProgress: (pct, cur, total) => {
          if (activeRunIdRef.current !== runId) return;
          setProgress(pct);
          setStatusText(`Converting slide ${cur} of ${total}...`);
        },
      });
      if (activeRunIdRef.current !== runId) return;
      setResult(converted);
    } catch (err) {
      if (activeRunIdRef.current !== runId) return;
      setError(err?.message || 'Could not convert this presentation.');
    } finally {
      if (activeRunIdRef.current === runId) {
        setIsConverting(false);
        setStatusText('');
      }
    }
  }, []);

  const handleFileSelected = useCallback(
    (selectedFile) => {
      if (!selectedFile) return;
      const fileName = selectedFile.name || '';
      if (/\.ppt$/i.test(fileName)) {
        setError('Legacy .PPT binary format is not supported in browser. Please save as .PPTX and upload again.');
        return;
      }
      const isPptx =
        /\.pptx$/i.test(fileName) ||
        selectedFile.type ===
          'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      if (!isPptx) {
        setError('Please upload a valid PowerPoint (.pptx) file.');
        return;
      }

      const runId = activeRunIdRef.current + 1;
      activeRunIdRef.current = runId;

      setFile(selectedFile);
      setSlideCount(0);
      setOutputName(defaultOutputName(fileName));
      runConversion(selectedFile, runId);
    },
    [runConversion]
  );

  const handleDownloadPdf = () => {
    if (!result?.pdfBlob) return;
    const safeName = outputName.trim().replace(/[<>:"/\\|?*]+/g, '-') || 'presentation';
    saveAs(result.pdfBlob, `${safeName}.pdf`);
  };

  const handleReset = () => {
    activeRunIdRef.current += 1;
    setFile(null);
    setSlideCount(0);
    setResult(null);
    setError(null);
    setIsConverting(false);
    setProgress(0);
    setStatusText('');
  };

  return (
    <div className="tool-container ptp-page">
      <div className="tool-header-card">
        <h2>PowerPoint to PDF</h2>
        <p>Convert PowerPoint (.pptx) slides into PDF documents instantly</p>
      </div>

      {!file ? (
        <div className="ptp-upload-wrap">
          <Upload
            id="ppt-to-pdf-upload"
            accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            onUpload={handleFileSelected}
            title="Select PPTX file"
            subtitle="Drop your PowerPoint presentation to convert to PDF"
            limitText="Format: .PPTX · Output: .PDF"
          />
          {error && (
            <div className="ptp-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError(null)}>
                ×
              </Button>
            </div>
          )}
        </div>
      ) : (
        <section className="ptp-center-stage">
          <div className="ptp-file-meta">
            <span className="ptp-badge">
              PPTX{slideCount ? ` · ${slideCount} ${slideCount === 1 ? 'slide' : 'slides'}` : ''} · {formatBytes(file.size)}
            </span>
            <label className="ptp-rename-field" title="Output PDF filename">
              <input
                type="text"
                className="ptp-filename-input"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                placeholder="Output file name"
                aria-label="Output PDF filename"
              />
              <span className="ptp-ext-chip">.pdf</span>
            </label>
          </div>

          {error && (
            <div className="ptp-error-banner" role="alert">
              <span>{error}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const runId = activeRunIdRef.current + 1;
                  activeRunIdRef.current = runId;
                  runConversion(file, runId);
                }}
              >
                Retry
              </Button>
            </div>
          )}

          {isConverting ? (
            <div className="ptp-progress-wrap">
              <div className="ptp-progress-head">
                <span>{statusText || 'Converting PowerPoint...'}</span>
                <strong>{progress}%</strong>
              </div>
              <div className="ptp-progress-track">
                <div className="ptp-progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : (
            result?.pdfBlob && (
              <p className="ptp-ready-note">
                Your PDF document is ready ({formatBytes(result.pdfBlob.size)})
              </p>
            )
          )}

          <div className="ptp-center-actions">
            <Button
              variant="primary"
              size="lg"
              onClick={handleDownloadPdf}
              disabled={isConverting || !result?.pdfBlob}
            >
              {isConverting ? 'Converting...' : 'Download .PDF'}
            </Button>
            <Button variant="secondary" size="lg" onClick={handleReset}>
              New File
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
