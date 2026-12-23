import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Button from '../../components/Common/Button/Button';
import MarkdownPreview from './MarkdownPreview';
import { extractHeadings } from './markdownParser';
import {
  SECTION_LIBRARY,
  MARKDOWN_TEMPLATES,
  createSectionItem,
  generateSectionUid,
  buildSectionsFromTemplate,
  parseMarkdownToSections,
  fetchGithubReadme,
} from './markdownTemplates';
import './MarkdownStudio.css';

const SESSION_STORAGE_KEY = 'wit_md_studio_session_v3';

const CODE_BOX_THEMES = {
  black: {
    label: 'Black (Default)',
    bg: '#000000',
    headBg: '#161618',
    headText: '#a1a1aa',
    text: '#fafafa',
    copy: '#d4d4d8',
    copyHover: '#ffffff',
    border: '#27272a',
  },
  charcoal: {
    label: 'Charcoal',
    bg: '#33333b',
    headBg: '#26262c',
    headText: '#d0d6e2',
    text: '#ffffff',
    copy: '#e2e2e8',
    copyHover: '#ffffff',
    border: '#47474f',
  },
  navy: {
    label: 'Navy Dark',
    bg: '#0f172a',
    headBg: '#1e293b',
    headText: '#94a3b8',
    text: '#f8fafc',
    copy: '#cbd5e1',
    copyHover: '#ffffff',
    border: '#e2e8f0',
  },
  light: {
    label: 'GitHub Light',
    bg: '#f6f8fa',
    headBg: '#eaeef2',
    headText: '#57606a',
    text: '#1f2328',
    copy: '#57606a',
    copyHover: '#1f2328',
    border: '#d0d7de',
  },
};

function isHexLight(hex) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.45;
}

function shiftHexColor(hex, delta) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#1e293b';
  const clamp = (n) => Math.max(0, Math.min(255, n));
  const r = clamp(Number.parseInt(clean.slice(0, 2), 16) + delta);
  const g = clamp(Number.parseInt(clean.slice(2, 4), 16) + delta);
  const b = clamp(Number.parseInt(clean.slice(4, 6), 16) + delta);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function resolveCodeBoxTheme(themeKey, customBgHex, customTextHex = '') {
  const base =
    themeKey !== 'custom' && CODE_BOX_THEMES[themeKey]
      ? CODE_BOX_THEMES[themeKey]
      : (() => {
          const bg = /^#[0-9a-fA-F]{6}$/.test(customBgHex || '') ? customBgHex : '#000000';
          const light = isHexLight(bg);
          return {
            label: 'Custom',
            bg,
            headBg: shiftHexColor(bg, light ? -14 : 18),
            headText: light ? '#57606a' : '#cbd5e1',
            text: light ? '#1f2328' : '#f8fafc',
            copy: light ? '#57606a' : '#cbd5e1',
            copyHover: light ? '#1f2328' : '#ffffff',
            border: light ? '#d0d7de' : 'rgba(255, 255, 255, 0.16)',
          };
        })();

  if (/^#[0-9a-fA-F]{6}$/.test(customTextHex || '')) {
    return { ...base, text: customTextHex };
  }
  return base;
}

function buildCodeThemeVars(theme) {
  return {
    '--md-code-bg': theme.bg,
    '--md-code-head-bg': theme.headBg,
    '--md-code-head-text': theme.headText,
    '--md-code-text': theme.text,
    '--md-code-copy': theme.copy,
    '--md-code-copy-hover': theme.copyHover,
    '--md-code-border': theme.border,
  };
}

function extractSectionColors(text) {
  const raw = String(text || '').trim();
  const m = raw.match(/^<div\b[^>]*data-md-style=["']1["'][^>]*\bstyle=["']([^"']*)["'][^>]*>/i);
  if (!m) return { textColor: '', bgColor: '' };
  const styleText = m[1];
  const cMatch = styleText.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
  const bMatch = styleText.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i);
  return {
    textColor: cMatch ? cMatch[1].trim() : '',
    bgColor: bMatch ? bMatch[1].trim() : '',
  };
}

function applySectionColors(text, { textColor, bgColor }) {
  const raw = String(text || '');
  const trimmed = raw.trim();
  const inner = trimmed
    .replace(/^<div\b[^>]*data-md-style=["']1["'][^>]*>\s*/i, '')
    .replace(/\s*<\/div>$/i, '')
    .trim();

  if (!textColor && !bgColor) return inner;
  const parts = [];
  if (textColor) parts.push(`color: ${textColor}`);
  if (bgColor) parts.push(`background-color: ${bgColor}`);
  return `<div data-md-style="1" style="${parts.join('; ')}">\n\n${inner}\n\n</div>`;
}

function getBlockSummary(text) {
  const clean = String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/```[\s\S]*?```/g, 'Code block')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_`[\]()>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return 'Horizontal divider / visual block';
  return clean.length > 58 ? `${clean.slice(0, 58)}…` : clean;
}

const TEXT_COLOR_SWATCHES = ['#33333b', '#e5322d', '#2563eb', '#059669', '#ffffff'];
const BG_COLOR_SWATCHES = ['#fdeded', '#f5f5fa', '#eff6ff', '#ecfdf5', '#33333b'];

function detectSectionAlign(text) {
  const match = String(text || '').match(/<(?:h[1-6]|p|div)\b[^>]*\balign\s*=\s*["']?(left|center|right)["']?/i);
  return match ? match[1].toLowerCase() : 'left';
}

function applySectionAlignment(text, align) {
  const raw = String(text || '');
  if (!raw.trim()) return raw;

  // Update existing HTML block tags (<h1..h6>, <p>, <div>)
  let updated = raw.replace(/<(h[1-6]|p|div)\b([^>]*)>/gi, (_, tag, attrs) => {
    const cleaned = attrs.replace(/\s*\balign\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '').trim();
    return `<${tag}${cleaned ? ` ${cleaned}` : ''} align="${align}">`;
  });

  // Also convert plain Markdown headings (# .. ######) outside code fences
  const lines = updated.split('\n');
  let inFence = false;
  const out = lines.map((line) => {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;
    const hMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      return `<h${level} align="${align}">${hMatch[2].trim()}</h${level}>`;
    }
    return line;
  });

  return out.join('\n');
}

function computeDocStats(text) {
  const raw = String(text || '');
  const clean = raw.trim();
  if (!clean) return { words: 0, lines: 0, chars: 0, readMin: 0 };
  const words = clean.split(/\s+/).filter(Boolean).length;
  const lines = raw.split('\n').length;
  const chars = raw.length;
  const readMin = Math.max(1, Math.ceil(words / 200));
  return { words, lines, chars, readMin };
}

function loadSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.sections)) return null;
    const seen = new Set();
    const normalized = parsed.sections.map((sec) => {
      let uid = sec?.uid;
      if (!uid || seen.has(uid)) {
        uid = generateSectionUid();
      }
      seen.add(uid);
      return { ...sec, uid };
    });
    return { ...parsed, sections: normalized };
  } catch {
    return null;
  }
}

export default function MarkdownStudio({ initialMode = 'viewer' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const mode = initialMode;

  const requestedTemplate = location.state?.templateId
    ? MARKDOWN_TEMPLATES.find((t) => t.id === location.state.templateId)
    : null;
  const initialSaved = !requestedTemplate ? loadSavedSession() : null;

  const [filename, setFilename] = useState(
    () => requestedTemplate?.filename || initialSaved?.filename || 'README.md'
  );

  // Generator state (starts clean with zero pre-loaded demo blocks unless saved/template requested)
  const [sections, setSections] = useState(() =>
    requestedTemplate
      ? buildSectionsFromTemplate(requestedTemplate)
      : initialSaved?.sections || []
  );
  const [activeUid, setActiveUid] = useState(null);
  const [sectionSearch, setSectionSearch] = useState('');
  const [rightTab, setRightTab] = useState('preview'); // 'preview' | 'raw'
  const [mobileTab, setMobileTab] = useState('code'); // 'code' | 'preview' | 'raw'
  const [mobileSectionsOpen, setMobileSectionsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [zenMode, setZenMode] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState('Saved');
  const [showPreviewPane, setShowPreviewPane] = useState(true);
  const [addSectionsOpen, setAddSectionsOpen] = useState(false);
  const [codeBoxTheme, setCodeBoxTheme] = useState(() => {
    if (
      initialSaved?.codeBoxTheme === 'navy' &&
      (!initialSaved?.customCodeColor || initialSaved?.customCodeColor === '#1e1b4b')
    ) {
      return 'black';
    }
    return initialSaved?.codeBoxTheme || 'black';
  });
  const [customCodeColor, setCustomCodeColor] = useState(() =>
    initialSaved?.customCodeColor && initialSaved.customCodeColor !== '#1e1b4b'
      ? initialSaved.customCodeColor
      : '#000000'
  );
  const [customCodeTextColor, setCustomCodeTextColor] = useState(
    () => initialSaved?.customCodeTextColor || ''
  );
  const [blockControlsOpen, setBlockControlsOpen] = useState(false);
  const [ctrlPos, setCtrlPos] = useState({ x: 0, y: 0 });
  const [ctrlDragging, setCtrlDragging] = useState(false);
  const [openCardMenuUid, setOpenCardMenuUid] = useState(null);

  // Google Gemini AI assistant state
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiOffsetX, setAiOffsetX] = useState(0);
  const [aiDragging, setAiDragging] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiAction, setAiAction] = useState('write'); // 'write' | 'complete' | 'improve' | 'fix' | 'expand'
  const [aiScope, setAiScope] = useState('block'); // 'block' | 'document'
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const aiAbortRef = useRef(null);
  const aiPanelRef = useRef(null);
  const aiPromptRef = useRef(null);
  const aiDragCleanupRef = useRef(null);
  const ctrlPanelRef = useRef(null);
  const ctrlDragCleanupRef = useRef(null);

  // Viewer state (only used on /readme-viewer /markdown-viewer /markdown-studio)
  const [viewerDoc, setViewerDoc] = useState(null); // { markdown, sourceLabel, filename }
  const [viewerTab, setViewerTab] = useState('preview'); // 'preview' | 'raw'
  const [githubInput, setGithubInput] = useState('');
  const [pasteInput, setPasteInput] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [isLoadingRepo, setIsLoadingRepo] = useState(false);

  const [copiedKey, setCopiedKey] = useState('');
  const [error, setError] = useState('');

  const viewerFileInputRef = useRef(null);
  const generatorFileInputRef = useRef(null);
  const exportMenuRef = useRef(null);
  const previewContentRef = useRef(null);
  const dragIndexRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (aiAbortRef.current) aiAbortRef.current.abort();
      if (aiDragCleanupRef.current) aiDragCleanupRef.current();
      if (ctrlDragCleanupRef.current) ctrlDragCleanupRef.current();
    };
  }, []);

  const clampAiOffsetX = useCallback((rawX) => {
    const panelWidth = aiPanelRef.current?.offsetWidth || 320;
    const maxOffset = Math.max(0, (window.innerWidth - panelWidth) / 2 - 12);
    return Math.max(-maxOffset, Math.min(maxOffset, rawX));
  }, []);

  const clampCtrlPos = useCallback((rawX, rawY) => {
    const panelWidth = ctrlPanelRef.current?.offsetWidth || 360;
    const panelHeight = ctrlPanelRef.current?.offsetHeight || 220;
    const maxX = Math.max(0, (window.innerWidth - panelWidth) / 2 - 12);
    const minY = Math.min(0, -(window.innerHeight - panelHeight - 24));
    return {
      x: Math.max(-maxX, Math.min(maxX, rawX)),
      y: Math.max(minY, Math.min(4, rawY)),
    };
  }, []);

  useEffect(() => {
    if (!aiPanelOpen) return undefined;
    const handleResize = () => {
      setAiOffsetX((prev) => clampAiOffsetX(prev));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [aiPanelOpen, clampAiOffsetX]);

  useEffect(() => {
    if (!blockControlsOpen) return undefined;
    const handleResize = () => {
      setCtrlPos((prev) => clampCtrlPos(prev.x, prev.y));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [blockControlsOpen, clampCtrlPos]);

  const handleCtrlDragStart = (e) => {
    if (
      window.innerWidth <= 1020 ||
      e.button !== 0 ||
      e.target.closest('button, input, textarea, select, a')
    ) {
      return;
    }
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startPos = ctrlPos;
    setCtrlDragging(true);

    const onMove = (moveEvt) => {
      const dx = moveEvt.clientX - startX;
      const dy = moveEvt.clientY - startY;
      setCtrlPos(clampCtrlPos(startPos.x + dx, startPos.y + dy));
    };

    const cleanup = () => {
      setCtrlDragging(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      ctrlDragCleanupRef.current = null;
    };

    if (ctrlDragCleanupRef.current) ctrlDragCleanupRef.current();
    ctrlDragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  useEffect(() => {
    const el = aiPromptRef.current;
    if (!el || !aiPanelOpen) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, 36), 144);
    el.style.height = `${nextHeight}px`;
  }, [aiPrompt, aiPanelOpen]);

  const handleAiDragStart = (e) => {
    if (e.button !== 0 || e.target.closest('button, input, textarea, select, a')) {
      return;
    }
    e.preventDefault();
    const startX = e.clientX;
    const startOffset = aiOffsetX;
    setAiDragging(true);

    const onMove = (moveEvt) => {
      const dx = moveEvt.clientX - startX;
      setAiOffsetX(clampAiOffsetX(startOffset + dx));
    };

    const cleanup = () => {
      setAiDragging(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      aiDragCleanupRef.current = null;
    };

    if (aiDragCleanupRef.current) aiDragCleanupRef.current();
    aiDragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  useEffect(() => {
    if (!exportMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [exportMenuOpen]);

  useEffect(() => {
    if (!openCardMenuUid) return undefined;
    const handleOutside = (e) => {
      if (!e.target.closest('[data-card-menu]')) {
        setOpenCardMenuUid(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenCardMenuUid(null);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openCardMenuUid]);

  useEffect(() => {
    if (!zenMode) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setZenMode(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zenMode]);

  useEffect(() => {
    if (mode !== 'viewer' || !viewerDoc) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setViewerDoc(null);
        setError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, viewerDoc]);

  useEffect(() => {
    if (!mobileSectionsOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileSectionsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSectionsOpen]);

  useEffect(() => {
    if (!blockControlsOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setBlockControlsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [blockControlsOpen]);

  const currentUid = useMemo(() => {
    if (activeUid && sections.some((s) => s.uid === activeUid)) return activeUid;
    return sections[0]?.uid || null;
  }, [activeUid, sections]);

  const activeSection = useMemo(
    () => sections.find((s) => s.uid === currentUid) || null,
    [sections, currentUid]
  );

  const assembledMarkdown = useMemo(
    () =>
      sections
        .filter((s) => !s.hidden)
        .map((s) => (s.markdown || '').trim())
        .filter(Boolean)
        .join('\n\n'),
    [sections]
  );

  const activeDocumentText =
    mode === 'viewer' && viewerDoc ? viewerDoc.markdown : assembledMarkdown;
  const docStats = useMemo(() => computeDocStats(activeDocumentText), [activeDocumentText]);
  const viewerHeadings = useMemo(
    () => (viewerDoc ? extractHeadings(viewerDoc.markdown) : []),
    [viewerDoc]
  );

  const markCopied = useCallback((key) => {
    setCopiedKey(key);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(''), 1600);
  }, []);

  const copyText = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      markCopied(key);
    } catch {
      setError('Clipboard permission denied.');
    }
  };

  const downloadMarkdownFile = (content, outName) => {
    if (!content?.trim()) return;
    const base = (outName || 'README.md').trim() || 'README.md';
    const finalName = base.toLowerCase().endsWith('.md') ? base : `${base}.md`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = finalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  const activeCodeTheme = useMemo(
    () => resolveCodeBoxTheme(codeBoxTheme, customCodeColor, customCodeTextColor),
    [codeBoxTheme, customCodeColor, customCodeTextColor]
  );

  const codeThemeVars = useMemo(
    () => buildCodeThemeVars(activeCodeTheme),
    [activeCodeTheme]
  );

  const sectionPreviewBlocks = useMemo(
    () =>
      sections
        .filter((s) => !s.hidden && (s.markdown || '').trim())
        .map((s) => {
          const usesOwn = s.codeBoxTheme && s.codeBoxTheme !== 'inherit';
          const resolved = usesOwn
            ? resolveCodeBoxTheme(
                s.codeBoxTheme,
                s.customCodeColor || activeCodeTheme.bg,
                s.customCodeTextColor || ''
              )
            : activeCodeTheme;
          return {
            uid: s.uid,
            markdown: s.markdown,
            styleVars: buildCodeThemeVars(resolved),
          };
        }),
    [sections, activeCodeTheme]
  );

  const downloadHtmlFile = (outName) => {
    const htmlBody = previewContentRef.current?.innerHTML;
    if (!htmlBody) return;
    const base = (outName || 'document').replace(/\.md$/i, '').trim() || 'document';
    const doc = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${base}</title>
  <style>
    body { font-family: 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #373d49; max-width: 820px; margin: 40px auto; padding: 0 20px; line-height: 1.5; }
    .md-code-wrap { background: ${activeCodeTheme.bg}; border: 1px solid ${activeCodeTheme.border}; border-radius: 10px; overflow: hidden; margin: 14px 0; }
    .md-code-head { display: flex; justify-content: space-between; padding: 6px 12px; background: ${activeCodeTheme.headBg}; color: ${activeCodeTheme.headText}; font-size: 12px; font-weight: 700; text-transform: uppercase; }
    .md-code-copy { display: none; }
    .md-code-pre, pre { background: ${activeCodeTheme.bg}; color: ${activeCodeTheme.text}; padding: 12px 14px; margin: 0; overflow-x: auto; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9em; }
    table { border-collapse: collapse; width: 100%; margin: 16px 0; }
    th, td { border: 1px solid #e8e8e8; padding: 8px 10px; text-align: left; }
    th { background: #f5f7fa; }
    hr { border: none; border-top: 1px solid #e8e8e8; margin: 20px 0; }
  </style>
</head>
<body>${htmlBody}</body>
</html>`;
    const blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${base}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  // --- Generator Actions ---
  useEffect(() => {
    if (mode !== 'generator') return;
    try {
      localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          filename,
          sections,
          codeBoxTheme,
          customCodeColor,
          customCodeTextColor,
          updatedAt: Date.now(),
        })
      );
      setSaveStatus('Saved');
    } catch {
      // Ignore storage quota errors
    }
  }, [mode, filename, sections, codeBoxTheme, customCodeColor, customCodeTextColor]);

  const handleImportGeneratorFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const text = await file.text();
      const parsed = parseMarkdownToSections(text);
      setSections(parsed);
      setActiveUid(parsed[0]?.uid || null);
      setFilename(file.name);
      setSaveStatus('Unsaved changes');
    } catch {
      setError('Could not read the selected Markdown file.');
    }
    e.target.value = '';
  };

  const handleSectionChange = (nextText) => {
    if (!currentUid) {
      if (!nextText) return;
      const created = createSectionItem('custom', 'Untitled Section', nextText);
      setSections([created]);
      setActiveUid(created.uid);
      setSaveStatus('Unsaved changes');
      return;
    }
    setSections((prev) =>
      prev.map((sec) => (sec.uid === currentUid ? { ...sec, markdown: nextText } : sec))
    );
    setSaveStatus('Unsaved changes');
  };

  const handleResetSection = (uid, e) => {
    e?.stopPropagation?.();
    setSections((prev) =>
      prev.map((sec) =>
        sec.uid === uid ? { ...sec, markdown: sec.defaultMarkdown } : sec
      )
    );
  };

  const handleDeleteSection = (uid, e) => {
    e?.stopPropagation?.();
    setSections((prev) => {
      const next = prev.filter((s) => s.uid !== uid);
      if (currentUid === uid) {
        setActiveUid(next[0]?.uid || null);
      }
      return next;
    });
  };

  const handleToggleSectionHidden = (uid, e) => {
    e?.stopPropagation?.();
    setSections((prev) =>
      prev.map((sec) => (sec.uid === uid ? { ...sec, hidden: !sec.hidden } : sec))
    );
    setSaveStatus('Unsaved changes');
  };

  const handleDuplicateSection = (sec, e) => {
    e?.stopPropagation?.();
    if (!sec) return;
    const copy = {
      ...sec,
      uid: generateSectionUid(),
      name: `${sec.name} (Copy)`,
    };
    setSections((prev) => {
      const idx = prev.findIndex((s) => s.uid === sec.uid);
      const next = [...prev];
      next.splice(idx >= 0 ? idx + 1 : next.length, 0, copy);
      return next;
    });
    setActiveUid(copy.uid);
    setSaveStatus('Unsaved changes');
  };

  const handleRenameSection = (uid, nextName) => {
    setSections((prev) =>
      prev.map((sec) => (sec.uid === uid ? { ...sec, name: nextName } : sec))
    );
    setSaveStatus('Unsaved changes');
  };

  const handleUpdateSectionCodeBox = (uid, patch) => {
    setSections((prev) =>
      prev.map((sec) => (sec.uid === uid ? { ...sec, ...patch } : sec))
    );
    setSaveStatus('Unsaved changes');
  };

  const handleApplyCodeBoxToAll = (sourceSec) => {
    const nextTheme =
      sourceSec?.codeBoxTheme && sourceSec.codeBoxTheme !== 'inherit'
        ? sourceSec.codeBoxTheme
        : codeBoxTheme || 'black';
    const nextBg = sourceSec?.customCodeColor || '';
    const nextText = sourceSec?.customCodeTextColor || '';

    setCodeBoxTheme(nextTheme);
    if (nextBg) setCustomCodeColor(nextBg);
    setCustomCodeTextColor(nextText);

    setSections((prev) =>
      prev.map((sec) => ({
        ...sec,
        codeBoxTheme: nextTheme,
        customCodeColor: nextBg,
        customCodeTextColor: nextText,
      }))
    );
    setSaveStatus('Unsaved changes');
  };

  const handleMoveSection = (index, delta, e) => {
    e?.stopPropagation?.();
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    setSections((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleDragStart = (index) => {
    dragIndexRef.current = index;
  };

  const handleDropSection = (dropIndex) => {
    const fromIndex = dragIndexRef.current;
    dragIndexRef.current = null;
    if (fromIndex === null || fromIndex === dropIndex) return;
    setSections((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(dropIndex, 0, moved);
      return copy;
    });
  };

  const handleAddPresetSection = (preset) => {
    const created = createSectionItem(preset.id, preset.name, preset.markdown);
    setSections((prev) => [...prev, created]);
    setActiveUid(created.uid);
    setMobileSectionsOpen(false);
  };

  const handleAddCustomSection = () => {
    const title = sectionSearch.trim() || 'Custom Section';
    const created = createSectionItem(
      'custom',
      title,
      `## ${title}\n\nDescribe this section here.`
    );
    setSections((prev) => [...prev, created]);
    setActiveUid(created.uid);
    setSectionSearch('');
    setMobileSectionsOpen(false);
  };

  // --- Google Gemini AI Actions ---
  const handleRunGeminiAi = async (action = 'write') => {
    const cleanPrompt = aiPrompt.trim();
    const currentCode = activeSection?.markdown || '';

    if (action === 'write' && !cleanPrompt) {
      setAiError('Type a command or prompt telling Gemini AI what Markdown to write.');
      return;
    }

    if (action !== 'write' && !currentCode.trim() && !cleanPrompt) {
      setAiError('Select or type some Markdown in the editor first, or enter a prompt.');
      return;
    }

    if (aiAbortRef.current) aiAbortRef.current.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;

    setAiLoading(true);
    setAiError('');

    try {
      const res = await fetch('/api/md-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          action,
          prompt: cleanPrompt,
          currentMarkdown: currentCode,
          sectionName: activeSection?.name || '',
          documentMarkdown: aiScope === 'document' ? assembledMarkdown : '',
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || `Gemini AI request failed (HTTP ${res.status}).`);
      }

      setAiResult({
        markdown: payload.markdown,
        suggestedTitle: payload.suggestedTitle || activeSection?.name || 'AI Section',
        summary: payload.summary || 'Ready to apply',
        action,
      });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setAiError(err?.message || 'Could not reach Google Gemini AI.');
    } finally {
      if (aiAbortRef.current === controller) {
        aiAbortRef.current = null;
      }
      setAiLoading(false);
    }
  };

  const handleApplyAiResult = (applyMode) => {
    if (!aiResult?.markdown) return;

    if (applyMode === 'replace') {
      if (activeSection) {
        handleSectionChange(aiResult.markdown);
      } else {
        const created = createSectionItem(
          'custom',
          aiResult.suggestedTitle || 'AI Section',
          aiResult.markdown
        );
        setSections([created]);
        setActiveUid(created.uid);
        setSaveStatus('Unsaved changes');
      }
      setAiResult(null);
      return;
    }

    if (applyMode === 'append') {
      if (activeSection) {
        const existing = (activeSection.markdown || '').trim();
        const combined = existing
          ? `${existing}\n\n${aiResult.markdown}`
          : aiResult.markdown;
        handleSectionChange(combined);
      } else {
        const created = createSectionItem(
          'custom',
          aiResult.suggestedTitle || 'AI Section',
          aiResult.markdown
        );
        setSections([created]);
        setActiveUid(created.uid);
        setSaveStatus('Unsaved changes');
      }
      setAiResult(null);
      return;
    }

    if (applyMode === 'new-block') {
      const created = createSectionItem(
        'custom',
        aiResult.suggestedTitle || 'AI Section',
        aiResult.markdown
      );
      setSections((prev) => [...prev, created]);
      setActiveUid(created.uid);
      setSaveStatus('Unsaved changes');
      setAiResult(null);
      return;
    }

    if (applyMode === 'split') {
      const parsed = parseMarkdownToSections(aiResult.markdown);
      if (parsed.length > 0) {
        setSections((prev) => [...prev, ...parsed]);
        setActiveUid(parsed[0].uid);
        setSaveStatus('Unsaved changes');
      }
      setAiResult(null);
    }
  };

  // --- Viewer / Import Actions (opens read-only full-screen View Mode) ---
  const openMarkdownInViewer = (markdownText, label, outFilename, rawBaseUrl = '') => {
    setViewerDoc({
      markdown: markdownText,
      sourceLabel: label || '',
      filename: outFilename || 'README.md',
      rawBaseUrl,
    });
    setViewerTab('preview');
    setShowPasteBox(false);
    setError('');
  };

  const handleImportGithub = async (e, overrideRepo = null) => {
    e?.preventDefault?.();
    const target = overrideRepo || githubInput;
    if (!target.trim()) {
      setError('Enter a public GitHub repo (e.g. facebook/react), GitHub URL, or raw .md URL.');
      return;
    }
    setIsLoadingRepo(true);
    setError('');
    try {
      const res = await fetchGithubReadme(target);
      openMarkdownInViewer(res.markdown, res.sourceLabel, res.filename, res.rawBaseUrl || '');
    } catch (err) {
      setError(err?.message || 'Could not import Markdown from GitHub.');
    } finally {
      setIsLoadingRepo(false);
    }
  };

  const handleOpenLocalMarkdown = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const text = await file.text();
      openMarkdownInViewer(text, `Local file: ${file.name}`, file.name);
    } catch {
      setError('Could not read the selected Markdown file.');
    }
    e.target.value = '';
  };

  const handleApplyPastedMarkdown = (e) => {
    e.preventDefault();
    if (!pasteInput.trim()) {
      setError('Paste some Markdown content first.');
      return;
    }
    openMarkdownInViewer(pasteInput, 'Pasted Markdown', 'DOCUMENT.md');
    setError('');
  };

  // --- Template Actions (navigates to separate Generator route) ---
  const handleUseTemplate = (tpl) => {
    navigate('/md-generator', { state: { templateId: tpl.id } });
  };

  const filteredLibrary = useMemo(() => {
    const q = sectionSearch.trim().toLowerCase();
    if (!q) return SECTION_LIBRARY;
    return SECTION_LIBRARY.filter((item) => item.name.toLowerCase().includes(q));
  }, [sectionSearch]);

  const isViewerLanding = mode === 'viewer' && !viewerDoc;
  const isGenerator = mode === 'generator';

  return (
    <div
      className={`${isGenerator ? '' : 'tool-container '}md-page ${
        isViewerLanding ? 'md-page-landing' : ''
      } ${isGenerator ? 'md-page-generator' : ''}`}
    >
      {mode === 'templates' && (
        <div className="md-templates-nav">
          <button
            type="button"
            className="md-link-btn"
            onClick={() => navigate('/readme-viewer')}
          >
            README Viewer
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            className="md-link-btn"
            onClick={() => navigate('/md-generator')}
          >
            README Generator
          </button>
        </div>
      )}

      {error && (
        <div className="md-error-banner" role="alert">
          <span>{error}</span>
          <Button variant="ghost" size="sm" onClick={() => setError('')}>
            Dismiss
          </Button>
        </div>
      )}

      {/* MODE 1: MARKDOWN EDITOR & GENERATOR (Dillinger-inspired Tokenized Workspace) */}
      {mode === 'generator' && (
        <section
          className={`md-workspace ${zenMode ? 'is-zen' : ''} ${
            !sidebarOpen ? 'sidebar-collapsed' : ''
          } ${!showPreviewPane ? 'preview-hidden' : ''} ${
            aiPanelOpen ? 'has-ai-open' : ''
          } md-mob-view-${mobileTab}`}
        >
          {/* Dark Chrome Top Navigation Bar */}
          <header className="md-workspace-bar">
            <div className="md-bar-left">
              <button
                type="button"
                className="md-bar-icon-btn"
                onClick={() => {
                  if (window.innerWidth <= 1020) {
                    setMobileSectionsOpen(true);
                  } else {
                    setSidebarOpen((v) => !v);
                  }
                }}
                aria-expanded={sidebarOpen}
                aria-label="Toggle workspace sections sidebar"
                title="Toggle sections sidebar"
              >
                <span aria-hidden="true">☰</span>
              </button>
              <span className="md-brand-mark">.MD EDITOR</span>
            </div>

            <nav className="md-bar-right" aria-label="Primary workspace actions">
              <button
                type="button"
                className="md-bar-btn"
                onClick={() => generatorFileInputRef.current?.click()}
              >
                Import .md
              </button>
              <input
                ref={generatorFileInputRef}
                type="file"
                accept=".md,.markdown,.txt,text/markdown,text/plain"
                onChange={handleImportGeneratorFile}
                hidden
              />

              <div className="md-export-wrap" ref={exportMenuRef}>
                <button
                  type="button"
                  className="md-bar-btn"
                  aria-haspopup="menu"
                  aria-expanded={exportMenuOpen}
                  onClick={() => setExportMenuOpen((v) => !v)}
                >
                  Export as <span aria-hidden="true">▾</span>
                </button>
                {exportMenuOpen && (
                  <div className="md-export-menu" role="menu">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        downloadMarkdownFile(activeDocumentText, filename);
                        setExportMenuOpen(false);
                      }}
                    >
                      Export as Markdown (.md)
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        downloadHtmlFile(filename);
                        setExportMenuOpen(false);
                      }}
                    >
                      Export as HTML (.html)
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        copyText(activeDocumentText, 'global-copy');
                        setExportMenuOpen(false);
                      }}
                    >
                      {copiedKey === 'global-copy' ? 'Copied to clipboard' : 'Copy Markdown'}
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                className={`md-bar-icon-btn md-bar-preview-toggle ${showPreviewPane ? 'is-active' : ''}`}
                onClick={() => setShowPreviewPane((v) => !v)}
                aria-pressed={showPreviewPane}
                aria-label={showPreviewPane ? 'Hide live preview' : 'Show live preview'}
                title={showPreviewPane ? 'Hide live preview' : 'Show live preview'}
              >
                <span aria-hidden="true">◉</span>
              </button>

              <button
                type="button"
                className={`md-bar-icon-btn ${zenMode ? 'is-active' : ''}`}
                onClick={() => setZenMode((v) => !v)}
                aria-pressed={zenMode}
                aria-label={zenMode ? 'Exit fullscreen mode' : 'Enter fullscreen mode'}
                title={zenMode ? 'Exit fullscreen (Esc)' : 'Fullscreen mode'}
              >
                <span aria-hidden="true">{zenMode ? '✕' : '⛶'}</span>
              </button>
            </nav>
          </header>

          {/* Mobile Combined Bar: Sections Drawer Trigger + Code / Preview / Raw Tabs */}
          <div className="md-mobile-bar">
            <div className="md-mobile-top-row">
              <button
                type="button"
                className="md-mob-sec-btn"
                onClick={() => setMobileSectionsOpen(true)}
              >
                Sections ({sections.length})
              </button>

              <div className="md-preview-actions">
                <button
                  type="button"
                  className="md-mob-action-btn"
                  onClick={() => copyText(activeDocumentText, 'global-copy')}
                  disabled={!activeDocumentText.trim()}
                >
                  {copiedKey === 'global-copy' ? 'Copied!' : 'Copy .md'}
                </button>
                <button
                  type="button"
                  className="md-mob-action-btn is-primary"
                  onClick={() => downloadMarkdownFile(activeDocumentText, filename)}
                  disabled={!activeDocumentText.trim()}
                >
                  Download .md
                </button>
              </div>
            </div>

            <div className="md-mobile-tabs" role="tablist" aria-label="Editor and preview">
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'code'}
                className={`md-sub-tab ${mobileTab === 'code' ? 'active' : ''}`}
                onClick={() => setMobileTab('code')}
              >
                Code
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'preview'}
                className={`md-sub-tab ${mobileTab === 'preview' ? 'active' : ''}`}
                onClick={() => {
                  setMobileTab('preview');
                  setRightTab('preview');
                  setShowPreviewPane(true);
                }}
              >
                Preview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'raw'}
                className={`md-sub-tab ${mobileTab === 'raw' ? 'active' : ''}`}
                onClick={() => {
                  setMobileTab('raw');
                  setRightTab('raw');
                  setShowPreviewPane(true);
                }}
              >
                Raw
              </button>
            </div>
          </div>

          <div className="md-workspace-body">
            <div
              className={`md-mobile-backdrop ${mobileSectionsOpen ? 'is-open' : ''}`}
              onClick={() => setMobileSectionsOpen(false)}
              aria-hidden="true"
            />

            {/* Dark Chrome Left Sidebar (Desktop Rail / Mobile Bottom-Up Drawer) */}
            <aside
              className={`md-sections-col ${mobileSectionsOpen ? 'is-open' : ''} ${
                addSectionsOpen ? 'has-addon-open' : ''
              }`}
              aria-label="Documents and integrations"
            >
              <div className="md-sheet-handle" aria-hidden="true" />
              <div className="md-side-head">
                <span className="md-side-kicker">DOCUMENTS ({sections.length})</span>
                <div className="md-sheet-head-actions">
                  {sections.length > 0 && (
                    <button
                      type="button"
                      className="md-side-clear-btn"
                      onClick={() => {
                        setSections([]);
                        setActiveUid(null);
                      }}
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    className="md-sheet-close"
                    onClick={() => setMobileSectionsOpen(false)}
                    aria-label="Close sections"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <button
                type="button"
                className={`md-add-sections-btn ${addSectionsOpen ? 'is-open' : ''}`}
                aria-expanded={addSectionsOpen}
                onClick={() => setAddSectionsOpen((v) => !v)}
              >
                <span>+ ADD SECTIONS</span>
                <span aria-hidden="true">{addSectionsOpen ? '▾' : '▸'}</span>
              </button>

              {addSectionsOpen && (
                <div className="md-addon-panel" role="region" aria-label="Add-on sections">
                  <input
                    type="text"
                    className="md-sec-search"
                    value={sectionSearch}
                    onChange={(e) => setSectionSearch(e.target.value)}
                    placeholder="Search sections..."
                    aria-label="Search Markdown sections"
                  />

                  <button
                    type="button"
                    className="md-lib-item md-lib-custom"
                    onClick={handleAddCustomSection}
                  >
                    <span>+ Custom Section</span>
                    <span className="md-lib-plus" aria-hidden="true">+</span>
                  </button>

                  <div className="md-library-list">
                    {filteredLibrary.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className="md-lib-item"
                        onClick={() => handleAddPresetSection(preset)}
                      >
                        <div className="md-lib-info">
                          <span className="md-lib-name">{preset.name}</span>
                          <span className="md-lib-desc">{getBlockSummary(preset.markdown)}</span>
                        </div>
                        <span className="md-lib-plus" aria-hidden="true">+</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="md-active-sections">
                {sections.length === 0 ? (
                  <p className="md-empty-side">No sections yet. Click + ADD SECTIONS above.</p>
                ) : (
                  sections.map((sec, idx) => {
                    const isActive = sec.uid === currentUid;
                    const secStats = computeDocStats(sec.markdown);
                    const secAlign = detectSectionAlign(sec.markdown);
                    const secColors = extractSectionColors(sec.markdown);
                    const isMenuOpen = openCardMenuUid === sec.uid;
                    const isLastMenuUp =
                      sections.length > 1 && idx === sections.length - 1;
                    return (
                      <div
                        key={sec.uid}
                        draggable
                        onDragStart={() => handleDragStart(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropSection(idx)}
                        onClick={() => {
                          setActiveUid(sec.uid);
                          setOpenCardMenuUid(null);
                          setMobileSectionsOpen(false);
                        }}
                        className={`md-sec-card ${isActive ? 'active' : ''} ${
                          sec.hidden ? 'is-hidden' : ''
                        } ${isMenuOpen ? 'menu-open' : ''}`}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setActiveUid(sec.uid);
                            setOpenCardMenuUid(null);
                            setMobileSectionsOpen(false);
                          }
                        }}
                      >
                        <div className="md-sec-top-row">
                          <span className="md-drag-grip" aria-hidden="true">
                            ⋮⋮
                          </span>
                          <span className="md-sec-title">{sec.name}</span>
                          <div
                            className="md-card-menu-wrap"
                            data-card-menu
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              className={`md-card-dots-btn ${isMenuOpen ? 'is-open' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenCardMenuUid((prev) =>
                                  prev === sec.uid ? null : sec.uid
                                );
                              }}
                              aria-haspopup="menu"
                              aria-expanded={isMenuOpen}
                              aria-label={`Block options for ${sec.name}`}
                              title="Block options"
                            >
                              ⋮
                            </button>
                            {isMenuOpen && (
                              <div
                                className={`md-card-menu ${isLastMenuUp ? 'is-dropup' : ''}`}
                                role="menu"
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  disabled={idx === 0}
                                  onClick={(e) => {
                                    handleMoveSection(idx, -1, e);
                                    setOpenCardMenuUid(null);
                                  }}
                                >
                                  <span>Move Up</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  disabled={idx === sections.length - 1}
                                  onClick={(e) => {
                                    handleMoveSection(idx, 1, e);
                                    setOpenCardMenuUid(null);
                                  }}
                                >
                                  <span>Move Down</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={(e) => {
                                    handleToggleSectionHidden(sec.uid, e);
                                    setOpenCardMenuUid(null);
                                  }}
                                >
                                  <span>{sec.hidden ? 'Show Block' : 'Hide Block'}</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={(e) => {
                                    handleDuplicateSection(sec, e);
                                    setOpenCardMenuUid(null);
                                  }}
                                >
                                  <span>Duplicate</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={(e) => {
                                    handleResetSection(sec.uid, e);
                                    setOpenCardMenuUid(null);
                                  }}
                                >
                                  <span>Reset</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  className="is-danger"
                                  onClick={(e) => {
                                    handleDeleteSection(sec.uid, e);
                                    setOpenCardMenuUid(null);
                                  }}
                                >
                                  <span>Delete</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="md-sec-meta-row">
                          <span className={`md-sec-status ${sec.hidden ? 'is-hidden' : ''}`}>
                            {sec.hidden ? 'Hidden' : 'Visible'}
                          </span>
                          <span>{secStats.words}w · {secStats.lines}L</span>
                          <span>{secAlign}</span>
                          {(secColors.textColor || secColors.bgColor) && (
                            <span
                              className="md-sec-color-dot"
                              style={{
                                backgroundColor: secColors.bgColor || secColors.textColor,
                                borderColor: secColors.textColor || '#ffffff',
                              }}
                              title="Custom block colors applied"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Light Content Area: Document Strip + Split Editor & Preview */}
            <main className="md-workspace-main">
              <div className="md-doc-strip">
                <div className="md-doc-title-group">
                  {editingTitle ? (
                    <input
                      type="text"
                      className="md-doc-title-input"
                      value={filename}
                      onChange={(e) => {
                        setFilename(e.target.value);
                        setSaveStatus('Unsaved changes');
                      }}
                      onBlur={() => setEditingTitle(false)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === 'Escape') {
                          setEditingTitle(false);
                        }
                      }}
                      aria-label="Document filename"
                      autoFocus
                    />
                  ) : (
                    <button
                      type="button"
                      className="md-doc-title-btn"
                      onClick={() => setEditingTitle(true)}
                      aria-label={`Rename ${filename}`}
                    >
                      <span>{filename}</span>
                      <span className="md-doc-pencil" aria-hidden="true">✎</span>
                    </button>
                  )}
                  <span className="md-save-status" aria-live="polite">
                    {saveStatus}
                  </span>
                </div>

                <div className="md-doc-controls">
                  <div className="md-sub-tabs" role="tablist" aria-label="Output view">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={rightTab === 'preview'}
                      className={`md-sub-tab ${rightTab === 'preview' ? 'active' : ''}`}
                      onClick={() => {
                        setRightTab('preview');
                        setShowPreviewPane(true);
                      }}
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={rightTab === 'raw'}
                      className={`md-sub-tab ${rightTab === 'raw' ? 'active' : ''}`}
                      onClick={() => {
                        setRightTab('raw');
                        setShowPreviewPane(true);
                      }}
                    >
                      Raw
                    </button>
                  </div>
                </div>
              </div>

              <div className="md-split-panes">
                {/* Editor Pane */}
                <div className="md-editor-col">
                  <div className="md-editor-footer">
                    <span>
                      {docStats.words} words · {docStats.chars} characters · {docStats.readMin} min read
                    </span>

                    <div className="md-editor-tools">
                      <span className="md-editor-hint">
                        {activeSection ? activeSection.name : 'Empty Workspace'}
                      </span>
                      <button
                        type="button"
                        className={`md-ai-toggle-btn ${aiPanelOpen ? 'is-active' : ''}`}
                        aria-expanded={aiPanelOpen}
                        onClick={() => setAiPanelOpen((v) => !v)}
                      >
                        Gemini AI
                      </button>
                      {activeSection && (
                        <button
                          type="button"
                          className={`md-ctrl-toggle ${blockControlsOpen ? 'is-active' : ''}`}
                          aria-expanded={blockControlsOpen}
                          onClick={() => setBlockControlsOpen((v) => !v)}
                        >
                          {blockControlsOpen ? 'Hide Controls' : 'Block Controls'}
                        </button>
                      )}
                    </div>
                  </div>

                  <textarea
                    className="md-code-textarea"
                    value={activeSection?.markdown || ''}
                    onChange={(e) => handleSectionChange(e.target.value)}
                    placeholder="Start typing Markdown here or import a file..."
                    spellCheck={false}
                    aria-label="Markdown editor"
                  />
                </div>

                {/* Live Preview / Raw Pane */}
                {showPreviewPane && (
                  <div className="md-preview-col">
                    {rightTab === 'preview' ? (
                      <div
                        className="md-preview-pane"
                        ref={previewContentRef}
                        style={codeThemeVars}
                      >
                        <MarkdownPreview
                          markdown={assembledMarkdown}
                          sectionBlocks={sectionPreviewBlocks}
                        />
                      </div>
                    ) : (
                      <pre className="md-raw-pane">{assembledMarkdown}</pre>
                    )}
                  </div>
                )}
              </div>
            </main>
          </div>

          {aiPanelOpen && (
            <div
              ref={aiPanelRef}
              className={`md-ai-panel ${aiDragging ? 'is-dragging' : ''}`}
              style={{ transform: `translateX(calc(-50% + ${aiOffsetX}px))` }}
              role="region"
              aria-label="Google Gemini AI Assistant"
            >
              <div
                className="md-ai-top"
                onPointerDown={handleAiDragStart}
                title="Drag left or right to move horizontally"
              >
                <div className="md-ai-title-wrap">
                  <span className="md-ai-badge">Google Gemini</span>
                </div>

                <div className="md-ai-top-right">
                  <select
                    className="md-ai-select"
                    value={aiAction}
                    onChange={(e) => setAiAction(e.target.value)}
                    aria-label="Gemini AI action mode"
                  >
                    <option value="write">Write Prompt</option>
                    <option value="complete">Complete Code</option>
                    <option value="improve">Improve Code</option>
                    <option value="fix">Fix Syntax</option>
                    <option value="expand">Expand Details</option>
                  </select>

                  <select
                    className="md-ai-select"
                    value={aiScope}
                    onChange={(e) => setAiScope(e.target.value)}
                    aria-label="Gemini AI context scope"
                  >
                    <option value="block">Active Block</option>
                    <option value="document">Full Document</option>
                  </select>
                </div>
              </div>

                  <div className="md-ai-pill-bar">
                    <textarea
                      ref={aiPromptRef}
                      className="md-ai-prompt-input"
                      rows={1}
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          ((e.ctrlKey || e.metaKey) && e.key === 'Enter') ||
                          (e.key === 'Enter' && !e.shiftKey)
                        ) {
                          if (!aiLoading) {
                            e.preventDefault();
                            handleRunGeminiAi(aiAction);
                          }
                        }
                      }}
                      placeholder={
                        aiAction === 'write'
                          ? 'Ask Gemini AI to write Markdown or build a section...'
                          : 'Optional extra instructions, or click Generate to run on your block...'
                      }
                      aria-label="Gemini AI command prompt"
                    />
                    {aiLoading && (
                      <button
                        type="button"
                        className="md-ai-cancel-pill"
                        onClick={() => {
                          if (aiAbortRef.current) aiAbortRef.current.abort();
                          setAiLoading(false);
                        }}
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      className={`md-ai-run-btn ${
                        aiPrompt.trim() || aiAction !== 'write' ? 'is-ready' : ''
                      }`}
                      disabled={aiLoading}
                      onClick={() => handleRunGeminiAi(aiAction)}
                    >
                      {aiLoading ? 'Generating...' : 'Generate'}
                    </button>
                  </div>

                  {aiError && (
                    <div className="md-ai-error" role="alert">
                      {aiError}
                    </div>
                  )}

                  {aiResult && (
                    <div className="md-ai-result-box">
                      <div className="md-ai-result-head">
                        <div>
                          <strong>{aiResult.suggestedTitle}</strong>
                          <span className="md-ai-result-summary"> · {aiResult.summary}</span>
                        </div>
                      </div>
                      <pre className="md-ai-result-pre">{aiResult.markdown}</pre>
                      <div className="md-ai-result-actions">
                        <button
                          type="button"
                          className="md-ai-run-btn"
                          onClick={() => handleApplyAiResult('replace')}
                        >
                          {activeSection ? 'Replace Block' : 'Apply to Editor'}
                        </button>
                        {activeSection && (
                          <button
                            type="button"
                            className="md-ctrl-toggle"
                            onClick={() => handleApplyAiResult('append')}
                          >
                            Append Below
                          </button>
                        )}
                        <button
                          type="button"
                          className="md-ctrl-toggle"
                          onClick={() => handleApplyAiResult('new-block')}
                        >
                          Add as New Block
                        </button>
                        {parseMarkdownToSections(aiResult.markdown).length > 1 && (
                          <button
                            type="button"
                            className="md-ctrl-toggle"
                            onClick={() => handleApplyAiResult('split')}
                          >
                            Split into Blocks
                          </button>
                        )}
                        <button
                          type="button"
                          className="md-ctrl-toggle"
                          onClick={() => setAiResult(null)}
                        >
                          Discard
                        </button>
                      </div>
                    </div>
                  )}
            </div>
          )}

          {activeSection && (
            <>
              <div
                className={`md-ctrl-backdrop ${blockControlsOpen ? 'is-open' : ''}`}
                onClick={() => setBlockControlsOpen(false)}
                aria-hidden="true"
              />
              <div
                ref={ctrlPanelRef}
                className={`md-block-controls ${blockControlsOpen ? 'is-open' : ''} ${
                  ctrlDragging ? 'is-dragging' : ''
                }`}
                style={{
                  '--ctrl-x': `${ctrlPos.x}px`,
                  '--ctrl-y': `${ctrlPos.y}px`,
                }}
                role="region"
                aria-label="Selected block details and controls"
              >
                <div className="md-sheet-handle md-ctrl-sheet-handle" aria-hidden="true" />
                <div
                  className="md-ctrl-window-head"
                  onPointerDown={handleCtrlDragStart}
                  title="Drag to move anywhere on screen"
                >
                  <div className="md-ctrl-window-title">
                    <span className="md-ai-badge">Block Controls</span>
                    <span className="md-ctrl-window-badge">{activeSection.name}</span>
                  </div>
                  <button
                    type="button"
                    className="md-ctrl-close-btn"
                    onClick={() => setBlockControlsOpen(false)}
                    aria-label="Close block controls"
                  >
                    ✕
                  </button>
                </div>

                <div className="md-ctrl-window-body">
                  <div className="md-ctrl-row">
                    <label className="md-ctrl-field">
                      <span>Title</span>
                      <input
                        type="text"
                        className="md-ctrl-input"
                        value={activeSection.name}
                        onChange={(e) => handleRenameSection(activeSection.uid, e.target.value)}
                        aria-label="Block title"
                      />
                    </label>

                    <button
                      type="button"
                      className={`md-ctrl-pill ${activeSection.hidden ? 'is-muted' : 'is-on'}`}
                      onClick={() => handleToggleSectionHidden(activeSection.uid)}
                      aria-pressed={Boolean(activeSection.hidden)}
                    >
                      {activeSection.hidden ? 'Hidden' : 'Visible'}
                    </button>

                    <div className="md-align-group" role="group" aria-label="Section text alignment">
                      {['left', 'center', 'right'].map((alignOpt) => {
                        const isCurrent = detectSectionAlign(activeSection.markdown) === alignOpt;
                        return (
                          <button
                            key={alignOpt}
                            type="button"
                            className={`md-align-btn ${isCurrent ? 'active' : ''}`}
                            aria-pressed={isCurrent}
                            onClick={() =>
                              handleSectionChange(
                                applySectionAlignment(activeSection.markdown, alignOpt)
                              )
                            }
                          >
                            {alignOpt[0].toUpperCase() + alignOpt.slice(1)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {(() => {
                    const colors = extractSectionColors(activeSection.markdown);
                    return (
                      <div className="md-ctrl-row md-ctrl-colors-row">
                        <div className="md-swatch-group">
                          <span className="md-ctrl-label">Text</span>
                          <input
                            type="color"
                            className="md-code-color-picker"
                            value={colors.textColor || '#33333b'}
                            onChange={(e) =>
                              handleSectionChange(
                                applySectionColors(activeSection.markdown, {
                                  ...colors,
                                  textColor: e.target.value,
                                })
                              )
                            }
                            aria-label="Block text color"
                          />
                          {TEXT_COLOR_SWATCHES.map((hex) => (
                            <button
                              key={`t-${hex}`}
                              type="button"
                              className={`md-swatch-btn ${colors.textColor === hex ? 'active' : ''}`}
                              style={{ backgroundColor: hex }}
                              onClick={() =>
                                handleSectionChange(
                                  applySectionColors(activeSection.markdown, {
                                    ...colors,
                                    textColor: hex,
                                  })
                                )
                              }
                              title={`Text color ${hex}`}
                              aria-label={`Set block text color ${hex}`}
                            />
                          ))}
                        </div>

                        <div className="md-swatch-group">
                          <span className="md-ctrl-label">Box</span>
                          <input
                            type="color"
                            className="md-code-color-picker"
                            value={colors.bgColor || '#f5f5fa'}
                            onChange={(e) =>
                              handleSectionChange(
                                applySectionColors(activeSection.markdown, {
                                  ...colors,
                                  bgColor: e.target.value,
                                })
                              )
                            }
                            aria-label="Block background color"
                          />
                          {BG_COLOR_SWATCHES.map((hex) => (
                            <button
                              key={`b-${hex}`}
                              type="button"
                              className={`md-swatch-btn ${colors.bgColor === hex ? 'active' : ''}`}
                              style={{ backgroundColor: hex }}
                              onClick={() =>
                                handleSectionChange(
                                  applySectionColors(activeSection.markdown, {
                                    ...colors,
                                    bgColor: hex,
                                  })
                                )
                              }
                              title={`Box background ${hex}`}
                              aria-label={`Set block background ${hex}`}
                            />
                          ))}
                        </div>

                        {(colors.textColor || colors.bgColor) && (
                          <button
                            type="button"
                            className="md-ctrl-toggle"
                            onClick={() =>
                              handleSectionChange(
                                applySectionColors(activeSection.markdown, {
                                  textColor: '',
                                  bgColor: '',
                                })
                              )
                            }
                          >
                            Reset Color
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {(() => {
                    const secCodeMode =
                      activeSection.codeBoxTheme && activeSection.codeBoxTheme !== 'inherit'
                        ? activeSection.codeBoxTheme
                        : codeBoxTheme;
                    const secResolvedCode =
                      activeSection.codeBoxTheme && activeSection.codeBoxTheme !== 'inherit'
                        ? resolveCodeBoxTheme(
                            activeSection.codeBoxTheme,
                            activeSection.customCodeColor || activeCodeTheme.bg,
                            activeSection.customCodeTextColor || ''
                          )
                        : activeCodeTheme;
                    return (
                      <div className="md-ctrl-row md-ctrl-codebox-row">
                        <div className="md-code-theme-control">
                          <label htmlFor="md-block-code-theme" className="md-code-theme-label">
                            Code Box
                          </label>
                          <select
                            id="md-block-code-theme"
                            className="md-code-theme-select"
                            value={secCodeMode}
                            onChange={(e) => {
                              const nextTheme = e.target.value;
                              handleUpdateSectionCodeBox(activeSection.uid, {
                                codeBoxTheme: nextTheme,
                                customCodeColor:
                                  nextTheme === 'custom'
                                    ? activeSection.customCodeColor || secResolvedCode.bg
                                    : '',
                                customCodeTextColor:
                                  nextTheme === 'custom'
                                    ? activeSection.customCodeTextColor || secResolvedCode.text
                                    : '',
                              });
                            }}
                            aria-label="Block code box theme"
                          >
                            {Object.entries(CODE_BOX_THEMES).map(([key, cfg]) => (
                              <option key={key} value={key}>
                                {cfg.label}
                              </option>
                            ))}
                            <option value="custom">Custom Color</option>
                          </select>
                          <input
                            type="color"
                            className="md-code-color-picker"
                            value={secResolvedCode.bg}
                            onChange={(e) =>
                              handleUpdateSectionCodeBox(activeSection.uid, {
                                codeBoxTheme: 'custom',
                                customCodeColor: e.target.value,
                              })
                            }
                            title="Code box background color"
                            aria-label="Code box background color"
                          />
                          <span className="md-code-theme-label">Text</span>
                          <input
                            type="color"
                            className="md-code-color-picker"
                            value={secResolvedCode.text}
                            onChange={(e) =>
                              handleUpdateSectionCodeBox(activeSection.uid, {
                                codeBoxTheme: secCodeMode || 'black',
                                customCodeColor: activeSection.customCodeColor || '',
                                customCodeTextColor: e.target.value,
                              })
                            }
                            title="Code text color"
                            aria-label="Code text color"
                          />
                          <button
                            type="button"
                            className="md-ctrl-toggle"
                            onClick={() => handleApplyCodeBoxToAll(activeSection)}
                            title="Apply this block's Code Box style to all blocks"
                          >
                            Apply to All
                          </button>
                          {(secCodeMode !== 'black' || Boolean(activeSection.customCodeTextColor)) && (
                            <button
                              type="button"
                              className="md-ctrl-toggle"
                              onClick={() =>
                                handleUpdateSectionCodeBox(activeSection.uid, {
                                  codeBoxTheme: 'black',
                                  customCodeColor: '',
                                  customCodeTextColor: '',
                                })
                              }
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* MODE 2: README / MARKDOWN VIEWER (Landing or Full-Screen Read-Only View) */}
      {mode === 'viewer' && !viewerDoc && (
        <section className="md-viewer-section">
          <div className="md-viewer-landing">
            <div className="md-viewer-intro">
              <h1>README Viewer</h1>
              <p>Read a public GitHub README or open a local Markdown file.</p>
            </div>

            <div className="md-gh-block">
              <label htmlFor="md-gh-repo" className="md-gh-label">
                Public GitHub repository or Markdown file
              </label>
              <form onSubmit={handleImportGithub} className="md-gh-form">
                <input
                  id="md-gh-repo"
                  type="text"
                  className="input-field md-gh-input"
                  value={githubInput}
                  onChange={(e) => setGithubInput(e.target.value)}
                  placeholder="owner/repo or GitHub URL"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isLoadingRepo}
                >
                  {isLoadingRepo ? 'Importing...' : 'Import from GitHub'}
                </Button>
              </form>
            </div>

            <div className="md-viewer-open-row">
              <Button
                variant="primary"
                size="md"
                onClick={() => viewerFileInputRef.current?.click()}
              >
                Open local file
              </Button>
              <input
                ref={viewerFileInputRef}
                type="file"
                accept=".md,.markdown,.mdx,.txt,text/markdown,text/plain"
                onChange={handleOpenLocalMarkdown}
                hidden
              />
              <Button
                variant="outline"
                size="md"
                onClick={() => setShowPasteBox((v) => !v)}
              >
                {showPasteBox ? 'Hide Paste Box' : 'Paste Markdown'}
              </Button>
            </div>

            {showPasteBox && (
              <form onSubmit={handleApplyPastedMarkdown} className="md-paste-form">
                <textarea
                  className="md-paste-textarea"
                  value={pasteInput}
                  onChange={(e) => setPasteInput(e.target.value)}
                  placeholder="# Paste your Markdown content here..."
                  rows={8}
                />
                <Button type="submit" variant="primary" size="md">
                  View Full Screen
                </Button>
              </form>
            )}

            <div className="md-landing-sublinks">
              <button
                type="button"
                className="md-link-btn"
                onClick={() => navigate('/md-generator')}
              >
                README Generator
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                className="md-link-btn"
                onClick={() => navigate('/md-templates')}
              >
                MD Templates
              </button>
            </div>
          </div>
        </section>
      )}

      {mode === 'viewer' && viewerDoc && (
        <section className="md-viewer-fullscreen" aria-label="Full-screen README Viewer">
          <header className="md-fs-header">
            <div className="md-fs-left">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setViewerDoc(null);
                  setError('');
                }}
              >
                ← Open Another
              </Button>
              {viewerDoc.sourceLabel && (
                <span className="md-badge">{viewerDoc.sourceLabel}</span>
              )}
              <span className="md-fs-stats">
                {docStats.words} words · {docStats.lines} lines · {docStats.readMin} min read
              </span>
            </div>

            <div className="md-fs-right">
              <div className="md-sub-tabs" role="tablist" aria-label="Viewer display mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewerTab === 'preview'}
                  className={`md-sub-tab ${viewerTab === 'preview' ? 'active' : ''}`}
                  onClick={() => setViewerTab('preview')}
                >
                  Preview
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewerTab === 'raw'}
                  className={`md-sub-tab ${viewerTab === 'raw' ? 'active' : ''}`}
                  onClick={() => setViewerTab('raw')}
                >
                  Raw
                </button>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => copyText(viewerDoc.markdown, 'fs-copy')}
              >
                {copiedKey === 'fs-copy' ? 'Copied!' : 'Copy .md'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => downloadMarkdownFile(viewerDoc.markdown, viewerDoc.filename)}
              >
                Download .md
              </Button>
            </div>
          </header>

          <div className="md-fs-body">
            {viewerTab === 'preview' ? (
              <div className={`md-fs-layout ${viewerHeadings.length > 0 ? 'has-toc' : ''}`}>
                {viewerHeadings.length > 0 && (
                  <aside className="md-fs-toc" aria-label="Document outline">
                    <span className="md-col-label">Contents</span>
                    <nav className="md-toc-list">
                      {viewerHeadings.map((h, i) => (
                        <a
                          key={`${h.id}-${i}`}
                          href={`#${h.id}`}
                          className={`md-toc-item level-${h.level}`}
                          onClick={(e) => {
                            e.preventDefault();
                            document.getElementById(h.id)?.scrollIntoView({
                              behavior: 'auto',
                              block: 'start',
                            });
                          }}
                        >
                          {h.text}
                        </a>
                      ))}
                    </nav>
                  </aside>
                )}

                <article className="md-fs-content">
                  <MarkdownPreview
                    markdown={viewerDoc.markdown}
                    rawBaseUrl={viewerDoc.rawBaseUrl || ''}
                  />
                </article>
              </div>
            ) : (
              <pre className="md-fs-raw">{viewerDoc.markdown}</pre>
            )}
          </div>
        </section>
      )}

      {/* MODE 3: READY-MADE .MD TEMPLATES */}
      {mode === 'templates' && (
        <section className="md-templates-grid">
          {MARKDOWN_TEMPLATES.map((tpl) => {
            const tplMarkdown = buildSectionsFromTemplate(tpl)
              .map((s) => s.markdown)
              .join('\n\n');
            return (
              <article key={tpl.id} className="md-tpl-card">
                <div className="md-tpl-head">
                  <h3>{tpl.title}</h3>
                  <span className="md-badge">{tpl.badge}</span>
                </div>
                <p className="md-tpl-desc">{tpl.desc}</p>
                <div className="md-tpl-meta">
                  <code>{tpl.filename}</code>
                  {tpl.sectionIds && <span>{tpl.sectionIds.length} sections</span>}
                </div>
                <div className="md-tpl-actions">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleUseTemplate(tpl)}
                  >
                    Use Template
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyText(tplMarkdown, `tpl-${tpl.id}`)}
                  >
                    {copiedKey === `tpl-${tpl.id}` ? 'Copied!' : 'Copy .md'}
                  </Button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
