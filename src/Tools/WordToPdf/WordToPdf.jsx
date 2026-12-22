import React, { useState, useCallback, useRef } from 'react';
import { saveAs } from 'file-saver';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import { inspectDocxFile, convertWordToPdf } from './wordToPdfEngine';
import './WordToPdf.css';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function defaultOutputName(name) {
  const base = (name || 'document').replace(/\.(docx?|doc)$/i, '').trim();
  return base || 'document';
}

export default function WordToPdf() {
  const [file, setFile] = useState(null);
  const [outputName, setOutputName] = useState('document');

  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const activeRunIdRef = useRef(0);

  const runConversion = useCallback(async (targetFile, runId) => {
    setIsConverting(true);
    setError(null);
    setResult(null);
    setProgress(0);

    try {
      await inspectDocxFile(targetFile);
      if (activeRunIdRef.current !== runId) return;

      const converted = await convertWordToPdf({
        file: targetFile,
        onProgress: (pct) => {
          if (activeRunIdRef.current !== runId) return;
          setProgress(pct);
        },
      });
      if (activeRunIdRef.current !== runId) return;
      setResult(converted);
    } catch (err) {
      if (activeRunIdRef.current !== runId) return;
      setError(err?.message || 'Could not convert this Word document.');
    } finally {
      if (activeRunIdRef.current === runId) {
        setIsConverting(false);
      }
    }
  }, []);

  const handleFileSelected = useCallback(
    (selectedFile) => {
      if (!selectedFile) return;
      const fileName = selectedFile.name || '';
      if (/\.doc$/i.test(fileName)) {
        setError('Legacy .DOC binary format is not supported in browser. Please save as .DOCX and upload again.');
        return;
      }
      const isDocx =
        /\.docx$/i.test(fileName) ||
        selectedFile.type ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      if (!isDocx) {
        setError('Please upload a valid Word (.docx) file.');
        return;
      }

      const runId = activeRunIdRef.current + 1;
      activeRunIdRef.current = runId;

      setFile(selectedFile);
      setOutputName(defaultOutputName(fileName));
      runConversion(selectedFile, runId);
    },
    [runConversion]
  );

  const handleDownloadPdf = () => {
    if (!result?.pdfBlob) return;
    const safeName = outputName.trim().replace(/[<>:"/\\|?*]+/g, '-') || 'document';
    saveAs(result.pdfBlob, `${safeName}.pdf`);
  };

  const handleReset = () => {
    activeRunIdRef.current += 1;
    setFile(null);
    setResult(null);
    setError(null);
    setIsConverting(false);
    setProgress(0);
  };

  return (
    <div className="tool-container wtp-page">
      <div className="tool-header-card">
        <h2>Word to PDF</h2>
        <p>Convert Word (.docx) documents into PDF files instantly</p>
      </div>

      {!file ? (
        <div className="wtp-upload-wrap">
          <Upload
            id="word-to-pdf-upload"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onUpload={handleFileSelected}
            title="Select DOCX file"
            subtitle="Drop your Word document to convert straight to PDF"
            limitText="Format: .DOCX · Output: .PDF"
          />
          {error && (
            <div className="wtp-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError(null)}>
                ×
              </Button>
            </div>
          )}
        </div>
      ) : (
        <section className="wtp-center-stage">
          <div className="wtp-file-meta">
            <span className="wtp-badge">
              DOCX{result?.pageCount ? ` · ${result.pageCount} ${result.pageCount === 1 ? 'page' : 'pages'}` : ''} · {formatBytes(file.size)}
            </span>
            <label className="wtp-rename-field" title="Output PDF filename">
              <input
                type="text"
                className="wtp-filename-input"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                placeholder="Output file name"
                aria-label="Output PDF filename"
              />
              <span className="wtp-ext-chip">.pdf</span>
            </label>
          </div>

          {error && (
            <div className="wtp-error-banner" role="alert">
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
            <div className="wtp-progress-wrap">
              <div className="wtp-progress-head">
                <span>Converting Word to PDF...</span>
                <strong>{progress}%</strong>
              </div>
              <div className="wtp-progress-track">
                <div className="wtp-progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : (
            result?.pdfBlob && (
              <p className="wtp-ready-note">
                Your PDF document is ready ({formatBytes(result.pdfBlob.size)})
              </p>
            )
          )}

          <div className="wtp-center-actions">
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
