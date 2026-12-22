const STORAGE_PREFIX = 'wit_bgr_cache:';

function fallbackHash(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

export async function sha256Text(text) {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(text);
      const buf = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fall back on insecure contexts
  }
  return fallbackHash(text);
}

export async function sha256Blob(blob) {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buf = await blob.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fall back below
  }
  return `${blob.size}:${blob.type}`;
}

export async function getCachedBlobUrl(cacheName, key) {
  if (typeof caches === 'undefined' || !key) return null;
  try {
    const cache = await caches.open(cacheName);
    const match = await cache.match(`/_wit_cache/${encodeURIComponent(key)}`);
    if (!match) return null;
    const blob = await match.blob();
    return blob && blob.size > 0 ? URL.createObjectURL(blob) : null;
  } catch {
    return null;
  }
}

export async function putCachedBlob(cacheName, key, blob) {
  if (typeof caches === 'undefined' || !key || !blob) return;
  try {
    const cache = await caches.open(cacheName);
    await cache.put(
      `/_wit_cache/${encodeURIComponent(key)}`,
      new Response(blob, {
        headers: { 'Content-Type': blob.type || 'image/png' },
      })
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function readJsonLru(bucket, key) {
  if (typeof localStorage === 'undefined' || !key) return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${bucket}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.[key] || null;
  } catch {
    return null;
  }
}

export function writeJsonLru(bucket, key, value, maxEntries = 25) {
  if (typeof localStorage === 'undefined' || !key) return;
  try {
    const fullKey = `${STORAGE_PREFIX}${bucket}`;
    const raw = localStorage.getItem(fullKey);
    const map = raw ? JSON.parse(raw) : {};
    delete map[key];
    map[key] = value;

    const keys = Object.keys(map);
    if (keys.length > maxEntries) {
      for (const oldest of keys.slice(0, keys.length - maxEntries)) {
        delete map[oldest];
      }
    }
    localStorage.setItem(fullKey, JSON.stringify(map));
  } catch {
    // Ignore quota failures
  }
}
