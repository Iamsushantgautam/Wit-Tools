function escapeScriptClose(js) {
  return String(js || '').replace(/<\/script>/gi, '<\\/script>');
}

function escapeStyleClose(css) {
  return String(css || '').replace(/<\/style>/gi, '<\\/style>');
}

/**
 * Generates an isolated HTML document for <iframe sandbox="allow-scripts">
 * without allow-same-origin so preview JS cannot touch the parent app.
 */
export function buildSandboxedPreviewHtml({
  html,
  css,
  js,
  blockExternalRequests = true,
  isDownloadExport = false,
}) {
  const cspMeta =
    blockExternalRequests && !isDownloadExport
      ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none';" />`
      : '';

  const bridgeErrorReporter = isDownloadExport
    ? ''
    : `<script>
window.addEventListener('error', function(evt) {
  try {
    window.parent.postMessage({
      source: 'wit-shopify-playground',
      type: 'runtime-error',
      message: evt.message || 'Section JavaScript error',
      line: evt.lineno || null
    }, '*');
  } catch (_) {}
});
window.addEventListener('unhandledrejection', function(evt) {
  try {
    var msg = (evt.reason && evt.reason.message) ? evt.reason.message : String(evt.reason || 'Unhandled Promise rejection');
    window.parent.postMessage({
      source: 'wit-shopify-playground',
      type: 'runtime-error',
      message: msg,
      line: null
    }, '*');
  } catch (_) {}
});
window.addEventListener('keydown', function(evt) {
  if (evt.key === 'Escape') {
    try {
      window.parent.postMessage({
        source: 'wit-shopify-playground',
        type: 'escape-key'
      }, '*');
    } catch (_) {}
  }
});
</script>`;

  const safeJs = escapeScriptClose(js);
  const safeCss = escapeStyleClose(css);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  ${cspMeta}
  <title>Shopify Section Preview</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1f2328;
      background: #ffffff;
      -webkit-font-smoothing: antialiased;
    }
    img, svg { max-width: 100%; }
    .shopify-section { position: relative; }
    .slp-simulated-snippet {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      background: #fef3c7;
      color: #92400e;
      font-family: monospace;
      font-size: 12px;
      border: 1px dashed #f59e0b;
    }
    .shopify-pagination {
      display: flex;
      justify-content: center;
      gap: 10px;
      padding: 16px;
      font-size: 13px;
      color: #475569;
    }
    ${safeCss}
  </style>
  ${bridgeErrorReporter}
</head>
<body>
  <div id="shopify-section-playground" class="shopify-section">
    ${html || ''}
  </div>
  ${
    safeJs.trim()
      ? `<script>
(function() {
  try {
    ${safeJs}
  } catch (err) {
    window.parent.postMessage({
      source: 'wit-shopify-playground',
      type: 'runtime-error',
      message: (err && err.message) ? err.message : String(err),
      line: null
    }, '*');
  }
})();
</script>`
      : ''
  }
</body>
</html>`;
}
