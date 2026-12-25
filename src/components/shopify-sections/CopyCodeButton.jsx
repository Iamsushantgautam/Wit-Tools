import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Loader2 } from 'lucide-react';
import { copyCodeToClipboard } from '../../utils/copyCode';
import { loadLiquidCode } from '../../utils/loadLiquidCode';

export default function CopyCodeButton({
  code,
  codePath,
  label = 'Copy Code',
  copiedLabel = 'Copied!',
  successMessage = 'Liquid code copied to clipboard!',
  variant = 'default',
  className = '',
  onNotify,
  onClickStopPropagation = false,
}) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'copied'
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async (e) => {
    if (onClickStopPropagation) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (status === 'loading') return;

    try {
      let rawText = code;
      if (!rawText && codePath) {
        setStatus('loading');
        rawText = await loadLiquidCode(codePath);
      }

      await copyCodeToClipboard(rawText);
      setStatus('copied');
      onNotify?.('success', successMessage);

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setStatus('idle');
      }, 2000);
    } catch (err) {
      setStatus('idle');
      onNotify?.('error', err?.message || 'Unable to copy Liquid code.');
    }
  };

  const isCopied = status === 'copied';
  const isLoading = status === 'loading';

  return (
    <button
      type="button"
      className={`ss-btn ss-btn-${variant} ${isCopied ? 'is-copied' : ''} ${className}`}
      onClick={handleCopy}
      disabled={isLoading}
      title="Copy complete Liquid source code"
      aria-label={isCopied ? copiedLabel : label}
    >
      {isLoading ? (
        <Loader2 size={14} className="ss-spin" aria-hidden="true" />
      ) : isCopied ? (
        <Check size={14} aria-hidden="true" />
      ) : (
        <Copy size={14} aria-hidden="true" />
      )}
      <span>{isCopied ? copiedLabel : isLoading ? 'Copying...' : label}</span>
    </button>
  );
}
