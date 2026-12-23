const CACHE_KEY = 'wt_favicon_cache_v1';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_CACHE_ENTRIES = 1000;
const MAX_CONCURRENT_LOADS = 4;

const memoryCache = new Map();
const pendingQueue = [];
const inFlightLoads = new Map();
let activeLoads = 0;
let storageLoaded = false;

function loadStorageCache() {
    if (storageLoaded) return;
    storageLoaded = true;
    if (typeof window === 'undefined' || !window.localStorage) return;

    try {
        const raw = window.localStorage.getItem(CACHE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return;

        const now = Date.now();
        for (const [key, entry] of Object.entries(parsed)) {
            if (entry && typeof entry.ts === 'number' && now - entry.ts < CACHE_TTL_MS) {
                memoryCache.set(key, entry);
            }
        }
    } catch {
        // Ignore storage read errors in restricted environments.
    }
}

let persistTimer = null;
function schedulePersist() {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (persistTimer) return;

    persistTimer = setTimeout(() => {
        persistTimer = null;
        try {
            if (memoryCache.size > MAX_CACHE_ENTRIES) {
                const keysToDelete = memoryCache.size - MAX_CACHE_ENTRIES;
                let count = 0;
                for (const key of memoryCache.keys()) {
                    memoryCache.delete(key);
                    count += 1;
                    if (count >= keysToDelete) break;
                }
            }
            const obj = Object.fromEntries(memoryCache.entries());
            window.localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
        } catch {
            // Ignore storage quota errors.
        }
    }, 400);
}

export function extractDomain(url) {
    if (!url || typeof url !== 'string') return '';
    try {
        return new URL(url).hostname;
    } catch {
        return '';
    }
}

export function buildGstaticFaviconUrl(domain, size = 64) {
    if (!domain) return '';
    const cleanDomain = domain.replace(/^https?:\/\//i, '').split('/')[0];
    return `https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${encodeURIComponent(cleanDomain)}&size=${size}`;
}

export function getCachedFavicon(cacheKey) {
    if (!cacheKey) return null;
    loadStorageCache();

    const entry = memoryCache.get(cacheKey);
    if (!entry) return null;
    if (Date.now() - entry.ts >= CACHE_TTL_MS) {
        memoryCache.delete(cacheKey);
        return null;
    }
    return entry;
}

export function setCachedFavicon(cacheKey, status, url = '') {
    if (!cacheKey) return;
    loadStorageCache();

    // Refresh insertion order for simple LRU eviction.
    memoryCache.delete(cacheKey);
    memoryCache.set(cacheKey, { status, url, ts: Date.now() });
    schedulePersist();
}

function drainQueue() {
    while (activeLoads < MAX_CONCURRENT_LOADS && pendingQueue.length > 0) {
        const nextJob = pendingQueue.shift();
        if (!nextJob) continue;
        activeLoads += 1;
        nextJob();
    }
}

/**
 * Loads an image URL through a bounded concurrency queue and deduplicates
 * simultaneous loads for the same URL across multiple cards.
 */
export function loadFaviconQueued(url) {
    if (!url) return Promise.reject(new Error('Empty favicon URL'));

    const existing = inFlightLoads.get(url);
    if (existing) return existing;

    const promise = new Promise((resolve, reject) => {
        const execute = () => {
            const img = new Image();
            img.decoding = 'async';
            img.referrerPolicy = 'no-referrer';

            const cleanup = () => {
                inFlightLoads.delete(url);
                activeLoads = Math.max(0, activeLoads - 1);
                drainQueue();
            };

            img.onload = () => {
                cleanup();
                resolve(url);
            };

            img.onerror = () => {
                cleanup();
                reject(new Error(`Failed to load favicon: ${url}`));
            };

            img.src = url;
        };

        pendingQueue.push(execute);
        drainQueue();
    });

    inFlightLoads.set(url, promise);
    return promise;
}
