import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import {
  formatBytes,
  isSupportedMetadataFile,
  inspectFileMetadata,
} from '../MetadataRemover/metadataEngine';
import '../MetadataRemover/MetadataRemover.css';

export default function MetadataViewer() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [inspection, setInspection] = useState(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);
  const [error, setError] = useState('');

  const previewUrlRef = useRef(null);
  const copyTimerRef = useRef(null);

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokePreview();
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, [revokePreview]);

  const handleUpload = async (selectedFile) => {
    if (!selectedFile) return;
    const { valid, isImg } = isSupportedMetadataFile(selectedFile);
    if (!valid) {
      setError('Unsupported file format. Please upload a JPG, PNG, WebP, or PDF file.');
      return;
    }

    revokePreview();
    setFile(selectedFile);
    setFilterQuery('');
    setCopiedJson(false);
    setError('');
    setIsInspecting(true);

    if (isImg) {
      const url = URL.createObjectURL(selectedFile);
      previewUrlRef.current = url;
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }

    try {
      const info = await inspectFileMetadata(selectedFile);
      setInspection(info);
    } catch (err) {
      setError(err?.message || 'Could not inspect metadata in this file.');
      setInspection(null);
    } finally {
      setIsInspecting(false);
    }
  };

  const handleReset = () => {
    revokePreview();
    setFile(null);
    setPreviewUrl(null);
    setInspection(null);
    setFilterQuery('');
    setCopiedJson(false);
    setError('');
  };

  const allTags = useMemo(() => inspection?.tags || [], [inspection]);
  const categories = useMemo(
    () => new Set(allTags.map((t) => t.category)),
    [allTags]
  );
  const hasGps = allTags.some((t) => t.category === 'GPS Location');

  const filteredTags = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return allTags;
    return allTags.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.value.toLowerCase().includes(q)
    );
  }, [allTags, filterQuery]);

  const reportPayload = useMemo(() => {
    if (!file || !inspection) return null;
    return {
      fileName: file.name,
      format: inspection.format,
      fileSizeBytes: inspection.fileSize,
      ...(inspection.width ? { dimensions: { width: inspection.width, height: inspection.height } } : {}),
      ...(inspection.pageCount ? { pageCount: inspection.pageCount } : {}),
      hasGpsLocation: hasGps,
      totalTags: allTags.length,
      metadata: allTags.map(({ category, label, value }) => ({ category, label, value })),
    };
  }, [file, inspection, hasGps, allTags]);

  const handleCopyJson = async () => {
    if (!reportPayload) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(reportPayload, null, 2));
      setCopiedJson(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      setError('Clipboard permission denied.');
    }
  };

  const handleDownloadJson = () => {
    if (!reportPayload || !file) return;
    const blob = new Blob([JSON.stringify(reportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const base = (file.name || 'metadata').replace(/\.[^/.]+$/, '').trim() || 'metadata';
    const link = document.createElement('a');
    link.href = url;
    link.download = `${base}-metadata.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  return (
    <div className="tool-container mdr-page">
      <div className="tool-header-card">
        <h2>Metadata Viewer</h2>
        <p>Inspect hidden EXIF, GPS location coordinates, camera settings, AI tags, and PDF properties locally</p>
      </div>

      {!file ? (
        <div className="mdr-upload-wrap">
          {error && (
            <div className="mdr-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}
          <Upload
            id="metadata-viewer-upload"
            accept="image/*,.pdf,application/pdf"
            onUpload={handleUpload}
            title="Upload Image or PDF to Inspect"
            subtitle="Supports JPG, PNG, WebP, and PDF documents"
            limitText="100% browser-side · Read-only inspection · Zero uploads"
          />
        </div>
      ) : (
        <section className="mdr-workspace">
          <div className="mdr-topbar">
            <div className="mdr-file-meta">
              <span className="mdr-badge">
                {inspection?.format || 'FILE'}
                {inspection?.width ? ` · ${inspection.width} × ${inspection.height} px` : ''}
                {inspection?.pageCount
                  ? ` · ${inspection.pageCount} ${inspection.pageCount === 1 ? 'page' : 'pages'}`
                  : ''}
                {` · ${formatBytes(file.size)}`}
              </span>
              {hasGps && <span className="mdr-warn-pill">GPS Location Found</span>}
            </div>

            <div className="mdr-top-actions">
              <Button
                variant="outline"
                size="md"
                onClick={handleCopyJson}
                disabled={!reportPayload}
              >
                {copiedJson ? 'Copied JSON!' : 'Copy JSON'}
              </Button>
              <Button variant="secondary" size="md" onClick={handleReset}>
                Inspect Another
              </Button>
            </div>
          </div>

          {error && (
            <div className="mdr-error-banner" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}

          <div className="mdr-studio-grid">
            <div className="mdr-preview-col">
              <div className="mdr-col-head">
                <span className="mdr-col-label">File Summary</span>
              </div>

              {previewUrl ? (
                <div className="mdr-image-stage">
                  <img src={previewUrl} alt="Inspected file preview" />
                </div>
              ) : (
                <div className="mdr-pdf-stage">
                  <span className="mdr-pdf-chip">PDF DOCUMENT</span>
                  <p className="mdr-pdf-name">{file.name}</p>
                  <p className="mdr-pdf-sub">
                    {inspection?.pageCount || 0} pages · {formatBytes(file.size)}
                  </p>
                </div>
              )}

              <div className="mdr-summary-grid">
                <div className="mdr-summary-stat">
                  <strong>{allTags.length}</strong>
                  <span>Total Tags</span>
                </div>
                <div className="mdr-summary-stat">
                  <strong>{categories.size}</strong>
                  <span>Categories</span>
                </div>
                <div className="mdr-summary-stat">
                  <strong>{hasGps ? 'Yes' : 'No'}</strong>
                  <span>GPS Embedded</span>
                </div>
              </div>

              <div className="mdr-actions-stack">
                <Button
                  variant="primary"
                  size="md"
                  fullWidth
                  onClick={handleDownloadJson}
                  disabled={!reportPayload}
                >
                  Download JSON Report
                </Button>
                <div className="mdr-top-actions">
                  <Button to="/metadata-editor" variant="outline" size="sm" fullWidth>
                    Open Metadata Editor
                  </Button>
                  <Button to="/metadata-remover" variant="outline" size="sm" fullWidth>
                    Open Metadata Remover
                  </Button>
                </div>
              </div>
            </div>

            <div className="mdr-controls-col">
              <div className="mdr-col-head">
                <span className="mdr-col-label">
                  {isInspecting
                    ? 'Scanning Metadata...'
                    : `Inspected Tags (${filteredTags.length}${
                        filterQuery ? ` of ${allTags.length}` : ''
                      })`}
                </span>
              </div>

              {allTags.length > 0 && (
                <input
                  type="search"
                  className="input-field mdr-search-input"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Filter by tag name, category, or value..."
                  aria-label="Filter metadata tags"
                />
              )}

              <div className="mdr-tags-list">
                {isInspecting ? (
                  <p className="mdr-empty-msg">Inspecting file headers and embedded tags...</p>
                ) : allTags.length === 0 ? (
                  <div className="mdr-empty-clean">
                    <strong>No embedded metadata tags found.</strong>
                    <span>This file appears clean of EXIF, GPS, PNG text, and PDF Info tags.</span>
                  </div>
                ) : filteredTags.length === 0 ? (
                  <p className="mdr-empty-msg">No tags match &ldquo;{filterQuery}&rdquo;.</p>
                ) : (
                  filteredTags.map((tag, idx) => (
                    <div key={`${tag.label}-${idx}`} className="mdr-tag-row">
                      <div className="mdr-tag-left">
                        <span
                          className={`mdr-tag-cat ${
                            tag.category === 'GPS Location' ? 'mdr-tag-cat-warn' : ''
                          }`}
                        >
                          {tag.category}
                        </span>
                        <span className="mdr-tag-name">{tag.label}</span>
                      </div>
                      <span className="mdr-tag-val" title={tag.value}>
                        {tag.value}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
