import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  FileCode2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import CopyCodeButton from './CopyCodeButton';
import DownloadButton from './DownloadButton';

const LIQUID_TOKEN_RE =
  /(\{%-?[\s\S]*?-?%\}|\{\{-?[\s\S]*?-?\}\}|<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|#[0-9a-fA-F]{3,8}\b|\b(?:true|false|null)\b|\b\d+(?:\.\d+)?(?:px|em|rem|%|s|ms)?\b)/g;

function highlightCodeLine(line, sectionState) {
  if (!line) return '\u00A0';

  const parts = [];
  let lastIndex = 0;
  LIQUID_TOKEN_RE.lastIndex = 0;

  let match;
  let keyIdx = 0;
  while ((match = LIQUID_TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    let cls = '';
    if (token.startsWith('{%') || token.startsWith('{{')) {
      cls = token.startsWith('{{') ? 'ss-tok-expr' : 'ss-tok-tag';
    } else if (token.startsWith('<!--')) {
      cls = 'ss-tok-comment';
    } else if (token.startsWith('<')) {
      cls = 'ss-tok-html';
    } else if (token.startsWith('"') || token.startsWith("'")) {
      cls = sectionState.inSchema && line.includes(':') && line.indexOf(token) < line.indexOf(':')
        ? 'ss-tok-json-key'
        : 'ss-tok-str';
    } else if (token.startsWith('#') || /^\d/.test(token)) {
      cls = 'ss-tok-num';
    } else if (token === 'true' || token === 'false' || token === 'null') {
      cls = 'ss-tok-bool';
    }

    parts.push(
      cls ? (
        <span key={keyIdx++} className={cls}>
          {token}
        </span>
      ) : (
        token
      )
    );
    lastIndex = LIQUID_TOKEN_RE.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts;
}

export default function CodeViewer({
  code,
  filename,
  loading = false,
  error = '',
  onRetry,
  onNotify,
}) {
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreen]);

  const highlightedLines = useMemo(() => {
    if (!code) return [];
    const lines = code.replace(/\r\n/g, '\n').split('\n');
    let inSchema = false;

    return lines.map((lineText) => {
      if (/\{%-?\s*schema\s*-?%\}/i.test(lineText)) inSchema = true;
      const nodes = highlightCodeLine(lineText, { inSchema });
      if (/\{%-?\s*endschema\s*-?%\}/i.test(lineText)) inSchema = false;
      return nodes;
    });
  }, [code]);

  return (
    <section
      className={`ss-code-viewer ${fullscreen ? 'is-fullscreen' : ''}`}
      aria-label={`Liquid source viewer for ${filename}`}
    >
      <div className="ss-code-header">
        <div className="ss-code-file">
          <FileCode2 size={15} className="ss-code-icon" aria-hidden="true" />
          <span className="ss-code-filename">sections/{filename}</span>
          {code && (
            <span className="ss-code-lines-count">
              &middot; {highlightedLines.length} lines
            </span>
          )}
        </div>

        <div className="ss-code-actions">
          <DownloadButton
            code={code}
            filename={filename}
            label="Download"
            variant="ghost-light"
            onNotify={onNotify}
          />

          <CopyCodeButton
            code={code}
            label="Copy code"
            copiedLabel="Copied!"
            variant="primary"
            className="ss-code-copy-btn"
            onNotify={onNotify}
          />

          <button
            type="button"
            className="ss-btn ss-btn-icon-light"
            onClick={() => setFullscreen((v) => !v)}
            aria-label={fullscreen ? 'Exit fullscreen code view' : 'Fullscreen code view'}
            title={fullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen code view'}
          >
            {fullscreen ? (
              <Minimize2 size={15} aria-hidden="true" />
            ) : (
              <Maximize2 size={15} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="ss-code-skeleton" aria-busy="true">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="ss-skeleton-line"
              style={{ width: `${52 + ((idx * 17) % 42)}%` }}
            />
          ))}
        </div>
      ) : error ? (
        <div className="ss-code-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
          {typeof onRetry === 'function' && (
            <button type="button" className="ss-btn ss-btn-outline" onClick={onRetry}>
              Retry
            </button>
          )}
        </div>
      ) : (
        <div
          className="ss-code-scroll"
          tabIndex={0}
          aria-label="Scrollable Liquid source code"
        >
          <table className="ss-code-table">
            <tbody>
              {highlightedLines.map((nodes, idx) => (
                <tr key={idx} className="ss-code-row">
                  <td className="ss-line-num" aria-hidden="true">
                    {idx + 1}
                  </td>
                  <td className="ss-line-code">
                    <code>{nodes}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
