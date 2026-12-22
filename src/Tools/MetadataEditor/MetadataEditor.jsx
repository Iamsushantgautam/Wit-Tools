import React, { useState, useRef, useEffect, useCallback } from 'react';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import {
  formatBytes,
  isSupportedMetadataFile,
  inspectFileMetadata,
  extractEditableFields,
  applyMetadataEdits,
  getCleanExtension,
} from '../MetadataRemover/metadataEngine';
import '../MetadataRemover/MetadataRemover.css';

const IMAGE_EDIT_FIELDS = [
  { key: 'description', label: 'Description / Title', placeholder: 'e.g. Product studio shot' },
  { key: 'author', label: 'Author / Artist', placeholder: 'e.g. Sushant Gautam' },
  { key: 'copyright', label: 'Copyright Notice', placeholder: 'e.g. © 2026 All rights reserved' },
  { key: 'software', label: 'Software / Editor', placeholder: 'e.g. Adobe Photoshop / Wit Tools' },
  { key: 'make', label: 'Camera Make', placeholder: 'e.g. Canon / Apple' },
  { key: 'model', label: 'Camera Model', placeholder: 'e.g. EOS R5 / iPhone 15' },
  { key: 'dateTime', label: 'Date Taken / Modified', placeholder: 'e.g. 2026:12:22 18:30:00' },
  { key: 'comment', label: 'Comment / Note', placeholder: 'Optional file comment' },
];

const PDF_EDIT_FIELDS = [
  { key: 'title', label: 'Document Title', placeholder: 'e.g. Project Proposal 2026' },
  { key: 'author', label: 'Author', placeholder: 'e.g. Sushant Gautam' },
  { key: 'subject', label: 'Subject', placeholder: 'Short description or topic' },
  { key: 'keywords', label: 'Keywords', placeholder: 'Comma-separated keywords (e.g. report, 2026)' },
  { key: 'creator', label: 'Creator Application', placeholder: 'e.g. Microsoft Word / Figma' },
  { key: 'producer', label: 'PDF Producer', placeholder: 'e.g. Acrobat Distiller' },
];

const LOCATION_EDIT_FIELDS = [
  { key: 'locationName', label: 'Location / Place Name', placeholder: 'e.g. New Delhi, India' },
  { key: 'latitude', label: 'GPS Latitude', placeholder: 'e.g. 28.6139 (-90 to 90)' },
  { key: 'longitude', label: 'GPS Longitude', placeholder: 'e.g. 77.2090 (-180 to 180)' },
  { key: 'altitude', label: 'GPS Altitude (m)', placeholder: 'e.g. 216' },
];

let customRowSeq = 0;
function toCustomRows(list) {
  if (!Array.isArray(list) || list.length === 0) return [];
  return list.map((item) => ({
    id: `cf-${++customRowSeq}`,
    key: item?.key || '',
    value: item?.value || '',
  }));
}

function getDefaultBase(name) {
  const base = (name || 'file').replace(/\.[^/.]+$/, '').trim();
  return `${base || 'file'}-edited`;
}

export default function MetadataEditor() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [outputName, setOutputName] = useState('file-edited');

  const [inspection, setInspection] = useState(null);
  const [editFields, setEditFields] = useState({});
  const [customFields, setCustomFields] = useState([]);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const previewUrlRef = useRef(null);
  const editedUrlRef = useRef(null);

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  }, []);

  const revokeEdited = useCallback(() => {
    if (editedUrlRef.current) {
      URL.revokeObjectURL(editedUrlRef.current);
      editedUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokePreview();
      revokeEdited();
    };
  }, [revokePreview, revokeEdited]);

  const handleUpload = async (selectedFile) => {
    if (!selectedFile) return;
    const { valid, isImg } = isSupportedMetadataFile(selectedFile);
    if (!valid) {
      setError('Unsupported file format. Please upload a JPG, PNG, WebP, or PDF file.');
      return;
    }

    revokePreview();
    revokeEdited();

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
      const extracted = extractEditableFields(info);
      setEditFields(extracted);
      setCustomFields(toCustomRows(extracted.customFields));
    } catch (err) {
      setError(err?.message || 'Could not inspect metadata in this file.');
      setInspection(null);
      setEditFields({});
      setCustomFields([]);
    } finally {
      setIsInspecting(false);
    }
  };

  const triggerDownload = (url, ext) => {
    const safeName = (outputName || 'file-edited').trim() || 'file-edited';
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveEdits = async (e) => {
    e.preventDefault();
    if (!file) return;

    const latRaw = (editFields.latitude || '').trim();
    const lonRaw = (editFields.longitude || '').trim();
    const altRaw = (editFields.altitude || '').trim();
    if (latRaw && (Number.isNaN(Number(latRaw)) || Number(latRaw) < -90 || Number(latRaw) > 90)) {
      setError('GPS Latitude must be a decimal number between -90 and 90.');
      return;
    }
    if (lonRaw && (Number.isNaN(Number(lonRaw)) || Number(lonRaw) < -180 || Number(lonRaw) > 180)) {
      setError('GPS Longitude must be a decimal number between -180 and 180.');
      return;
    }
    if (altRaw && Number.isNaN(Number(altRaw))) {
      setError('GPS Altitude must be a numeric value in meters.');
      return;
    }

    setIsSaving(true);
    setError('');

    try {
      const out = await applyMetadataEdits(file, { ...editFields, customFields });
      revokeEdited();
      const url = URL.createObjectURL(out.blob);
      editedUrlRef.current = url;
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
          ? 'This PDF is encrypted. Unlock it in PDF Lock & Unlock before editing metadata.'
          : err?.message || 'Failed to save metadata changes.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearFields = () => {
    setEditFields({});
    setCustomFields([]);
    if (result) {
      revokeEdited();
      setResult(null);
    }
  };

  const handleClearLocation = () => {
    setEditFields((prev) => ({
      ...prev,
      locationName: '',
      latitude: '',
      longitude: '',
      altitude: '',
    }));
  };

  const handleAddCustomField = () => {
    setCustomFields((prev) => [...prev, { id: `cf-${++customRowSeq}`, key: '', value: '' }]);
  };

  const handleCustomFieldChange = (id, prop, val) => {
    setCustomFields((prev) => prev.map((row) => (row.id === id ? { ...row, [prop]: val } : row)));
  };

  const handleRemoveCustomField = (id) => {
    setCustomFields((prev) => prev.filter((row) => row.id !== id));
  };

  const handleReset = () => {
    revokePreview();
    revokeEdited();
    setFile(null);
    setPreviewUrl(null);
    setInspection(null);
    setEditFields({});
    setCustomFields([]);
    setResult(null);
    setError('');
  };

  const hasGps = (inspection?.tags || []).some((t) => t.category === 'GPS Location');
  const activeExt = result
    ? result.ext
    : file
    ? getCleanExtension(file, null)
    : 'png';
  const formSchema = inspection?.kind === 'pdf' ? PDF_EDIT_FIELDS : IMAGE_EDIT_FIELDS;

  return (
    <div className="tool-container mdr-page">
      <div className="tool-header-card">
        <h2>Metadata Editor</h2>
        <p>Edit EXIF tags, GPS location, custom fields, and PDF properties locally in your browser</p>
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
            id="metadata-editor-upload"
            accept="image/*,.pdf,application/pdf"
            onUpload={handleUpload}
            title="Upload Image or PDF to Edit"
            subtitle="Supports JPG, PNG, WebP, and PDF documents"
            limitText="100% browser-side · Lossless metadata editing · Zero uploads"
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

              <label className="mdr-rename-field" title="Output file name">
                <input
                  type="text"
                  className="mdr-filename-input"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  placeholder="Edited file name"
                  aria-label="Edited output file name"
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
                  Download Edited .{result.ext.toUpperCase()}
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
                  {result ? 'Saved Output Verified' : 'Source Preview'}
                </span>
                {hasGps && !result && (
                  <span className="mdr-warn-pill">GPS Location Found</span>
                )}
                {result && (
                  <span className="mdr-clean-pill">
                    {result.verifiedTags.length} Tags Verified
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
              {result ? (
                <>
                  <div className="mdr-col-head">
                    <span className="mdr-col-label">
                      Verified Saved Metadata ({result.verifiedTags.length})
                    </span>
                  </div>

                  <div className="mdr-tags-list">
                    {result.verifiedTags.length === 0 ? (
                      <div className="mdr-empty-clean">
                        <strong>Saved with empty metadata fields.</strong>
                        <span>Your file has been exported with no embedded tags.</span>
                      </div>
                    ) : (
                      result.verifiedTags.map((tag, idx) => (
                        <div key={`${tag.label}-${idx}`} className="mdr-tag-row">
                          <div className="mdr-tag-left">
                            <span className="mdr-tag-cat">{tag.category}</span>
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
                    <Button
                      variant="primary"
                      size="lg"
                      fullWidth
                      onClick={() => triggerDownload(result.url, result.ext)}
                    >
                      Download Edited .{result.ext.toUpperCase()}
                    </Button>
                    <Button
                      variant="outline"
                      size="md"
                      fullWidth
                      onClick={() => {
                        revokeEdited();
                        setResult(null);
                      }}
                    >
                      Edit Fields Again
                    </Button>
                  </div>
                </>
              ) : (
                <form className="mdr-edit-form" onSubmit={handleSaveEdits}>
                  <div className="mdr-col-head">
                    <span className="mdr-col-label">
                      {isInspecting ? 'Reading Current Fields...' : 'Editable Metadata Fields'}
                    </span>
                    <button
                      type="button"
                      className="mdr-clear-link"
                      onClick={handleClearFields}
                    >
                      Clear All Fields
                    </button>
                  </div>

                  <div className="mdr-fields-grid">
                    {formSchema.map((field) => (
                      <div key={field.key} className="mdr-field">
                        <label htmlFor={`mdr-${field.key}`} className="mdr-field-label">
                          {field.label}
                        </label>
                        <input
                          id={`mdr-${field.key}`}
                          type="text"
                          className="input-field mdr-field-input"
                          value={editFields[field.key] || ''}
                          onChange={(e) =>
                            setEditFields((prev) => ({
                              ...prev,
                              [field.key]: e.target.value,
                            }))
                          }
                          placeholder={field.placeholder}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mdr-sub-section">
                    <div className="mdr-col-head">
                      <span className="mdr-col-label">Location Details</span>
                      <button
                        type="button"
                        className="mdr-clear-link"
                        onClick={handleClearLocation}
                      >
                        Clear Location
                      </button>
                    </div>

                    <div className="mdr-fields-grid">
                      {LOCATION_EDIT_FIELDS.map((field) => (
                        <div key={field.key} className="mdr-field">
                          <label htmlFor={`mdr-${field.key}`} className="mdr-field-label">
                            {field.label}
                          </label>
                          <input
                            id={`mdr-${field.key}`}
                            type="text"
                            className="input-field mdr-field-input"
                            value={editFields[field.key] || ''}
                            onChange={(e) =>
                              setEditFields((prev) => ({
                                ...prev,
                                [field.key]: e.target.value,
                              }))
                            }
                            placeholder={field.placeholder}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mdr-sub-section">
                    <div className="mdr-col-head">
                      <span className="mdr-col-label">
                        Custom Details ({customFields.length})
                      </span>
                      <button
                        type="button"
                        className="mdr-clear-link"
                        onClick={handleAddCustomField}
                      >
                        + Add Custom Field
                      </button>
                    </div>

                    {customFields.length === 0 ? (
                      <p className="mdr-custom-hint">
                        No custom details added yet. Click &ldquo;+ Add Custom Field&rdquo; to embed custom key-value tags.
                      </p>
                    ) : (
                      <div className="mdr-custom-list">
                        {customFields.map((row, idx) => (
                          <div key={row.id} className="mdr-custom-row">
                            <input
                              type="text"
                              className="input-field mdr-field-input"
                              value={row.key}
                              onChange={(e) =>
                                handleCustomFieldChange(row.id, 'key', e.target.value)
                              }
                              placeholder={`Tag Name (e.g. Project)`}
                              aria-label={`Custom tag name ${idx + 1}`}
                            />
                            <input
                              type="text"
                              className="input-field mdr-field-input"
                              value={row.value}
                              onChange={(e) =>
                                handleCustomFieldChange(row.id, 'value', e.target.value)
                              }
                              placeholder="Value (e.g. Wit Tools)"
                              aria-label={`Custom tag value ${idx + 1}`}
                            />
                            <button
                              type="button"
                              className="mdr-custom-remove"
                              onClick={() => handleRemoveCustomField(row.id)}
                              title="Remove custom field"
                              aria-label={`Remove custom field ${idx + 1}`}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mdr-actions-stack">
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={isInspecting || isSaving}
                    >
                      {isSaving ? 'Saving Metadata...' : 'Save Edited Metadata'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
