import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { downloadLiquidFile } from '../../utils/downloadLiquid';
import { loadLiquidCode } from '../../utils/loadLiquidCode';

export default function DownloadButton({
  code,
  codePath,
  filename,
  label = 'Download',
  variant = 'outline',
  className = '',
  onNotify,
  onClickStopPropagation = false,
}) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async (e) => {
    if (onClickStopPropagation) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (downloading) return;

    try {
      let rawText = code;
      if (!rawText && codePath) {
        setDownloading(true);
        rawText = await loadLiquidCode(codePath);
      }

      const savedName = downloadLiquidFile(rawText, filename);
      onNotify?.('success', `Downloaded ${savedName}`);
    } catch (err) {
      onNotify?.('error', err?.message || 'Failed to download .liquid file.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      className={`ss-btn ss-btn-${variant} ${className}`}
      onClick={handleDownload}
      disabled={downloading}
      title={`Download ${filename || '.liquid file'}`}
      aria-label={`Download ${filename || 'Liquid file'}`}
    >
      {downloading ? (
        <Loader2 size={14} className="ss-spin" aria-hidden="true" />
      ) : (
        <Download size={14} aria-hidden="true" />
      )}
      <span>{downloading ? 'Preparing...' : label}</span>
    </button>
  );
}
