import React, {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  FileCode2,
  FileJson,
  Info,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  Upload,
  WrapText,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { EXAMPLE_SECTIONS } from './exampleSections';
import { createInitialMockShopifyData } from './mockShopifyData';
import {
  buildInitialBlocksFromSchema,
  deriveSettingsFromSchema,
  extractSectionParts,
  makeBlockId,
  renderShopifySection,
} from './liquidEngine';
import { buildSandboxedPreviewHtml } from './previewBuilder';
import { DynamicBlocksPanel, DynamicSettingsPanel } from './LiquidCustomizer';
import './ShopifyLiquidPlayground.css';

const MonacoEditor = lazy(() => import('@monaco-editor/react'));

class MonacoFallbackBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function registerShopifyLiquidLanguage(monaco) {
  if (!monaco || monaco.languages.getLanguages().some((l) => l.id === 'shopify-liquid')) {
    return;
  }

  monaco.languages.register({ id: 'shopify-liquid' });
  monaco.languages.setLanguageConfiguration('shopify-liquid', {
    comments: { blockComment: ['{% comment %}', '{% endcomment %}'] },
    brackets: [
      ['{%', '%}'],
      ['{{', '}}'],
      ['{', '}'],
      ['[', ']'],
      ['(', ')'],
      ['<', '>'],
    ],
    autoClosingPairs: [
      { open: '{%', close: ' %}' },
      { open: '{{', close: ' }}' },
      { open: '{', close: '}' },
      { open: '[', close: ']' },
      { open: '(', close: ')' },
      { open: '"', close: '"' },
      { open: "'", close: "'" },
      { open: '<!--', close: '-->' },
    ],
  });

  monaco.languages.setMonarchTokensProvider('shopify-liquid', {
    defaultToken: '',
    tokenizer: {
      root: [
        [/\{%-?\s*comment\s*-?%\}/, 'comment', '@liquidComment'],
        [/\{%-?\s*schema\s*-?%\}/, { token: 'keyword.control', next: '@schemaJson', nextEmbedded: 'application/json' }],
        [/\{%-?\s*(?:style|stylesheet)(?:\s+[^%]*)?-?%\}/, { token: 'keyword.control', next: '@liquidStyle', nextEmbedded: 'text/css' }],
        [/\{%-?\s*javascript\s*-?%\}/, { token: 'keyword.control', next: '@liquidJs', nextEmbedded: 'text/javascript' }],
        [/\{\{-?/, 'delimiter.bracket', '@liquidExpr'],
        [/\{%-?/, 'delimiter.bracket', '@liquidTag'],
        [/<!--/, 'comment', '@htmlComment'],
        [/<style\b[^>]*>/, { token: 'tag', next: '@htmlStyle', nextEmbedded: 'text/css' }],
        [/<script\b[^>]*>/, { token: 'tag', next: '@htmlScript', nextEmbedded: 'text/javascript' }],
        [/<\/?[a-zA-Z0-9-]+/, 'tag', '@htmlTag'],
      ],
      liquidComment: [
        [/\{%-?\s*endcomment\s*-?%\}/, 'comment', '@pop'],
        [/./, 'comment'],
      ],
      schemaJson: [
        [/\{%-?\s*endschema\s*-?%\}/, { token: 'keyword.control', next: '@pop', nextEmbedded: '@pop' }],
        [/[\s\S]/, ''],
      ],
      liquidStyle: [
        [/\{%-?\s*end(?:style|stylesheet)\s*-?%\}/, { token: 'keyword.control', next: '@pop', nextEmbedded: '@pop' }],
        [/[\s\S]/, ''],
      ],
      liquidJs: [
        [/\{%-?\s*endjavascript\s*-?%\}/, { token: 'keyword.control', next: '@pop', nextEmbedded: '@pop' }],
        [/[\s\S]/, ''],
      ],
      htmlStyle: [
        [/<\/style>/, { token: 'tag', next: '@pop', nextEmbedded: '@pop' }],
        [/[\s\S]/, ''],
      ],
      htmlScript: [
        [/<\/script>/, { token: 'tag', next: '@pop', nextEmbedded: '@pop' }],
        [/[\s\S]/, ''],
      ],
      liquidExpr: [
        [/-?\}\}/, 'delimiter.bracket', '@pop'],
        [/\|/, 'operator'],
        [/"[^"]*"|'[^']*'/, 'string'],
        [/\d+(\.\d+)?/, 'number'],
        [/\b(section|block|product|collection|collections|shop|cart|routes|settings|request|form|paginate|forloop|true|false|nil|blank|empty)\b/, 'variable.predefined'],
        [/[a-zA-Z_][\w-]*/, 'identifier'],
      ],
      liquidTag: [
        [/-?%\}/, 'delimiter.bracket', '@pop'],
        [/"[^"]*"|'[^']*'/, 'string'],
        [/\d+(\.\d+)?/, 'number'],
        [/\b(if|elsif|else|endif|unless|endunless|for|endfor|case|when|endcase|assign|capture|endcapture|render|include|form|endform|paginate|endpaginate|liquid|echo|cycle|increment|decrement|break|continue|with|in|by|limit|offset|reversed|and|or|not|contains)\b/, 'keyword'],
        [/\b(section|block|product|collection|collections|shop|cart|routes|settings|request|form|forloop|true|false|nil|blank|empty)\b/, 'variable.predefined'],
        [/[a-zA-Z_][\w-]*/, 'identifier'],
      ],
      htmlComment: [
        [/-->/, 'comment', '@pop'],
        [/./, 'comment'],
      ],
      htmlTag: [
        [/\/?>/, 'tag', '@pop'],
        [/\{\{-?/, 'delimiter.bracket', '@liquidExpr'],
        [/\{%-?/, 'delimiter.bracket', '@liquidTag'],
        [/"[^"]*"|'[^']*'/, 'attribute.value'],
        [/[a-zA-Z0-9-:]+(?==)/, 'attribute.name'],
      ],
    },
  });
}

const DEFAULT_EXAMPLE = EXAMPLE_SECTIONS[1] || EXAMPLE_SECTIONS[0]; // Hero Banner

function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function getFieldMap(schemaObj) {
  const map = new Map();
  if (!Array.isArray(schemaObj?.settings)) return map;
  for (const field of schemaObj.settings) {
    if (!field || !field.id || field.type === 'header' || field.type === 'paragraph') continue;
    map.set(field.id, field);
  }
  return map;
}

function isDifferentSectionSchema(prevSchema, nextSchema) {
  if (!prevSchema) return true;
  if ((prevSchema.name || '').trim() !== (nextSchema.name || '').trim()) return true;

  const prevFields = getFieldMap(prevSchema);
  const nextFields = getFieldMap(nextSchema);
  if (prevFields.size >= 2 && nextFields.size >= 2) {
    let overlap = 0;
    for (const id of nextFields.keys()) {
      if (prevFields.has(id)) overlap += 1;
    }
    if (overlap / Math.max(prevFields.size, nextFields.size) < 0.4) {
      return true;
    }
  }
  return false;
}

function reconcileSchemaState(prevSchema, nextSchema, prevSettings, prevBlocks) {
  if (isDifferentSectionSchema(prevSchema, nextSchema)) {
    return {
      settings: deriveSettingsFromSchema(nextSchema, {}),
      blocks: buildInitialBlocksFromSchema(nextSchema),
    };
  }

  const prevFields = getFieldMap(prevSchema);
  const nextFields = getFieldMap(nextSchema);
  const preserved = {};

  for (const [id, nextField] of nextFields.entries()) {
    const prevField = prevFields.get(id);
    if (!prevField) continue;
    if (prevField.type !== nextField.type) continue;
    if (
      prevSettings[id] === prevField.default &&
      nextField.default !== prevField.default
    ) {
      continue;
    }
    if (prevSettings[id] !== undefined) {
      preserved[id] = prevSettings[id];
    }
  }

  const nextSettings = deriveSettingsFromSchema(nextSchema, preserved);

  const nextBlockDefs = new Map(
    (nextSchema?.blocks || []).filter((b) => b?.type).map((b) => [b.type, b])
  );
  const prevBlockTypes = new Set(
    (prevSchema?.blocks || []).filter((b) => b?.type).map((b) => b.type)
  );

  let nextBlocks = prevBlocks;
  if (nextBlockDefs.size === 0) {
    nextBlocks = [];
  } else if (prevBlockTypes.size === 0 && prevBlocks.length === 0) {
    nextBlocks = buildInitialBlocksFromSchema(nextSchema);
  } else {
    const surviving = (prevBlocks || []).filter((b) => nextBlockDefs.has(b.type));
    if (surviving.length === 0 && (prevBlocks || []).length > 0) {
      nextBlocks = buildInitialBlocksFromSchema(nextSchema);
    } else {
      nextBlocks = surviving;
    }
  }

  return {
    settings: nextSettings,
    blocks: nextBlocks,
  };
}

export default function ShopifyLiquidPlayground() {
  const navigate = useNavigate();
  const initialExtracted = useMemo(
    () => extractSectionParts(DEFAULT_EXAMPLE.code),
    []
  );

  const [code, setCode] = useState(DEFAULT_EXAMPLE.code);
  const [sectionTitle, setSectionTitle] = useState(`${DEFAULT_EXAMPLE.id}.liquid`);

  const [sectionSettings, setSectionSettings] = useState(() =>
    deriveSettingsFromSchema(initialExtracted.schema, {})
  );
  const [blocks, setBlocks] = useState(() =>
    buildInitialBlocksFromSchema(initialExtracted.schema)
  );
  const [schema, setSchema] = useState(initialExtracted.schema);

  const mockData = useMemo(() => createInitialMockShopifyData(), []);

  // Workspace UI state
  const [leftTab, setLeftTab] = useState('code'); // 'code' | 'settings' | 'blocks'
  const [mobilePane, setMobilePane] = useState('code'); // 'code' | 'preview' | 'customizer' | 'diagnostics'
  const [autoPreview, setAutoPreview] = useState(true);
  const [wordWrap, setWordWrap] = useState(true);
  const [splitPercent, setSplitPercent] = useState(48);
  const [isResizing, setIsResizing] = useState(false);

  // Preview viewport & security state
  const [viewportMode, setViewportMode] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile' | 'custom'
  const [customWidth, setCustomWidth] = useState(960);
  const [zoom, setZoom] = useState(100);
  const [blockExternalRequests, setBlockExternalRequests] = useState(true);
  const [fullscreenMode, setFullscreenMode] = useState(null); // null | 'workspace' | 'editor' | 'preview'
  const [previewKey, setPreviewKey] = useState(1);

  // Render output & diagnostics
  const [lastValidPreview, setLastValidPreview] = useState({
    srcDoc: '',
    html: '',
    css: '',
    js: '',
  });
  const [renderFailed, setRenderFailed] = useState(false);
  const [renderMs, setRenderMs] = useState(0);
  const [diagnostics, setDiagnostics] = useState([]);
  const [runtimeErrors, setRuntimeErrors] = useState([]);
  const [diagPanelOpen, setDiagPanelOpen] = useState(true);
  const [diagTab, setDiagTab] = useState('issues'); // 'issues' | 'compat'

  // Modals / dropdowns / status
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [notice, setNotice] = useState('');

  // Optional Gemini AI assistant state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiOffsetX, setAiOffsetX] = useState(0);
  const [aiDragging, setAiDragging] = useState(false);
  const [aiAction, setAiAction] = useState('generate'); // 'generate' | 'complete' | 'improve' | 'fix'
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiPreview, setAiPreview] = useState(null); // { code, summary }
  const aiAbortRef = useRef(null);
  const aiPanelRef = useRef(null);
  const aiPromptRef = useRef(null);
  const aiDragCleanupRef = useRef(null);

  const uploadLiquidRef = useRef(null);
  const importJsonRef = useRef(null);
  const fileMenuRef = useRef(null);
  const splitContainerRef = useRef(null);
  const iframeRef = useRef(null);
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const trackedBlobUrlsRef = useRef(new Set());
  const prevSchemaRef = useRef(initialExtracted.schema);
  const lockedReturnModeRef = useRef(null);
  const fileMenuOpenRef = useRef(false);
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    fileMenuOpenRef.current = fileMenuOpen;
  }, [fileMenuOpen]);

  const unlockFullscreen = useCallback(() => {
    lockedReturnModeRef.current = null;
    setFullscreenMode(null);
  }, []);

  const showNotice = useCallback((msg) => {
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(''), 2600);
  }, []);

  const registerBlobUrl = useCallback((url) => {
    if (url && url.startsWith('blob:')) {
      trackedBlobUrlsRef.current.add(url);
    }
  }, []);

  const revokeAllBlobUrls = useCallback(() => {
    for (const url of trackedBlobUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    trackedBlobUrlsRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      if (aiAbortRef.current) aiAbortRef.current.abort();
      if (aiDragCleanupRef.current) aiDragCleanupRef.current();
      revokeAllBlobUrls();
    };
  }, [revokeAllBlobUrls]);

  const clampAiOffsetX = useCallback((rawX) => {
    const panelWidth = aiPanelRef.current?.offsetWidth || 320;
    const maxOffset = Math.max(0, (window.innerWidth - panelWidth) / 2 - 12);
    return Math.max(-maxOffset, Math.min(maxOffset, rawX));
  }, []);

  useEffect(() => {
    if (!aiOpen) return undefined;
    const handleResize = () => {
      setAiOffsetX((prev) => clampAiOffsetX(prev));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [aiOpen, clampAiOffsetX]);

  useEffect(() => {
    const el = aiPromptRef.current;
    if (!el || !aiOpen) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, 36), 144);
    el.style.height = `${nextHeight}px`;
  }, [aiPrompt, aiOpen]);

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

  // Listen strictly to runtime errors and Escape key posted by our preview iframe
  useEffect(() => {
    const onMessage = (event) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.source !== 'wit-shopify-playground') return;
      if (event.data?.type === 'escape-key') {
        if (fileMenuOpenRef.current) {
          setFileMenuOpen(false);
        } else {
          unlockFullscreen();
        }
        return;
      }
      if (event.data?.type === 'runtime-error') {
        setRuntimeErrors((prev) => {
          const msg = event.data.message || 'JavaScript error in section script';
          if (prev.some((e) => e.message === msg)) return prev;
          return [
            ...prev,
            {
              id: `js-err-${Date.now()}-${prev.length}`,
              severity: 'error',
              category: 'Section JS Runtime',
              line: event.data.line || null,
              message: msg,
            },
          ];
        });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [unlockFullscreen]);

  // Close file dropdown menu on outside click; unlock full screen strictly on Escape
  useEffect(() => {
    if (!fileMenuOpen && !fullscreenMode) return undefined;
    const onMouseDown = (e) => {
      if (fileMenuRef.current && !fileMenuRef.current.contains(e.target)) {
        setFileMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (fileMenuOpen) {
        setFileMenuOpen(false);
        return;
      }
      if (!e.defaultPrevented && fullscreenMode) {
        unlockFullscreen();
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fileMenuOpen, fullscreenMode, unlockFullscreen]);

  // Lock page scroll and swipe-back overscroll while full-screen edit mode is active
  useEffect(() => {
    if (!fullscreenMode) return undefined;
    const prevOverflow = document.body.style.overflow;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overscrollBehavior = 'none';
    return () => {
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [fullscreenMode]);

  // Execute Liquid compilation + preview build
  const runPreview = useCallback(
    async ({
      sourceCode = code,
      settingsArg = sectionSettings,
      blocksArg = blocks,
      mockArg = mockData,
      cspArg = blockExternalRequests,
    } = {}) => {
      setRuntimeErrors([]);
      const res = await renderShopifySection({
        source: sourceCode,
        sectionSettings: settingsArg,
        blocks: blocksArg,
        mockData: mockArg,
      });

      setSchema(res.schema);
      setDiagnostics(res.diagnostics);
      setRenderMs(res.renderMs);

      if (res.success) {
        const srcDoc = buildSandboxedPreviewHtml({
          html: res.html,
          css: res.css,
          js: res.js,
          blockExternalRequests: cspArg,
        });
        setLastValidPreview({
          srcDoc,
          html: res.html,
          css: res.css,
          js: res.js,
        });
        setRenderFailed(false);
      } else {
        setRenderFailed(true);
      }
    },
    [code, sectionSettings, blocks, mockData, blockExternalRequests]
  );

  // Initial render & debounced auto-preview
  useEffect(() => {
    if (!autoPreview) return undefined;
    const timer = setTimeout(() => {
      runPreview();
    }, 280);
    return () => clearTimeout(timer);
  }, [code, sectionSettings, blocks, mockData, blockExternalRequests, autoPreview, runPreview]);

  // Initial mount render if autoPreview toggled later
  useEffect(() => {
    runPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push diagnostics directly into Monaco Editor markers
  const allDiagnostics = useMemo(
    () => [...diagnostics, ...runtimeErrors],
    [diagnostics, runtimeErrors]
  );

  useEffect(() => {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    if (!monaco || !editor) return;
    const model = editor.getModel();
    if (!model) return;

    const markers = allDiagnostics
      .filter((d) => Number.isFinite(Number(d.line)) && Number(d.line) > 0)
      .map((d) => {
        const lineNum = Math.min(model.getLineCount(), Math.max(1, Number(d.line)));
        return {
          startLineNumber: lineNum,
          startColumn: 1,
          endLineNumber: lineNum,
          endColumn: model.getLineMaxColumn(lineNum),
          message: `[${d.category}] ${d.message}`,
          severity:
            d.severity === 'error'
              ? monaco.MarkerSeverity.Error
              : d.severity === 'warning'
                ? monaco.MarkerSeverity.Warning
                : monaco.MarkerSeverity.Info,
        };
      });

    monaco.editor.setModelMarkers(model, 'shopify-liquid', markers);
  }, [allDiagnostics]);

  const jumpToEditorLine = (line) => {
    if (!line || !editorRef.current) return;
    setLeftTab('code');
    setMobilePane('code');
    setTimeout(() => {
      const ed = editorRef.current;
      if (!ed) return;
      ed.focus();
      ed.revealLineInCenter(line);
      ed.setPosition({ lineNumber: line, column: 1 });
    }, 40);
  };

  // Resizable split drag handler
  const handleSplitDragStart = (e) => {
    e.preventDefault();
    setIsResizing(true);
    const onMove = (moveEvt) => {
      const rect = splitContainerRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const pct = ((moveEvt.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.max(26, Math.min(72, pct)));
    };
    const onUp = () => {
      setIsResizing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleResetEditor = () => {
    revokeAllBlobUrls();
    const extracted = extractSectionParts(DEFAULT_EXAMPLE.code);
    const nextSettings = deriveSettingsFromSchema(extracted.schema, {});
    const nextBlocks = buildInitialBlocksFromSchema(extracted.schema);

    setSectionTitle(`${DEFAULT_EXAMPLE.id}.liquid`);
    setCode(DEFAULT_EXAMPLE.code);
    prevSchemaRef.current = extracted.schema;
    setSchema(extracted.schema);
    setSectionSettings(nextSettings);
    setBlocks(nextBlocks);
    showNotice('Editor and customizer reset');

    if (!autoPreview) {
      runPreview({
        sourceCode: DEFAULT_EXAMPLE.code,
        settingsArg: nextSettings,
        blocksArg: nextBlocks,
      });
    }
  };

  // Code change syncs schema changes and resets stale settings/blocks when a new section is pasted
  const handleCodeChange = (nextCode) => {
    const val = nextCode ?? '';
    setCode(val);
    const extracted = extractSectionParts(val);

    if (extracted.schema) {
      const reconciled = reconcileSchemaState(
        prevSchemaRef.current,
        extracted.schema,
        sectionSettings,
        blocks
      );
      prevSchemaRef.current = extracted.schema;
      setSchema(extracted.schema);
      setSectionSettings(reconciled.settings);
      setBlocks(reconciled.blocks);
    } else if (!/\{%-?\s*schema\s*-?%\}/i.test(val)) {
      prevSchemaRef.current = null;
      setSchema(null);
      setSectionSettings({});
      setBlocks([]);
    }
  };

  // Dynamic Settings handlers
  const handleChangeSetting = (id, val) => {
    setSectionSettings((prev) => ({ ...prev, [id]: val }));
  };

  // Dynamic Blocks handlers
  const handleAddBlock = (type) => {
    const blockDefs = new Map((schema?.blocks || []).map((b) => [b.type, b]));
    const def = blockDefs.get(type);
    if (!def) return;
    if (typeof schema?.max_blocks === 'number' && blocks.length >= schema.max_blocks) {
      showNotice(`Maximum ${schema.max_blocks} blocks reached`);
      return;
    }
    const defaults = {};
    for (const f of def.settings || []) {
      if (f.id && f.default !== undefined) defaults[f.id] = f.default;
    }
    const nextBlock = {
      id: makeBlockId('block'),
      type,
      settings: defaults,
    };
    setBlocks((prev) => [...prev, nextBlock]);
  };

  const handleRemoveBlock = (id) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleDuplicateBlock = (block) => {
    if (typeof schema?.max_blocks === 'number' && blocks.length >= schema.max_blocks) {
      showNotice(`Maximum ${schema.max_blocks} blocks reached`);
      return;
    }
    const copy = {
      ...block,
      id: makeBlockId('block'),
      settings: { ...(block.settings || {}) },
    };
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === block.id);
      const next = [...prev];
      next.splice(idx >= 0 ? idx + 1 : next.length, 0, copy);
      return next;
    });
  };

  const handleReorderBlocks = (fromIdx, toIdx) => {
    setBlocks((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleUpdateBlockSetting = (blockId, fieldId, value) => {
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === blockId
          ? { ...b, settings: { ...(b.settings || {}), [fieldId]: value } }
          : b
      )
    );
  };

  const handleResetBlocksToPreset = () => {
    setBlocks(buildInitialBlocksFromSchema(schema));
    showNotice('Reset blocks to schema presets');
  };

  // Optional Google Gemini AI handler
  const handleRunGeminiLiquid = async (overrideAction = null) => {
    const mode = overrideAction || aiAction;
    if (mode === 'generate' && !aiPrompt.trim()) {
      setAiError('Describe the Shopify Liquid section you want Gemini AI to build.');
      return;
    }

    if (aiAbortRef.current) aiAbortRef.current.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;

    setAiLoading(true);
    setAiError('');

    try {
      const res = await fetch('/api/shopify-liquid-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          action: mode,
          prompt: aiPrompt.trim(),
          currentCode: code,
          diagnostics: allDiagnostics,
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || `Gemini AI request failed (HTTP ${res.status}).`);
      }

      setAiPreview({
        code: payload.code,
        summary: payload.summary || 'Generated with Google Gemini',
      });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setAiError(err?.message || 'Could not reach Google Gemini AI.');
    } finally {
      if (aiAbortRef.current === controller) aiAbortRef.current = null;
      setAiLoading(false);
    }
  };

  const handleApplyAiCode = () => {
    if (!aiPreview?.code) return;
    const nextCode = aiPreview.code;
    const extracted = extractSectionParts(nextCode);
    const nextSettings = deriveSettingsFromSchema(extracted.schema, {});
    const nextBlocks = buildInitialBlocksFromSchema(extracted.schema);

    setCode(nextCode);
    prevSchemaRef.current = extracted.schema;
    setSchema(extracted.schema);
    setSectionSettings(nextSettings);
    setBlocks(nextBlocks);
    setLeftTab('code');
    setAiPreview(null);
    showNotice('Applied Gemini AI section code');

    if (!autoPreview) {
      runPreview({
        sourceCode: nextCode,
        settingsArg: nextSettings,
        blocksArg: nextBlocks,
      });
    }
  };

  // Import / Export actions
  const handleUploadLiquid = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const extracted = extractSectionParts(text);
      setSectionTitle(file.name || 'custom-section.liquid');
      setCode(text);
      prevSchemaRef.current = extracted.schema;
      setSchema(extracted.schema);
      setSectionSettings(deriveSettingsFromSchema(extracted.schema, {}));
      setBlocks(buildInitialBlocksFromSchema(extracted.schema));
      showNotice(`Loaded ${file.name}`);
    } catch {
      showNotice('Could not read the selected .liquid file');
    }
    e.target.value = '';
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      showNotice('Clipboard permission denied');
    }
  };

  const handleDownloadLiquid = () => {
    const name = sectionTitle.endsWith('.liquid') ? sectionTitle : `${sectionTitle}.liquid`;
    downloadBlob(code, name, 'text/plain;charset=utf-8');
    showNotice(`Downloaded ${name}`);
  };

  const handleDownloadRenderedHtml = () => {
    const htmlDoc = buildSandboxedPreviewHtml({
      html: lastValidPreview.html,
      css: lastValidPreview.css,
      js: lastValidPreview.js,
      blockExternalRequests: false,
      isDownloadExport: true,
    });
    const base = sectionTitle.replace(/\.liquid$/i, '') || 'shopify-section';
    downloadBlob(htmlDoc, `${base}.html`, 'text/html;charset=utf-8');
    showNotice(`Exported ${base}.html`);
  };

  const handleExportSettingsJson = () => {
    const payload = {
      type: sectionTitle.replace(/\.liquid$/i, ''),
      settings: sectionSettings,
      blocks: Object.fromEntries(
        blocks.map((b) => [b.id, { type: b.type, settings: b.settings }])
      ),
      block_order: blocks.map((b) => b.id),
    };
    const base = sectionTitle.replace(/\.liquid$/i, '') || 'section';
    downloadBlob(
      JSON.stringify(payload, null, 2),
      `${base}-settings.json`,
      'application/json;charset=utf-8'
    );
    showNotice('Exported section settings JSON');
  };

  const handleImportSettingsJson = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed?.settings && typeof parsed.settings === 'object') {
        setSectionSettings((prev) => ({ ...prev, ...parsed.settings }));
      }
      if (parsed?.blocks && typeof parsed.blocks === 'object') {
        const order = Array.isArray(parsed.block_order)
          ? parsed.block_order
          : Object.keys(parsed.blocks);
        const importedBlocks = order
          .map((id) => {
            const entry = parsed.blocks[id];
            if (!entry?.type) return null;
            return {
              id,
              type: entry.type,
              settings: entry.settings || {},
            };
          })
          .filter(Boolean);
        setBlocks(importedBlocks);
      }
      showNotice('Imported section settings JSON');
    } catch {
      showNotice('Invalid section settings JSON file');
    }
    e.target.value = '';
  };

  const errorCount = allDiagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = allDiagnostics.filter((d) => d.severity === 'warning').length;

  const viewportWidthPx =
    viewportMode === 'mobile'
      ? 375
      : viewportMode === 'tablet'
        ? 768
        : viewportMode === 'custom'
          ? Math.max(280, Math.min(2000, Number(customWidth) || 960))
          : null;

  const scaleFactor = zoom / 100;
  const isFullscreenPreview = fullscreenMode === 'preview';
  const isFullscreenEditor = fullscreenMode === 'editor';
  const isFullscreenRoot = fullscreenMode !== null;

  const handleBack = () => {
    if (isFullscreenRoot) return;
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div className={`slp-root ${isFullscreenRoot ? 'slp-fullscreen' : ''}`}>
      {/* Top Toolbar */}
      {!isFullscreenPreview && (
        <header className="slp-toolbar">
        <div className="slp-toolbar-group">
          <button
            type="button"
            className="slp-btn"
            disabled={isFullscreenRoot}
            onClick={handleBack}
            title={
              isFullscreenRoot
                ? 'Locked in full screen — click Unlock or press Esc to exit'
                : 'Go back'
            }
            aria-label="Go back"
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>
          <span className="slp-brand">
            <Code2 size={17} className="text-[#e5322d]" />
            <span>Shopify Liquid File Editor</span>
          </span>
          <span className="slp-file-pill" title="Active section filename">
            {sectionTitle}
          </span>
          {notice && <span className="slp-notice-pill">{notice}</span>}
        </div>

        <div className="slp-toolbar-group slp-toolbar-actions">
          <input
            ref={uploadLiquidRef}
            type="file"
            accept=".liquid,.html,.txt"
            hidden
            onChange={handleUploadLiquid}
          />
          <input
            ref={importJsonRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={handleImportSettingsJson}
          />

          <div className="slp-dropdown-wrap" ref={fileMenuRef}>
            <button
              type="button"
              className={`slp-btn ${fileMenuOpen ? 'is-toggled' : ''}`}
              onClick={() => setFileMenuOpen((v) => !v)}
              aria-expanded={fileMenuOpen}
              title="Import or export .liquid, .html, and settings JSON"
            >
              <FileCode2 size={14} />
              <span>Import / Export</span>
              <ChevronDown size={13} />
            </button>

            {fileMenuOpen && (
              <div className="slp-dropdown-menu slp-file-menu" role="menu">
                <div className="slp-dropdown-head">Import</div>
                <div className="slp-dropdown-list">
                  <button
                    type="button"
                    role="menuitem"
                    className="slp-dropdown-item"
                    onClick={() => {
                      setFileMenuOpen(false);
                      uploadLiquidRef.current?.click();
                    }}
                  >
                    <div className="slp-file-row">
                      <Upload size={14} />
                      <div>
                        <div className="slp-dd-title"><span>Import .liquid</span></div>
                        <span className="slp-dd-desc">Load a local .liquid section file</span>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="slp-dropdown-item"
                    onClick={() => {
                      setFileMenuOpen(false);
                      importJsonRef.current?.click();
                    }}
                  >
                    <div className="slp-file-row">
                      <FileJson size={14} />
                      <div>
                        <div className="slp-dd-title"><span>Import Settings JSON</span></div>
                        <span className="slp-dd-desc">Apply saved section & block values</span>
                      </div>
                    </div>
                  </button>
                </div>

                <div className="slp-dropdown-head">Export</div>
                <div className="slp-dropdown-list">
                  <button
                    type="button"
                    role="menuitem"
                    className="slp-dropdown-item"
                    onClick={() => {
                      setFileMenuOpen(false);
                      handleDownloadLiquid();
                    }}
                  >
                    <div className="slp-file-row">
                      <Download size={14} />
                      <div>
                        <div className="slp-dd-title"><span>Export .liquid</span></div>
                        <span className="slp-dd-desc">Download editable section source</span>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="slp-dropdown-item"
                    onClick={() => {
                      setFileMenuOpen(false);
                      handleDownloadRenderedHtml();
                    }}
                  >
                    <div className="slp-file-row">
                      <FileCode2 size={14} />
                      <div>
                        <div className="slp-dd-title"><span>Export .html</span></div>
                        <span className="slp-dd-desc">Download rendered HTML preview</span>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="slp-dropdown-item"
                    onClick={() => {
                      setFileMenuOpen(false);
                      handleExportSettingsJson();
                    }}
                  >
                    <div className="slp-file-row">
                      <FileJson size={14} />
                      <div>
                        <div className="slp-dd-title"><span>Export Settings JSON</span></div>
                        <span className="slp-dd-desc">Save current settings & block order</span>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="slp-btn slp-btn-primary"
            onClick={() => runPreview()}
            title="Render preview now"
          >
            <Play size={14} />
            <span>
              Run <span className="hidden sm:inline">Preview</span>
            </span>
          </button>

          <button
            type="button"
            className={`slp-btn ${autoPreview ? 'is-toggled' : ''}`}
            onClick={() => setAutoPreview((v) => !v)}
            title="Toggle automatic debounced preview"
          >
            <span>Auto: {autoPreview ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            className="slp-btn"
            onClick={handleResetEditor}
            title="Reset code & customizer to default"
          >
            <RotateCcw size={14} />
            <span className="hidden md:inline">Reset</span>
          </button>

          <button
            type="button"
            className="slp-btn"
            onClick={handleCopyCode}
            title="Copy complete Liquid source"
          >
            {copiedCode ? <Check size={14} /> : <Copy size={14} />}
            <span className="hidden md:inline">{copiedCode ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            className={`slp-btn ${isFullscreenRoot ? 'is-toggled' : ''}`}
            onClick={() => {
              if (fullscreenMode) {
                unlockFullscreen();
              } else {
                lockedReturnModeRef.current = 'workspace';
                setFullscreenMode('workspace');
              }
            }}
            title={
              isFullscreenRoot
                ? 'Full screen locked — click here or press Esc to unlock'
                : 'Lock full screen edit mode (unlock only by click or Esc)'
            }
            aria-label="Toggle locked full screen edit mode"
          >
            {isFullscreenRoot ? <Lock size={13} /> : <Maximize2 size={14} />}
            <span className="hidden md:inline">
              {isFullscreenRoot ? 'Unlock Full Screen' : 'Full Screen'}
            </span>
          </button>
        </div>
      </header>
      )}

      {/* Mobile Tab Switcher */}
      {!isFullscreenPreview && !isFullscreenEditor && (
        <div className="slp-mobile-tabs" role="tablist" aria-label="Playground views">
        {[
          { id: 'code', label: 'Code' },
          { id: 'customizer', label: `Settings (${blocks.length})` },
          { id: 'preview', label: 'Preview' },
          {
            id: 'diagnostics',
            label: `Issues (${errorCount + warningCount})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={mobilePane === tab.id}
            className={`slp-mob-tab ${mobilePane === tab.id ? 'active' : ''}`}
            onClick={() => {
              setMobilePane(tab.id);
              if (tab.id === 'customizer' && leftTab === 'code') {
                setLeftTab('settings');
              }
            }}
          >
            {tab.label}
          </button>
        ))}
        </div>
      )}

      {/* Resizable Split Main Workspace */}
      <div
        ref={splitContainerRef}
        className={`slp-workspace slp-mob-${mobilePane} ${isResizing ? 'is-resizing' : ''
          } ${isFullscreenPreview ? 'is-fullscreen' : ''} ${
            isFullscreenEditor ? 'is-fullscreen-editor' : ''
          }`}
      >
        {/* LEFT PANE: Monaco Code Editor + Dynamic Settings + Blocks */}
        {!isFullscreenPreview && (
          <section
            className="slp-left-pane"
            style={{ width: isFullscreenEditor ? '100%' : `${splitPercent}%` }}
            aria-label="Editor and Customizer"
          >
            <div className="slp-subbar">
              <div className="slp-tabs">
                <button
                  type="button"
                  className={`slp-tab ${leftTab === 'code' ? 'active' : ''}`}
                  onClick={() => setLeftTab('code')}
                >
                  <Code2 size={13} />
                  <span>Liquid Code</span>
                </button>
                <button
                  type="button"
                  className={`slp-tab ${leftTab === 'settings' ? 'active' : ''}`}
                  onClick={() => setLeftTab('settings')}
                >
                  <SlidersHorizontal size={13} />
                  <span>Settings</span>
                </button>
                <button
                  type="button"
                  className={`slp-tab ${leftTab === 'blocks' ? 'active' : ''}`}
                  onClick={() => setLeftTab('blocks')}
                >
                  <Layers size={13} />
                  <span>Blocks ({blocks.length})</span>
                </button>
              </div>

              <div className="slp-code-tools">
                {leftTab === 'code' && (
                  <>
                    <button
                      type="button"
                      className={`slp-mini-btn ${aiOpen ? 'is-toggled' : ''}`}
                      onClick={() => setAiOpen((v) => !v)}
                      title="Toggle Google Gemini AI Section Assistant"
                    >
                      <Sparkles size={13} />
                      <span>Gemini AI</span>
                    </button>
                    <button
                      type="button"
                      className={`slp-mini-btn ${wordWrap ? 'is-toggled' : ''}`}
                      onClick={() => setWordWrap((v) => !v)}
                      title="Toggle word wrap"
                    >
                      <WrapText size={13} />
                      <span>Wrap</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className={`slp-mini-btn ${isFullscreenEditor ? 'is-toggled' : ''}`}
                  onClick={() => {
                    if (isFullscreenEditor) {
                      unlockFullscreen();
                    } else {
                      if (fullscreenMode === 'workspace') {
                        lockedReturnModeRef.current = 'workspace';
                      }
                      setFullscreenMode('editor');
                    }
                  }}
                  title={
                    isFullscreenEditor
                      ? 'Editor locked in full screen — click here or press Esc to unlock'
                      : 'Expand editor to full screen (unlock only by click or Esc)'
                  }
                  aria-label="Toggle fullscreen editor"
                >
                  {isFullscreenEditor ? <Lock size={12} /> : <Maximize2 size={13} />}
                  <span>{isFullscreenEditor ? 'Unlock Editor' : 'Full Editor'}</span>
                </button>
              </div>
            </div>

            <div className="slp-left-content">
              {leftTab === 'code' && (
                <div className="slp-editor-wrap">
                  <MonacoFallbackBoundary
                    fallback={
                      <textarea
                        className="slp-fallback-editor"
                        value={code}
                        onChange={(e) => handleCodeChange(e.target.value)}
                        spellCheck={false}
                        aria-label="Liquid source fallback editor"
                      />
                    }
                  >
                    <Suspense
                      fallback={
                        <div className="slp-editor-loading">
                          Loading Monaco Editor...
                        </div>
                      }
                    >
                      <MonacoEditor
                        height="100%"
                        language="shopify-liquid"
                        theme="vs"
                        value={code}
                        onChange={handleCodeChange}
                        beforeMount={registerShopifyLiquidLanguage}
                        onMount={(editor, monaco) => {
                          editorRef.current = editor;
                          monacoRef.current = monaco;
                        }}
                        options={{
                          minimap: { enabled: false },
                          fontSize: 13.5,
                          lineHeight: 21,
                          wordWrap: wordWrap ? 'on' : 'off',
                          folding: true,
                          automaticLayout: true,
                          tabSize: 2,
                          formatOnPaste: true,
                          scrollBeyondLastLine: false,
                          find: { addExtraSpaceOnTop: false },
                        }}
                      />
                    </Suspense>
                  </MonacoFallbackBoundary>
                </div>
              )}

              {leftTab === 'settings' && (
                <div className="slp-scroll-pane">
                  <DynamicSettingsPanel
                    schema={schema}
                    settings={sectionSettings}
                    onChangeSetting={handleChangeSetting}
                    mockData={mockData}
                    onRegisterBlobUrl={registerBlobUrl}
                  />
                </div>
              )}

              {leftTab === 'blocks' && (
                <div className="slp-scroll-pane">
                  <DynamicBlocksPanel
                    schema={schema}
                    blocks={blocks}
                    onAddBlock={handleAddBlock}
                    onRemoveBlock={handleRemoveBlock}
                    onDuplicateBlock={handleDuplicateBlock}
                    onReorderBlocks={handleReorderBlocks}
                    onUpdateBlockSetting={handleUpdateBlockSetting}
                    onResetBlocksToPreset={handleResetBlocksToPreset}
                    mockData={mockData}
                    onRegisterBlobUrl={registerBlobUrl}
                  />
                </div>
              )}
            </div>
          </section>
        )}

        {/* Resizable Split Divider */}
        {!isFullscreenPreview && !isFullscreenEditor && (
          <div
            className="slp-resizer"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize editor and preview panes"
            onPointerDown={handleSplitDragStart}
          />
        )}

        {/* RIGHT PANE: Sandboxed Live Preview + Diagnostics Dock */}
        {!isFullscreenEditor && (
        <section className="slp-right-pane" aria-label="Sandboxed Live Preview">
          <div className="slp-subbar slp-preview-bar">
            <div className="slp-viewport-group">
              {isFullscreenPreview && (
                <button
                  type="button"
                  className="slp-mini-btn"
                  onClick={() => {
                    if (lockedReturnModeRef.current === 'workspace') {
                      setFullscreenMode('workspace');
                    } else {
                      unlockFullscreen();
                    }
                  }}
                  title={
                    lockedReturnModeRef.current === 'workspace'
                      ? 'Back to locked full screen edit mode'
                      : 'Back to editor'
                  }
                  aria-label="Back to editor"
                >
                  <ArrowLeft size={13} />
                  <span>Back</span>
                </button>
              )}
              <button
                type="button"
                className={`slp-mini-btn ${viewportMode === 'desktop' ? 'is-toggled' : ''}`}
                onClick={() => setViewportMode('desktop')}
                title="Desktop viewport (100%)"
              >
                <Monitor size={13} />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                className={`slp-mini-btn ${viewportMode === 'tablet' ? 'is-toggled' : ''}`}
                onClick={() => setViewportMode('tablet')}
                title="Tablet viewport (768px)"
              >
                <Tablet size={13} />
                <span>768px</span>
              </button>
              <button
                type="button"
                className={`slp-mini-btn ${viewportMode === 'mobile' ? 'is-toggled' : ''}`}
                onClick={() => setViewportMode('mobile')}
                title="Mobile viewport (375px)"
              >
                <Smartphone size={13} />
                <span>375px</span>
              </button>
              <label className="slp-custom-width" title="Custom preview width in pixels">
                <input
                  type="number"
                  min={280}
                  max={2000}
                  value={viewportMode === 'custom' ? customWidth : viewportWidthPx || 1200}
                  onChange={(e) => {
                    setViewportMode('custom');
                    setCustomWidth(Number(e.target.value));
                  }}
                  aria-label="Custom width in pixels"
                />
                <span>px</span>
              </label>
            </div>

            <div className="slp-viewport-group">
              <div className="slp-zoom-box">
                <button
                  type="button"
                  className="slp-icon-btn"
                  onClick={() => setZoom((z) => Math.max(50, z - 10))}
                  title="Zoom out"
                >
                  <ZoomOut size={13} />
                </button>
                <select
                  className="slp-zoom-select"
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  aria-label="Preview zoom level"
                >
                  {[50, 75, 90, 100, 110, 125, 150].map((z) => (
                    <option key={z} value={z}>
                      {z}%
                    </option>
                  ))}
                  {![50, 75, 90, 100, 110, 125, 150].includes(zoom) && (
                    <option value={zoom}>{zoom}%</option>
                  )}
                </select>
                <button
                  type="button"
                  className="slp-icon-btn"
                  onClick={() => setZoom((z) => Math.min(150, z + 10))}
                  title="Zoom in"
                >
                  <ZoomIn size={13} />
                </button>
              </div>

              <button
                type="button"
                className={`slp-mini-btn ${blockExternalRequests ? 'is-toggled' : ''}`}
                onClick={() => setBlockExternalRequests((v) => !v)}
                title="Block external network requests inside preview iframe via strict CSP"
              >
                <Shield size={13} />
                <span>{blockExternalRequests ? 'Strict CSP' : 'Remote Media'}</span>
              </button>

              <button
                type="button"
                className="slp-icon-btn"
                onClick={() => {
                  setPreviewKey((k) => k + 1);
                  runPreview();
                }}
                title="Refresh sandboxed iframe"
              >
                <RefreshCw size={13} />
              </button>

              <button
                type="button"
                className={isFullscreenPreview ? 'slp-mini-btn slp-mini-primary' : 'slp-icon-btn'}
                onClick={() => {
                  if (isFullscreenPreview) {
                    unlockFullscreen();
                  } else {
                    if (fullscreenMode === 'workspace') {
                      lockedReturnModeRef.current = 'workspace';
                    }
                    setFullscreenMode('preview');
                  }
                }}
                title={
                  isFullscreenPreview
                    ? 'Unlock fullscreen preview (click here or Esc)'
                    : 'Fullscreen preview'
                }
                aria-label="Toggle fullscreen preview"
              >
                {isFullscreenPreview ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                {isFullscreenPreview && <span>Exit Fullscreen</span>}
              </button>
            </div>
          </div>

          {renderFailed && (
            <div className="slp-stale-banner" role="status">
              <AlertTriangle size={14} />
              <span>
                Render error detected — preserving last valid preview. Check the Errors panel below.
              </span>
            </div>
          )}

          {/* Isolated Sandboxed Iframe Stage */}
          <div className="slp-preview-stage">
            <div
              className="slp-iframe-frame"
              style={{
                width: viewportWidthPx ? `${viewportWidthPx}px` : '100%',
                transform: scaleFactor !== 1 ? `scale(${scaleFactor})` : undefined,
                transformOrigin: 'top center',
                height: scaleFactor !== 1 ? `${100 / scaleFactor}%` : '100%',
              }}
            >
              <iframe
                key={previewKey}
                ref={iframeRef}
                title="Shopify Liquid Section Live Preview"
                className="slp-iframe"
                sandbox="allow-scripts"
                srcDoc={lastValidPreview.srcDoc}
              />
            </div>
          </div>

          {/* Bottom Diagnostics & Shopify Compatibility Panel */}
          <div className={`slp-diag-dock ${diagPanelOpen ? 'is-open' : ''}`}>
            <div className="slp-diag-head">
              <div className="slp-diag-tabs">
                <button
                  type="button"
                  className={`slp-diag-tab ${diagTab === 'issues' ? 'active' : ''}`}
                  onClick={() => {
                    setDiagTab('issues');
                    setDiagPanelOpen(true);
                  }}
                >
                  <span className={`slp-count-badge ${errorCount > 0 ? 'is-err' : ''}`}>
                    {errorCount} Errors
                  </span>
                  <span className={`slp-count-badge ${warningCount > 0 ? 'is-warn' : ''}`}>
                    {warningCount} Warnings
                  </span>
                  <span className="slp-render-ms">{renderMs}ms</span>
                </button>

                <button
                  type="button"
                  className={`slp-diag-tab ${diagTab === 'compat' ? 'active' : ''}`}
                  onClick={() => {
                    setDiagTab('compat');
                    setDiagPanelOpen(true);
                  }}
                >
                  <span>Compatibility Reference</span>
                </button>
              </div>

              <button
                type="button"
                className="slp-icon-btn"
                onClick={() => setDiagPanelOpen((v) => !v)}
                aria-label={diagPanelOpen ? 'Collapse diagnostics' : 'Expand diagnostics'}
              >
                {diagPanelOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
              </button>
            </div>

            {diagPanelOpen && (
              <div className="slp-diag-body">
                {diagTab === 'issues' ? (
                  allDiagnostics.length === 0 ? (
                    <div className="slp-diag-clean">
                      No Liquid, Schema JSON, or JavaScript errors detected.
                    </div>
                  ) : (
                    <ul className="slp-diag-list">
                      {allDiagnostics.map((item) => (
                        <li
                          key={item.id}
                          className={`slp-diag-item is-${item.severity}`}
                        >
                          <span className="slp-diag-icon">
                            {item.severity === 'error' ? (
                              <XCircle size={14} />
                            ) : item.severity === 'warning' ? (
                              <AlertTriangle size={14} />
                            ) : (
                              <Info size={14} />
                            )}
                          </span>
                          <span className="slp-diag-cat">{item.category}</span>
                          {item.line ? (
                            <button
                              type="button"
                              className="slp-line-btn"
                              onClick={() => jumpToEditorLine(item.line)}
                              title="Jump to line in editor"
                            >
                              Ln {item.line}
                            </button>
                          ) : null}
                          <span className="slp-diag-msg">{item.message}</span>
                        </li>
                      ))}
                    </ul>
                  )
                ) : (
                  <div className="slp-compat-grid">
                    <div className="slp-compat-col">
                      <strong className="text-[#059669]">Supported</strong>
                      <p>
                        LiquidJS core logic & loops, <code>section</code> / <code>block</code>{' '}
                        settings, <code>{'{% schema %}'}</code>, <code>{'{% style %}'}</code>,{' '}
                        <code>{'{% stylesheet %}'}</code>, <code>{'{% javascript %}'}</code>,{' '}
                        <code>money</code>, <code>image_url</code>, <code>image_tag</code>,{' '}
                        <code>placeholder_svg_tag</code>, <code>handleize</code>,{' '}
                        <code>color_modify</code>, <code>color_to_rgb</code>.
                      </p>
                    </div>
                    <div className="slp-compat-col">
                      <strong className="text-[#d97706]">Simulated</strong>
                      <p>
                        Mock <code>shop</code>, <code>product</code>, <code>collection</code>,{' '}
                        <code>collections</code>, <code>cart</code>, <code>routes</code>,{' '}
                        <code>settings</code>, <code>request</code>, <code>{'{% form %}'}</code>,{' '}
                        <code>{'{% paginate %}'}</code>, local <code>blob:</code> images, and{' '}
                        <code>asset_url</code> SVG placeholders.
                      </p>
                    </div>
                    <div className="slp-compat-col">
                      <strong className="text-[#e5322d]">Unsupported (Theme-Dependent)</strong>
                      <p>
                        External theme snippets (<code>{'{% render %}'}</code> custom files), live
                        Shopify APIs / Ajax Cart endpoints, checkout / customer accounts, app
                        blocks, and <code>font_face</code> theme font files.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
        )}
      </div>

      {!isFullscreenPreview && aiOpen && (
        <div
          ref={aiPanelRef}
          className={`slp-ai-panel ${aiDragging ? 'is-dragging' : ''}`}
          style={{ transform: `translateX(calc(-50% + ${aiOffsetX}px))` }}
          role="region"
          aria-label="Google Gemini Liquid Assistant"
        >
          <div
            className="slp-ai-top"
            onPointerDown={handleAiDragStart}
            title="Drag left or right to move horizontally"
          >
            <div className="slp-ai-title-wrap">
              <span className="slp-ai-badge">Google Gemini</span>
            </div>

            <div className="slp-ai-top-right">
              <select
                className="slp-ai-select"
                value={aiAction}
                onChange={(e) => setAiAction(e.target.value)}
                aria-label="Gemini AI task mode"
              >
                <option value="generate">Generate New Section</option>
                <option value="complete">Complete Section</option>
                <option value="improve">Improve Section</option>
                <option value="fix">Fix Errors</option>
              </select>
            </div>
          </div>

          <div className="slp-ai-pill-bar">
            <textarea
              ref={aiPromptRef}
              className="slp-ai-prompt-input"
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
                    handleRunGeminiLiquid();
                  }
                }
              }}
              placeholder={
                aiAction === 'generate'
                  ? 'Ask Gemini AI to build a Shopify Liquid section...'
                  : 'Optional instructions (or click Generate to run on current code)...'
              }
              aria-label="Gemini AI prompt"
            />
            {aiLoading && (
              <button
                type="button"
                className="slp-ai-cancel-pill"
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
              className={`slp-ai-run-btn ${
                aiPrompt.trim() || aiAction !== 'generate' ? 'is-ready' : ''
              }`}
              disabled={aiLoading}
              onClick={() => handleRunGeminiLiquid()}
            >
              {aiLoading ? 'Generating...' : 'Generate'}
            </button>
          </div>

          {aiError && (
            <div className="slp-ai-error" role="alert">
              {aiError}
            </div>
          )}

          {aiPreview && (
            <div className="slp-ai-result-box">
              <div className="slp-ai-result-head">
                <strong>Generated Liquid Section</strong>
                <span className="slp-ai-result-summary"> · {aiPreview.summary}</span>
              </div>
              <pre className="slp-ai-result-pre">{aiPreview.code}</pre>
              <div className="slp-ai-result-actions">
                <button
                  type="button"
                  className="slp-ai-run-btn is-ready"
                  onClick={handleApplyAiCode}
                >
                  Apply to Editor
                </button>
                <button
                  type="button"
                  className="slp-ai-cancel-pill"
                  onClick={() => setAiPreview(null)}
                >
                  Discard
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
