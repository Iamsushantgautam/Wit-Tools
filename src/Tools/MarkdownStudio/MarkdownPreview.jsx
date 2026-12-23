import React, { useMemo, useState } from 'react';
import { parseGraphSpec, parseMarkdownBlocks } from './markdownParser';
import GraphBlock from './GraphBlock';

function toCssSize(val) {
  if (!val) return undefined;
  const clean = String(val).trim();
  if (!clean) return undefined;
  return /^\d+(?:\.\d+)?$/.test(clean) ? `${clean}px` : clean;
}

function buildImgStyle(tok) {
  const width = toCssSize(tok.width);
  const height = toCssSize(tok.height);
  if (width && height) return { width, height };
  if (height) return { height, width: 'auto' };
  if (width) return { width, height: 'auto' };
  return { maxWidth: '100%', height: 'auto' };
}

function resolvePreviewImgSrc(src, rawBaseUrl) {
  const clean = String(src || '').trim();
  if (!clean) return '';

  // Convert github.com/owner/repo/blob/... or /raw/... URLs to raw.githubusercontent.com
  const ghBlobMatch = clean.match(
    /^https?:\/\/github\.com\/([^/\s]+)\/([^/\s]+)\/(?:blob|raw)\/(.+)$/i
  );
  if (ghBlobMatch) {
    const cleanPath = ghBlobMatch[3].replace(/\?raw=true$/i, '');
    return `https://raw.githubusercontent.com/${ghBlobMatch[1]}/${ghBlobMatch[2]}/${cleanPath}`;
  }

  // Convert github.com/owner/repo/blob/... in query string raw=true
  if (/^https?:\/\//i.test(clean) || clean.startsWith('data:')) {
    return clean;
  }

  if (rawBaseUrl) {
    const rel = clean.replace(/^\.?\//, '');
    return `${rawBaseUrl.replace(/\/+$/, '')}/${rel}`;
  }
  return clean;
}

function renderInlineTokens(tokens, prefix = 't', rawBaseUrl = '') {
  if (!Array.isArray(tokens)) return null;
  return tokens.map((tok, idx) => {
    const key = `${prefix}-${idx}`;
    switch (tok.type) {
      case 'text':
        return tok.value;
      case 'br':
        return <br key={key} />;
      case 'code':
        return (
          <code key={key} className="md-inline-code">
            {tok.value}
          </code>
        );
      case 'strong':
        return <strong key={key}>{renderInlineTokens(tok.children, key, rawBaseUrl)}</strong>;
      case 'em':
        return <em key={key}>{renderInlineTokens(tok.children, key, rawBaseUrl)}</em>;
      case 'del':
        return <del key={key}>{renderInlineTokens(tok.children, key, rawBaseUrl)}</del>;
      case 'image': {
        const imgStyle = buildImgStyle(tok);
        const src = resolvePreviewImgSrc(tok.src, rawBaseUrl);
        return (
          <img
            key={key}
            src={src}
            alt={tok.alt || ''}
            style={imgStyle}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="md-inline-img"
          />
        );
      }
      case 'linkedImage': {
        const imgStyle = buildImgStyle(tok);
        const src = resolvePreviewImgSrc(tok.src, rawBaseUrl);
        return (
          <a
            key={key}
            href={tok.href}
            target="_blank"
            rel="noopener noreferrer"
            className="md-badge-link"
          >
            <img
              src={src}
              alt={tok.alt || ''}
              style={imgStyle}
              referrerPolicy="no-referrer"
              loading="lazy"
              className="md-inline-img"
            />
          </a>
        );
      }
      case 'link':
        return (
          <a key={key} href={tok.href} target="_blank" rel="noopener noreferrer">
            {renderInlineTokens(tok.children, key, rawBaseUrl)}
          </a>
        );
      default:
        return null;
    }
  });
}

function CodeBlock({ lang, value }) {
  const [copied, setCopied] = useState(false);

  const isGraph = useMemo(() => Boolean(parseGraphSpec(lang, value)), [lang, value]);
  if (isGraph) {
    return <GraphBlock lang={lang} value={value} />;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="md-code-wrap">
      <div className="md-code-head">
        <span>{lang || 'text'}</span>
        <button
          type="button"
          className="md-code-copy"
          onClick={handleCopy}
          aria-label={`Copy ${lang || 'code'} snippet`}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="md-code-pre">
        <code>{value}</code>
      </pre>
    </div>
  );
}

function renderBlocks(blocks, prefix = 'b', rawBaseUrl = '') {
  return blocks.map((block, idx) => {
    const key = `${prefix}-${idx}`;
    switch (block.type) {
      case 'heading': {
        const Tag = `h${Math.min(6, Math.max(1, block.level))}`;
        const hStyle =
          block.align || block.style
            ? { ...(block.align ? { textAlign: block.align } : {}), ...(block.style || {}) }
            : undefined;
        return (
          <Tag
            key={key}
            id={block.id || undefined}
            style={hStyle}
          >
            {renderInlineTokens(block.tokens, key, rawBaseUrl)}
          </Tag>
        );
      }
      case 'paragraph': {
        const pStyle =
          block.align || block.style
            ? { ...(block.align ? { textAlign: block.align } : {}), ...(block.style || {}) }
            : undefined;
        return (
          <p key={key} style={pStyle}>
            {renderInlineTokens(block.tokens, key, rawBaseUrl)}
          </p>
        );
      }
      case 'styledBox': {
        const boxStyle = {
          ...(block.align ? { textAlign: block.align } : {}),
          ...(block.style || {}),
        };
        return (
          <div key={key} className="md-styled-box" style={boxStyle}>
            {renderBlocks(block.children, key, rawBaseUrl)}
          </div>
        );
      }
      case 'hr':
        return <hr key={key} />;
      case 'code':
        return <CodeBlock key={key} lang={block.lang} value={block.value} />;
      case 'blockquote':
        return (
          <blockquote key={key} className="md-quote">
            {renderBlocks(block.children, key, rawBaseUrl)}
          </blockquote>
        );
      case 'alert':
        return (
          <div key={key} className={`md-alert md-alert-${block.alertType.toLowerCase()}`}>
            <span className="md-alert-label">{block.alertType}</span>
            <div className="md-alert-body">{renderBlocks(block.children, key, rawBaseUrl)}</div>
          </div>
        );
      case 'list': {
        const ListTag = block.ordered ? 'ol' : 'ul';
        return (
          <ListTag key={key} className={block.items.some((it) => it.isTask) ? 'md-task-list' : ''}>
            {block.items.map((item, itemIdx) => (
              <li key={`${key}-${itemIdx}`} className={item.isTask ? 'md-task-item' : undefined}>
                {item.isTask && (
                  <input
                    type="checkbox"
                    checked={item.checked}
                    readOnly
                    aria-label="Task status"
                  />
                )}
                <span>{renderInlineTokens(item.tokens, `${key}-${itemIdx}`, rawBaseUrl)}</span>
              </li>
            ))}
          </ListTag>
        );
      }
      case 'table':
        return (
          <div
            key={key}
            className="md-table-wrap"
            tabIndex={0}
            role="region"
            aria-label="Scrollable data table"
          >
            <table className="md-table">
              <thead>
                <tr>
                  {block.headers.map((hTokens, cIdx) => (
                    <th key={`${key}-h-${cIdx}`} style={{ textAlign: block.alignments[cIdx] || 'left' }}>
                      {renderInlineTokens(hTokens, `${key}-h-${cIdx}`, rawBaseUrl)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rIdx) => (
                  <tr key={`${key}-r-${rIdx}`}>
                    {block.headers.map((_, cIdx) => (
                      <td
                        key={`${key}-r-${rIdx}-c-${cIdx}`}
                        style={{ textAlign: block.alignments[cIdx] || 'left' }}
                      >
                        {renderInlineTokens(row[cIdx] || [], `${key}-r-${rIdx}-c-${cIdx}`, rawBaseUrl)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      default:
        return null;
    }
  });
}

export default function MarkdownPreview({
  markdown,
  sectionBlocks = null,
  rawBaseUrl = '',
  emptyText = 'Start writing Markdown in the editor to see a live preview.',
}) {
  const blocks = useMemo(
    () => (Array.isArray(sectionBlocks) ? [] : parseMarkdownBlocks(markdown)),
    [markdown, sectionBlocks]
  );

  const parsedSections = useMemo(() => {
    if (!Array.isArray(sectionBlocks)) return null;
    return sectionBlocks
      .filter((sec) => sec?.markdown && sec.markdown.trim())
      .map((sec) => ({
        uid: sec.uid,
        styleVars: sec.styleVars || undefined,
        blocks: parseMarkdownBlocks(sec.markdown),
      }));
  }, [sectionBlocks]);

  if (parsedSections) {
    if (parsedSections.length === 0) {
      return <p className="md-empty-preview">{emptyText}</p>;
    }
    return (
      <div className="md-rendered">
        {parsedSections.map((sec) => (
          <div key={sec.uid} className="md-preview-section" style={sec.styleVars}>
            {renderBlocks(sec.blocks, `s-${sec.uid}`, rawBaseUrl)}
          </div>
        ))}
      </div>
    );
  }

  if (!markdown || !markdown.trim()) {
    return <p className="md-empty-preview">{emptyText}</p>;
  }

  return <div className="md-rendered">{renderBlocks(blocks, 'b', rawBaseUrl)}</div>;
}
