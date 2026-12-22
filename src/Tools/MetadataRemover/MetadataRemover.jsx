import React, { useState, useRef, useEffect, useCallback } from 'react';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import {
  formatBytes,
  isSupportedMetadataFile,
  inspectFileMetadata,
  stripFileMetadata,
  getCleanExtension,
} from './metadataEngine';
import './MetadataRemover.css';

function getDefaultBase(name) {
  const base = (name || 'file').replace(/\.[^/.]+$/, '').trim();
  return `${base || 'file'}-clean`;
}

export default function MetadataRemover() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [outputName, setOutputName] = useState('file-clean');

  const [inspection, setInspection] = useState(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isStripping, setIsStripping] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const previewUrlRef = useRef(null);
  const cleanUrlRef = useRef(null);

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  }, []);

  const revokeClean = useCallback(() => {
    if (cleanUrlRef.current) {
      URL.revokeObjectURL(cleanUrlRef.current);
      cleanUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokePreview();
      revokeClean();
    };
  }, [revokePreview, revokeClean]);

  const handleUpload = async (selectedFile) => {
    if (!selectedFile) return;
    const { valid, isImg } = isSupportedMetadataFile(selectedFile);
    if (!valid) {
      setError('Unsupported file format. Please upload a JPG, PNG, WebP, or PDF file.');
      return;
    }

    revokePreview();
    revokeClean();

    setFile(selectedFile);
    setOutputName(getDefaultBase(selectedFile.name));
    setResult(null);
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

  const triggerDownload = (url, ext) => {
    const safeName = (outputName || 'file-clean').trim() || 'file-clean';
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleStripAll = async () => {
    if (!file) return;
    setIsStripping(true);
    setError('');

    try {
      const out = await stripFileMetadata(file);
      revokeClean();
      const url = URL.createObjectURL(out.blob);
      cleanUrlRef.current = url;
      const ext = getCleanExtension(file, out.blob);

      setResult({
        url,
        ext,
        size: out.blob.size,
        methodLabel: out.methodLabel,
        verifiedTags: out.verified?.tags || [],
      });
    } catch (err) {
      setError(
        err?.message?.includes('encrypted')
          ? 'This PDF is encrypted. Unlock it in PDF Lock & Unlock first, then remove metadata.'
          : err?.message || 'Failed to strip metadata from this file.'
      );
    } finally {
      setIsStripping(false);
    }
  };

  const handleReset = () => {
    revokePreview();
    revokeClean();
    setFile(null);
    setPreviewUrl(null);
    setInspection(null);
    setResult(null);
    setError('');
  };

  const activeTags = result ? result.verifiedTags : inspection?.tags || [];
  const hasGps = (inspection?.tags || []).some((t) => t.category === 'GPS Location');
  const activeExt = result
    ? result.ext
    : file
    ? getCleanExtension(file, null)
    : 'png';

  return (
    <div className="tool-container mdr-page">
      <div className="tool-header-card">
        <h2>Metadata Remover</h2>
        <p>Strip EXIF, GPS location, camera details, AI tags, and PDF metadata for private sharing</p>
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
            id="metadata-remover-upload"
            accept="image/*,.pdf,application/pdf"
            onUpload={handleUpload}
            title="Upload Image or PDF to Clean"
            subtitle="Supports JPG, PNG, WebP, and PDF documents"
            limitText="100% browser-side · Lossless stripping · Zero uploads"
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

              <label className="mdr-rename-field" title="Clean output file name">
                <input
                  type="text"
                  className="mdr-filename-input"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  placeholder="Clean file name"
                  aria-label="Clean output file name"
                />
                <span className="mdr-ext-chip">.{activeExt}</span>
              </label>
            </div>

            <div className="mdr-top-actions">
              <Button variant="secondary" size="md" onClick={handleReset}>
                New File
              </Button>
              {result && (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => triggerDownload(result.url, result.ext)}
                >
                  Download Clean .{result.ext.toUpperCase()}
                </Button>
              )}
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
                <span className="mdr-col-label">
                  {result ? 'Cleaned Output Verified' : 'Source Preview'}
                </span>
                {hasGps && !result && (
                  <span className="mdr-warn-pill">GPS Location Found</span>
                )}
                {result && (
                  <span className="mdr-clean-pill">
                    {result.verifiedTags.length === 0
                      ? '0 Metadata Tags Left'
                      : `${result.verifiedTags.length} Tags Remaining`}
                  </span>
                )}
              </div>

              {previewUrl ? (
                <div className="mdr-image-stage">
                  <img src={previewUrl} alt="Uploaded file preview" />
                </div>
              ) : (
                <div className="mdr-pdf-stage">
                  <span className="mdr-pdf-chip">PDF DOCUMENT</span>
                  <p className="mdr-pdf-name">{file.name}</p>
                  <p className="mdr-pdf-sub">
                    {inspection?.pageCount || 0} pages · {formatBytes(result ? result.size : file.size)}
                  </p>
                </div>
              )}

              {result && (
                <p className="mdr-method-note">
                  {result.methodLabel} · Size: {formatBytes(file.size)} → {formatBytes(result.size)}
                </p>
              )}
            </div>

            <div className="mdr-controls-col">
              <div className="mdr-col-head">
                <span className="mdr-col-label">
                  {result
                    ? 'After Cleanup Inspection'
                    : isInspecting
                    ? 'Scanning Metadata...'
                    : `Detected Metadata (${activeTags.length})`}
                </span>
              </div>

              <div className="mdr-tags-list">
                {isInspecting ? (
                  <p className="mdr-empty-msg">Inspecting file headers and embedded tags...</p>
                ) : activeTags.length === 0 ? (
                  <div className="mdr-empty-clean">
                    <strong>
                      {result
                        ? 'All detectable metadata has been removed.'
                        : 'No embedded metadata tags were detected.'}
                    </strong>
                    <span>
                      {result
                        ? 'Your file is clean and ready for private download.'
                        : 'You can still run cleanup to sanitize hidden application headers.'}
                    </span>
                  </div>
                ) : (
                  activeTags.map((tag, idx) => (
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

              <div className="mdr-actions-stack">
                {!result ? (
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    disabled={isInspecting || isStripping}
                    onClick={handleStripAll}
                  >
                    {isStripping
                      ? 'Removing Metadata...'
                      : `Remove All Metadata (${activeTags.length} Found)`}
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="primary"
                      size="lg"
                      fullWidth
                      onClick={() => triggerDownload(result.url, result.ext)}
                    >
                      Download Clean .{result.ext.toUpperCase()}
                    </Button>
                    <Button variant="secondary" size="md" fullWidth onClick={handleReset}>
                      Clean Another File
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
