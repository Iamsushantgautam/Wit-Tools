import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { jsPDF } from 'jspdf';
import Upload from '../../components/Common/Upload/Upload';
import Button from '../../components/Common/Button/Button';
import './PdfSecurity.css';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function defaultOutputName(name, mode) {
  const base = (name || 'document').replace(/\.pdf$/i, '').trim() || 'document';
  return mode === 'protect' ? `${base}-locked` : `${base}-unlocked`;
}

const EyeIcon = ({ visible }) =>
  visible ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );

async function buildPdfOutput({ pdf, encryption, onProgress }) {
  const numPages = pdf.numPages;
  const firstPage = await pdf.getPage(1);
  const firstViewport = firstPage.getViewport({ scale: 1 });
  const { width, height } = firstViewport;

  const pdfOutput = new jsPDF({
    orientation: width > height ? 'l' : 'p',
    unit: 'px',
    format: [width, height],
    hotfixes: ['px_runtime_resolution'],
    ...(encryption ? { encryption } : {}),
  });

  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i);
    const renderViewport = page.getViewport({ scale: 2.0 });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = renderViewport.height;
    canvas.width = renderViewport.width;

    await page.render({ canvasContext: context, viewport: renderViewport }).promise;

    if (i > 1) {
      const pageViewport = page.getViewport({ scale: 1 });
      pdfOutput.addPage(
        [pageViewport.width, pageViewport.height],
        pageViewport.width > pageViewport.height ? 'l' : 'p'
      );
    }

    const imgData = canvas.toDataURL('image/jpeg', 0.94);
    pdfOutput.addImage(
      imgData,
      'JPEG',
      0,
      0,
      pdfOutput.internal.pageSize.getWidth(),
      pdfOutput.internal.pageSize.getHeight()
    );

    if (onProgress) {
      onProgress(Math.round((i / numPages) * 100), i, numPages);
    }
  }

  return pdfOutput.output('blob');
}

export default function PdfSecurity() {
  const [activeTab, setActiveTab] = useState('protect');
  const [file, setFile] = useState(null);
  const [outputName, setOutputName] = useState('document-locked');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const resultUrlRef = useRef(null);

  const revokeResultUrl = useCallback(() => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
  }, []);

  useEffect(() => revokeResultUrl, [revokeResultUrl]);

  const clearResult = useCallback(() => {
    revokeResultUrl();
    setResult(null);
  }, [revokeResultUrl]);

  const handleModeSwitch = (nextMode) => {
    if (nextMode === activeTab) return;
    setActiveTab(nextMode);
    setPassword('');
    setConfirmPassword('');
    setCurrentPassword('');
    setError('');
    setProgress(0);
    setProgressText('');
    clearResult();
    if (file) {
      setOutputName(defaultOutputName(file.name, nextMode));
    }
  };

  const handleFileChange = (selected) => {
    if (!selected) return;
    const isPdf = selected.type === 'application/pdf' || /\.pdf$/i.test(selected.name || '');
    if (!isPdf) {
      setError('Please select a valid PDF document.');
      return;
    }

    setFile(selected);
    setOutputName(defaultOutputName(selected.name, activeTab));
    setError('');
    setProgress(0);
    setProgressText('');
    clearResult();
  };

  const triggerDownload = (url, name) => {
    const safeName = (name || 'document').trim() || 'document';
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleProtect = async (e) => {
    e.preventDefault();
    if (!file || !password) return;
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify both fields.');
      return;
    }

    setIsProcessing(true);
    setError('');
    setProgress(0);
    setProgressText('Reading PDF...');
    clearResult();

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      const outBlob = await buildPdfOutput({
        pdf,
        encryption: {
          userPassword: password,
          ownerPassword: password,
          userPermissions: ['print', 'modify', 'copy', 'annot-fill'],
        },
        onProgress: (pct, cur, total) => {
          setProgress(pct);
          setProgressText(`Encrypting page ${cur} of ${total}...`);
        },
      });

      const url = URL.createObjectURL(outBlob);
      resultUrlRef.current = url;
      const nextResult = { url, size: outBlob.size, pages: pdf.numPages };
      setResult(nextResult);
      triggerDownload(url, outputName);
    } catch (err) {
      if (err?.name === 'PasswordException') {
        setError('This PDF is already password-protected. Switch to Unlock PDF instead.');
      } else {
        setError(err?.message || 'Could not encrypt this PDF.');
      }
    } finally {
      setIsProcessing(false);
      setProgressText('');
    }
  };

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!file || !currentPassword) {
      setError('Enter the current PDF password to unlock.');
      return;
    }

    setIsProcessing(true);
    setError('');
    setProgress(0);
    setProgressText('Verifying password...');
    clearResult();

    try {
      const arrayBuffer = await file.arrayBuffer();
      let pdf;
      try {
        pdf = await pdfjsLib.getDocument({
          data: arrayBuffer,
          password: currentPassword,
        }).promise;
      } catch {
        setError('Incorrect password. Could not open this PDF.');
        setIsProcessing(false);
        setProgressText('');
        return;
      }

      const outBlob = await buildPdfOutput({
        pdf,
        encryption: null,
        onProgress: (pct, cur, total) => {
          setProgress(pct);
          setProgressText(`Decrypting page ${cur} of ${total}...`);
        },
      });

      const url = URL.createObjectURL(outBlob);
      resultUrlRef.current = url;
      const nextResult = { url, size: outBlob.size, pages: pdf.numPages };
      setResult(nextResult);
      triggerDownload(url, outputName);
    } catch (err) {
      setError(err?.message || 'Failed to unlock PDF. Please double-check your password.');
    } finally {
      setIsProcessing(false);
      setProgressText('');
    }
  };

  const resetAll = () => {
    clearResult();
    setFile(null);
    setPassword('');
    setConfirmPassword('');
    setCurrentPassword('');
    setError('');
    setProgress(0);
    setProgressText('');
  };

  const isProtect = activeTab === 'protect';
  const passwordsMismatch = isProtect && confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <div className="tool-container psec-page">
      <div className="tool-header-card">
        <h2>PDF Lock &amp; Unlock</h2>
        <p>
          {isProtect
            ? 'Add a password to lock sensitive PDF files locally in your browser'
            : 'Remove password protection from an encrypted PDF document'}
        </p>
      </div>

      <div className="psec-mode-bar" role="tablist" aria-label="PDF security mode">
        <Button
          variant={isProtect ? 'primary' : 'outline'}
          size="md"
          onClick={() => handleModeSwitch('protect')}
          role="tab"
          aria-selected={isProtect}
        >
          Lock PDF
        </Button>
        <Button
          variant={!isProtect ? 'primary' : 'outline'}
          size="md"
          onClick={() => handleModeSwitch('unlock')}
          role="tab"
          aria-selected={!isProtect}
        >
          Unlock PDF
        </Button>
      </div>

      {!file ? (
        <div className="psec-upload-wrap">
          <Upload
            id="pdf-sec-upload"
            accept="application/pdf"
            onUpload={handleFileChange}
            title={isProtect ? 'Select PDF to Lock' : 'Select Locked PDF'}
            subtitle={
              isProtect
                ? 'Encrypt your PDF with an open password locally'
                : 'Upload an encrypted PDF and enter its current password'
            }
            limitText="100% browser-side · Files never leave your device"
          />
        </div>
      ) : (
        <section className="psec-workspace">
          <div className="psec-file-meta">
            <span className="psec-badge">PDF · {formatBytes(file.size)}</span>
            <label className="psec-rename-field" title="Output file name">
              <input
                type="text"
                className="psec-filename-input"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                placeholder="Output file name"
                aria-label="Output file name"
              />
              <span className="psec-ext-chip">.pdf</span>
            </label>
          </div>

          {error && (
            <div className="psec-status psec-status-error" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={() => setError('')}>
                Dismiss
              </Button>
            </div>
          )}

          {result ? (
            <div className="psec-result-panel">
              <div className="psec-status psec-status-success">
                {isProtect ? 'PDF locked successfully' : 'PDF unlocked successfully'} ·{' '}
                {result.pages} {result.pages === 1 ? 'page' : 'pages'} · {formatBytes(result.size)}
              </div>

              <div className="psec-actions-row">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => triggerDownload(result.url, outputName)}
                >
                  Download {isProtect ? 'Locked PDF' : 'Unlocked PDF'}
                </Button>
                <Button variant="secondary" size="md" onClick={resetAll}>
                  Process Another PDF
                </Button>
              </div>
            </div>
          ) : (
            <form
              className="psec-form"
              onSubmit={isProtect ? handleProtect : handleUnlock}
            >
              {isProtect ? (
                <>
                  <div className="psec-field">
                    <div className="psec-label-row">
                      <label htmlFor="psec-new-pass" className="psec-label">
                        New Password
                      </label>
                      <button
                        type="button"
                        className="psec-toggle-vis"
                        onClick={() => setShowPasswords((v) => !v)}
                      >
                        <EyeIcon visible={showPasswords} />
                        <span>{showPasswords ? 'Hide' : 'Show'}</span>
                      </button>
                    </div>
                    <input
                      id="psec-new-pass"
                      type={showPasswords ? 'text' : 'password'}
                      className="input-field psec-input"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password to lock PDF"
                      autoComplete="new-password"
                    />
                  </div>

                  <div className="psec-field">
                    <label htmlFor="psec-confirm-pass" className="psec-label">
                      Confirm Password
                    </label>
                    <input
                      id="psec-confirm-pass"
                      type={showPasswords ? 'text' : 'password'}
                      className="input-field psec-input"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                    />
                    {passwordsMismatch && (
                      <span className="psec-field-hint">Passwords do not match</span>
                    )}
                  </div>
                </>
              ) : (
                <div className="psec-field">
                  <div className="psec-label-row">
                    <label htmlFor="psec-cur-pass" className="psec-label">
                      Current Password
                    </label>
                    <button
                      type="button"
                      className="psec-toggle-vis"
                      onClick={() => setShowPasswords((v) => !v)}
                    >
                      <EyeIcon visible={showPasswords} />
                      <span>{showPasswords ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <input
                    id="psec-cur-pass"
                    type={showPasswords ? 'text' : 'password'}
                    className="input-field psec-input"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter existing PDF password"
                    autoComplete="current-password"
                  />
                </div>
              )}

              {isProcessing && (
                <div className="psec-progress-wrap">
                  <div className="psec-progress-head">
                    <span>{progressText || 'Processing...'}</span>
                    <strong>{progress}%</strong>
                  </div>
                  <div className="psec-progress-track">
                    <div className="psec-progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}

              <div className="psec-actions-stack">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={
                    isProcessing ||
                    (isProtect ? !password || !confirmPassword || passwordsMismatch : !currentPassword)
                  }
                >
                  {isProcessing
                    ? isProtect
                      ? 'Locking PDF...'
                      : 'Unlocking PDF...'
                    : isProtect
                    ? 'Lock PDF'
                    : 'Unlock PDF'}
                </Button>

                <Button variant="secondary" size="md" fullWidth onClick={resetAll}>
                  Change PDF
                </Button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
