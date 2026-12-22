import React, { useState, useCallback, useRef } from 'react';
import { saveAs } from 'file-saver';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import { inspectPdfDocument, convertPdfToWordDocx } from './pdfToWordEngine';
import './PdfToWord.css';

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

export default function PdfToWord() {
  const [file, setFile] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [outputName, setOutputName] = useState('document');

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
    setStatusText('Reading PDF...');

    try {
      const info = await inspectPdfDocument(targetFile);
      if (activeRunIdRef.current !== runId) return;
      setPageCount(info.numPages);

      const converted = await convertPdfToWordDocx({
        file: targetFile,
        mode: 'editable',
        includePageBreaks: true,
        onProgress: (pct, cur, total) => {
          if (activeRunIdRef.current !== runId) return;
          setProgress(pct);
          setStatusText(`Converting page ${cur} of ${total}...`);
        },
      });
      if (activeRunIdRef.current !== runId) return;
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

  const handleDownloadDocx = () => {
    if (!result?.docxBlob) return;
    const safeName = outputName.trim().replace(/[<>:"/\\|?*]+/g, '-') || 'document';
    saveAs(result.docxBlob, `${safeName}.docx`);
  };

  const handleReset = () => {
    activeRunIdRef.current += 1;
    setFile(null);
    setPageCount(0);
    setResult(null);
    setError(null);
    setIsConverting(false);
    setProgress(0);
    setStatusText('');
  };

  return (
    <div className="tool-container ptw-page">
      <div className="tool-header-card">
        <h2>PDF to Word</h2>
        <p>Convert PDF documents into Word (.docx) files instantly</p>
      </div>

      {!file ? (
        <div className="ptw-upload-wrap">
          <Upload
            id="pdf-to-word-upload"
            accept="application/pdf"
            onUpload={handleFileSelected}
            title="Select PDF file"
            subtitle="Drop your PDF to convert straight to Word (.docx)"
            limitText="Output: .DOCX (Microsoft Word)"
          />
          {error && (
            <div className="ptw-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError(null)}>
                ×
              </Button>
            </div>
          )}
        </div>
      ) : (
        <section className="ptw-center-stage">
          <div className="ptw-file-meta">
            <span className="ptw-badge">
              PDF{pageCount ? ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}` : ''} · {formatBytes(file.size)}
            </span>
            <label className="ptw-rename-field" title="Output Word filename">
              <input
                type="text"
                className="ptw-filename-input"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                placeholder="Output file name"
                aria-label="Output Word filename"
              />
              <span className="ptw-ext-chip">.docx</span>
            </label>
          </div>

          {error && (
            <div className="ptw-error-banner" role="alert">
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
            <div className="ptw-progress-wrap">
              <div className="ptw-progress-head">
                <span>{statusText || 'Converting PDF...'}</span>
                <strong>{progress}%</strong>
              </div>
              <div className="ptw-progress-track">
                <div className="ptw-progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : (
            result?.docxBlob && (
              <p className="ptw-ready-note">
                Your Word document is ready ({formatBytes(result.docxBlob.size)})
              </p>
            )
          )}

          <div className="ptw-center-actions">
            <Button
              variant="primary"
              size="lg"
              onClick={handleDownloadDocx}
              disabled={isConverting || !result?.docxBlob}
            >
              {isConverting ? 'Converting...' : 'Download .DOCX'}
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
