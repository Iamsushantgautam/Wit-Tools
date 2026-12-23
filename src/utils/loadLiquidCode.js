const liquidSourceCache = new Map();

/**
 * Lazily fetch and cache raw UTF-8 .liquid section files from local public/ storage.
 */
export async function loadLiquidCode(codePath, signal) {
  if (!codePath) {
    throw new Error('Missing Liquid file path.');
  }

  if (liquidSourceCache.has(codePath)) {
    return liquidSourceCache.get(codePath);
  }

  const response = await fetch(codePath, { signal });
  if (!response.ok) {
    throw new Error(`Failed to load ${codePath} (HTTP ${response.status}).`);
  }

  const text = await response.text();
  // Guard against SPA HTML index fallback when a file is missing
  if (/^\s*<!doctype html/i.test(text)) {
    throw new Error('Liquid section file could not be located on server.');
  }

  liquidSourceCache.set(codePath, text);
  return text;
}
