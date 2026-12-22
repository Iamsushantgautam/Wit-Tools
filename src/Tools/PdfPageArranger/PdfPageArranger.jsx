import React, { useState, useRef, useEffect, useCallback } from 'react';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import {
  formatBytes,
  loadPdfPagesWithThumbnails,
  buildArrangedPdf,
} from './pdfPageArrangerEngine';
import './PdfPageArranger.css';

function defaultOutputName(name) {
  const base = (name || 'document').replace(/\.pdf$/i, '').trim();
  return `${base || 'document'}-arranged`;
}

export default function PdfPageArranger() {
  const [file, setFile] = useState(null);
  const [outputName, setOutputName] = useState('document-arranged');
  const [originalPages, setOriginalPages] = useState([]);
  const [pages, setPages] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadText, setLoadText] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const loadRunIdRef = useRef(0);
  const resultUrlRef = useRef(null);

  const revokeResult = useCallback(() => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
  }, []);

  useEffect(() => revokeResult, [revokeResult]);

  const clearResult = useCallback(() => {
    revokeResult();
    setResult(null);
  }, [revokeResult]);

  const handleUpload = async (selectedFile) => {
    if (!selectedFile) return;
    const isPdf =
      selectedFile.type === 'application/pdf' || /\.pdf$/i.test(selectedFile.name || '');
    if (!isPdf) {
      setError('Please select a valid PDF file.');
      return;
    }

    const runId = loadRunIdRef.current + 1;
    loadRunIdRef.current = runId;

    clearResult();
    setFile(selectedFile);
    setOutputName(defaultOutputName(selectedFile.name));
    setPages([]);
    setOriginalPages([]);
    setError('');
    setIsLoading(true);
    setLoadProgress(0);
    setLoadText('Reading PDF pages...');

    try {
      const loaded = await loadPdfPagesWithThumbnails(
        selectedFile,
        (pct, cur, total) => {
          if (loadRunIdRef.current !== runId) return;
          setLoadProgress(pct);
          setLoadText(`Rendering page ${cur} of ${total}...`);
        },
        () => loadRunIdRef.current !== runId
      );

      if (loadRunIdRef.current !== runId) return;
      setOriginalPages(loaded);
      setPages(loaded);
    } catch (err) {
      if (loadRunIdRef.current !== runId) return;
      setError(
        err?.name === 'PasswordException'
          ? 'This PDF is password-protected. Unlock it in PDF Lock & Unlock first.'
          : err?.message || 'Could not load PDF pages.'
      );
    } finally {
      if (loadRunIdRef.current === runId) {
        setIsLoading(false);
        setLoadText('');
      }
    }
  };

  const movePage = (index, delta) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= pages.length) return;
    setPages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
    clearResult();
  };

  const rotatePage = (index) => {
    setPages((prev) =>
      prev.map((p, idx) =>
        idx === index ? { ...p, rotation: (p.rotation + 90) % 360 } : p
      )
    );
    clearResult();
  };

  const duplicatePage = (index) => {
    setPages((prev) => {
      const src = prev[index];
      if (!src) return prev;
      const clone = {
        ...src,
        id: `${src.id}-dup-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      };
      const copy = [...prev];
      copy.splice(index + 1, 0, clone);
      return copy;
    });
    clearResult();
  };

  const removePage = (index) => {
    if (pages.length <= 1) return;
    setPages((prev) => prev.filter((_, i) => i !== index));
    clearResult();
  };

  const handleReverseOrder = () => {
    setPages((prev) => [...prev].reverse());
    clearResult();
  };

  const handleRotateAll = () => {
    setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + 90) % 360 })));
    clearResult();
  };

  const handleResetOrder = () => {
    setPages(originalPages.map((p) => ({ ...p, rotation: 0 })));
    clearResult();
  };

  const handleDragStart = (index) => {
    setDragIndex(index);
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDrop = (e, dropIndex) => {
    e.preventDefault();
    if (dragIndex !== null && dragIndex !== dropIndex) {
      setPages((prev) => {
        const copy = [...prev];
        const [moved] = copy.splice(dragIndex, 1);
        copy.splice(dropIndex, 0, moved);
        return copy;
      });
      clearResult();
    }
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const triggerDownload = (url, name) => {
    const safeName = (name || 'document-arranged').trim() || 'document-arranged';
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSavePdf = async () => {
    if (!file || pages.length === 0) return;
    setIsSaving(true);
    setError('');
    clearResult();

    try {
      const outBlob = await buildArrangedPdf(file, pages);
      const url = URL.createObjectURL(outBlob);
      resultUrlRef.current = url;
      setResult({ url, size: outBlob.size, count: pages.length });
      triggerDownload(url, outputName);
    } catch (err) {
      setError(err?.message || 'Failed to build arranged PDF.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleNewFile = () => {
    loadRunIdRef.current += 1;
    clearResult();
    setFile(null);
    setPages([]);
    setOriginalPages([]);
    setIsLoading(false);
    setError('');
  };

  return (
    <div className="tool-container ppa-page">
      <div className="tool-header-card">
        <h2>PDF Page Arranger</h2>
        <p>Reorder, rotate, duplicate, or remove PDF pages with live previews in your browser</p>
      </div>

      {!file ? (
        <div className="ppa-upload-wrap">
          {error && (
            <div className="ppa-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}
          <Upload
            id="pdf-arranger-upload"
            accept="application/pdf"
            onUpload={handleUpload}
            title="Select PDF Document"
            subtitle="Drag pages into any order or rotate & remove individual pages"
            limitText="100% browser-side · Lossless vector export"
          />
        </div>
      ) : (
        <section className="ppa-workspace">
          <div className="ppa-topbar">
            <div className="ppa-file-meta">
              <span className="ppa-badge">
                {pages.length} {pages.length === 1 ? 'page' : 'pages'} · {formatBytes(file.size)}
              </span>

              <label className="ppa-rename-field" title="Output PDF name">
                <input
                  type="text"
                  className="ppa-filename-input"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  placeholder="PDF file name"
                  aria-label="Output PDF file name"
                />
                <span className="ppa-ext-chip">.pdf</span>
              </label>
            </div>

            <div className="ppa-top-actions">
              <Button variant="outline" size="sm" onClick={handleReverseOrder} disabled={isLoading || pages.length < 2}>
                Reverse
              </Button>
              <Button variant="outline" size="sm" onClick={handleRotateAll} disabled={isLoading || pages.length === 0}>
                Rotate All 90°
              </Button>
              <Button variant="outline" size="sm" onClick={handleResetOrder} disabled={isLoading || pages.length === 0}>
                Reset
              </Button>
              <Button variant="secondary" size="sm" onClick={handleNewFile}>
                New PDF
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSavePdf}
                disabled={isLoading || isSaving || pages.length === 0}
              >
                {isSaving ? 'Saving...' : 'Save PDF'}
              </Button>
            </div>
          </div>

          {error && (
            <div className="ppa-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}

          {result && (
            <div className="ppa-ready-bar">
              <span>
                Arranged PDF ready · {result.count} {result.count === 1 ? 'page' : 'pages'} ·{' '}
                {formatBytes(result.size)}
              </span>
              <Button
                variant="primary"
                size="sm"
                onClick={() => triggerDownload(result.url, outputName)}
              >
                Download Again
              </Button>
            </div>
          )}

          {isLoading ? (
            <div className="ppa-loading-stage">
              <div className="ppa-progress-head">
                <span>{loadText || 'Loading PDF...'}</span>
                <strong>{loadProgress}%</strong>
              </div>
              <div className="ppa-progress-track">
                <div className="ppa-progress-fill" style={{ width: `${loadProgress}%` }} />
              </div>
            </div>
          ) : (
            <div className="ppa-grid">
              {pages.map((item, idx) => (
                <article
                  key={item.id}
                  draggable
                  onDragStart={() => handleDragStart(idx)}
                  onDragOver={(e) => handleDragOver(e, idx)}
                  onDrop={(e) => handleDrop(e, idx)}
                  onDragEnd={handleDragEnd}
                  className={`ppa-card ${dragIndex === idx ? 'is-dragging' : ''} ${
                    dragOverIndex === idx && dragIndex !== idx ? 'is-drop-target' : ''
                  }`}
                >
                  <div className="ppa-card-head">
                    <span className="ppa-pos-pill">Page {idx + 1}</span>
                    <span className="ppa-orig-tag">
                      src #{item.originalNumber}
                      {item.rotation > 0 ? ` · ${item.rotation}°` : ''}
                    </span>
                  </div>

                  <div className="ppa-thumb-wrap">
                    <img
                      src={item.thumbnail}
                      alt={`Page ${item.originalNumber}`}
                      style={{ transform: `rotate(${item.rotation}deg)` }}
                      draggable={false}
                    />
                  </div>

                  <div className="ppa-card-actions">
                    <button
                      type="button"
                      className="ppa-icon-btn"
                      onClick={() => movePage(idx, -1)}
                      disabled={idx === 0}
                      title="Move earlier"
                      aria-label={`Move page ${idx + 1} left`}
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      className="ppa-icon-btn"
                      onClick={() => movePage(idx, 1)}
                      disabled={idx === pages.length - 1}
                      title="Move later"
                      aria-label={`Move page ${idx + 1} right`}
                    >
                      →
                    </button>
                    <button
                      type="button"
                      className="ppa-icon-btn"
                      onClick={() => rotatePage(idx)}
                      title="Rotate 90° clockwise"
                      aria-label={`Rotate page ${idx + 1}`}
                    >
                      ↻
                    </button>
                    <button
                      type="button"
                      className="ppa-icon-btn"
                      onClick={() => duplicatePage(idx)}
                      title="Duplicate page"
                      aria-label={`Duplicate page ${idx + 1}`}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className="ppa-icon-btn ppa-icon-danger"
                      onClick={() => removePage(idx)}
                      disabled={pages.length <= 1}
                      title="Delete page"
                      aria-label={`Delete page ${idx + 1}`}
                    >
                      ×
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {!isLoading && pages.length > 0 && (
            <div className="ppa-bottom-bar">
              <Button variant="primary" size="lg" onClick={handleSavePdf} disabled={isSaving}>
                {isSaving
                  ? 'Building Arranged PDF...'
                  : `Save & Download Arranged PDF (${pages.length} ${
                      pages.length === 1 ? 'Page' : 'Pages'
                    })`}
              </Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
