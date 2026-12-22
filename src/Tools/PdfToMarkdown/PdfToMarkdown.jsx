import React, { useState, useCallback, useRef } from 'react';
import { saveAs } from 'file-saver';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import { inspectPdfDocument, convertPdfToMarkdown } from './pdfToMarkdownEngine';
import './PdfToMarkdown.css';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function defaultOutputName(name) {
  const base = (name || 'document').replace(/\.pdf$/i, '').trim();
  return base || 'document';
}

export default function PdfToMarkdown() {
  const [file, setFile] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [outputName, setOutputName] = useState('document');

  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const activeRunIdRef = useRef(0);

  const runConversion = useCallback(async (targetFile, runId) => {
    setIsConverting(true);
    setError(null);
    setResult(null);
    setCopied(false);
    setProgress(0);
    setStatusText('Reading PDF...');

    try {
      const info = await inspectPdfDocument(targetFile);
      if (activeRunIdRef.current !== runId) return;
      setPageCount(info.numPages);

      const converted = await convertPdfToMarkdown({
        file: targetFile,
        onProgress: (pct, cur, total) => {
          if (activeRunIdRef.current !== runId) return;
          setProgress(pct);
          setStatusText(`Converting page ${cur} of ${total}...`);
        },
      });
      if (activeRunIdRef.current !== runId) return;
      if (!converted.markdown.trim()) {
        setError('No selectable text was found in this PDF (it may be scanned images only).');
      }
      setResult(converted);
    } catch (err) {
      if (activeRunIdRef.current !== runId) return;
      setError(err?.message || 'Could not convert this PDF. It may be encrypted or corrupted.');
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
      const isPdf =
        selectedFile.type === 'application/pdf' || /\.pdf$/i.test(selectedFile.name || '');
      if (!isPdf) {
        setError('Please upload a valid PDF file.');
        return;
      }

      const runId = activeRunIdRef.current + 1;
      activeRunIdRef.current = runId;

      setFile(selectedFile);
      setPageCount(0);
      setOutputName(defaultOutputName(selectedFile.name));
      runConversion(selectedFile, runId);
    },
    [runConversion]
  );

  const handleDownloadMd = () => {
    if (!result?.mdBlob) return;
    const safeName = outputName.trim().replace(/[<>:"/\\|?*]+/g, '-') || 'document';
    saveAs(result.mdBlob, `${safeName}.md`);
  };

  const handleCopyMarkdown = async () => {
    if (!result?.markdown) return;
    try {
      await navigator.clipboard.writeText(result.markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not copy to clipboard. Use Download .MD instead.');
    }
  };

  const handleReset = () => {
    activeRunIdRef.current += 1;
    setFile(null);
    setPageCount(0);
    setResult(null);
    setError(null);
    setCopied(false);
    setIsConverting(false);
    setProgress(0);
    setStatusText('');
  };

  return (
    <div className="tool-container ptm-page">
      <div className="tool-header-card">
        <h2>PDF to Markdown</h2>
        <p>Convert PDF documents into clean Markdown (.md) files instantly</p>
      </div>

      {!file ? (
        <div className="ptm-upload-wrap">
          <Upload
            id="pdf-to-markdown-upload"
            accept="application/pdf"
            onUpload={handleFileSelected}
            title="Select PDF file"
            subtitle="Drop your PDF to convert straight to Markdown (.md)"
            limitText="Output: .MD (GitHub / Docs Markdown)"
          />
          {error && (
            <div className="ptm-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError(null)}>
                ×
              </Button>
            </div>
          )}
        </div>
      ) : (
        <section className="ptm-center-stage">
          <div className="ptm-file-meta">
            <span className="ptm-badge">
              PDF{pageCount ? ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}` : ''} · {formatBytes(file.size)}
            </span>
            <label className="ptm-rename-field" title="Output Markdown filename">
              <input
                type="text"
                className="ptm-filename-input"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                placeholder="Output file name"
                aria-label="Output Markdown filename"
              />
              <span className="ptm-ext-chip">.md</span>
            </label>
          </div>

          {error && (
            <div className="ptm-error-banner" role="alert">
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
            <div className="ptm-progress-wrap">
              <div className="ptm-progress-head">
                <span>{statusText || 'Converting PDF...'}</span>
                <strong>{progress}%</strong>
              </div>
              <div className="ptm-progress-track">
                <div className="ptm-progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : (
            result?.markdown && (
              <p className="ptm-ready-note">
                Markdown ready · {result.totalWords.toLocaleString()} words ({formatBytes(result.mdBlob.size)})
              </p>
            )
          )}

          <div className="ptm-center-actions">
            <Button
              variant="primary"
              size="lg"
              onClick={handleDownloadMd}
              disabled={isConverting || !result?.markdown}
            >
              {isConverting ? 'Converting...' : 'Download .MD'}
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={handleCopyMarkdown}
              disabled={isConverting || !result?.markdown}
            >
              {copied ? 'Copied!' : 'Copy Markdown'}
            </Button>
            <Button variant="secondary" size="lg" onClick={handleReset}>
              New PDF
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
