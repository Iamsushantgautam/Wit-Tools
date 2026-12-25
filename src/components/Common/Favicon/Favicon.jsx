import React, { useEffect, useRef, useState } from 'react';
import {
    buildGstaticFaviconUrl,
    getCachedFavicon,
    loadFaviconQueued,
    setCachedFavicon,
} from '../../../utils/faviconCache';
import './Favicon.css';

const Favicon = ({
    src = '',
    domain = '',
    alt = '',
    fallbackIcon = null,
    className = '',
    size = 64,
}) => {
    const cleanSrc = src || '';
    const cleanDomain = domain || '';
    const isLocalAsset =
        cleanSrc.startsWith('/') ||
        cleanSrc.startsWith('data:') ||
        cleanSrc.startsWith('blob:');

    const primaryUrl = isLocalAsset ? '' : (cleanSrc || (cleanDomain ? buildGstaticFaviconUrl(cleanDomain, size) : ''));
    const cacheKey = isLocalAsset ? '' : (cleanSrc ? `url:${cleanSrc}` : (cleanDomain ? `domain:${cleanDomain}` : ''));
    const instanceKey = `${cacheKey}|${primaryUrl}`;

    const cached = cacheKey ? getCachedFavicon(cacheKey) : null;

    const [loadState, setLoadState] = useState({ key: instanceKey, url: '', failed: false });
    const [visibleKey, setVisibleKey] = useState(() => (
        typeof IntersectionObserver === 'undefined' ? instanceKey : ''
    ));
    const hostRef = useRef(null);

    const stateUrl = loadState.key === instanceKey ? loadState.url : '';
    const stateFailed = loadState.key === instanceKey ? loadState.failed : false;

    const resolvedUrl = stateUrl || (cached?.status === 'ok' ? cached.url : '');
    const hasFailed = stateFailed || cached?.status === 'fail';
    const isNearViewport = visibleKey === instanceKey || Boolean(cached);

    // Observe viewport proximity so off-screen cards trigger zero favicon requests.
    useEffect(() => {
        if (!primaryUrl || resolvedUrl || hasFailed || isNearViewport) return undefined;
        const el = hostRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') return undefined;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setVisibleKey(instanceKey);
                    observer.disconnect();
                }
            },
            { rootMargin: '200px 0px' }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [instanceKey, primaryUrl, resolvedUrl, hasFailed, isNearViewport]);

    // Queue remote favicon load once visible and not yet cached.
    useEffect(() => {
        if (!isNearViewport || !primaryUrl || resolvedUrl || hasFailed) return undefined;

        let cancelled = false;

        loadFaviconQueued(primaryUrl)
            .then((loadedUrl) => {
                if (cacheKey) setCachedFavicon(cacheKey, 'ok', loadedUrl);
                if (!cancelled) {
                    setLoadState({ key: instanceKey, url: loadedUrl, failed: false });
                }
            })
            .catch(() => {
                const cdnUrl = cleanDomain ? buildGstaticFaviconUrl(cleanDomain, size) : '';
                if (cdnUrl && cdnUrl !== primaryUrl) {
                    return loadFaviconQueued(cdnUrl)
                        .then((loadedCdnUrl) => {
                            if (cacheKey) setCachedFavicon(cacheKey, 'ok', loadedCdnUrl);
                            if (!cancelled) {
                                setLoadState({ key: instanceKey, url: loadedCdnUrl, failed: false });
                            }
                        })
                        .catch(() => {
                            if (cacheKey) setCachedFavicon(cacheKey, 'fail', '');
                            if (!cancelled) {
                                setLoadState({ key: instanceKey, url: '', failed: true });
                            }
                        });
                }

                if (cacheKey) setCachedFavicon(cacheKey, 'fail', '');
                if (!cancelled) {
                    setLoadState({ key: instanceKey, url: '', failed: true });
                }
                return undefined;
            });

        return () => {
            cancelled = true;
        };
    }, [instanceKey, isNearViewport, primaryUrl, cleanDomain, size, cacheKey, resolvedUrl, hasFailed]);

    if (isLocalAsset) {
        return (
            <img
                src={cleanSrc}
                alt={alt || cleanDomain || 'Site icon'}
                className={`wt-favicon-img ${className}`.trim()}
                loading="lazy"
                decoding="async"
            />
        );
    }

    if (resolvedUrl) {
        return (
            <img
                src={resolvedUrl}
                alt={alt || cleanDomain || 'Site icon'}
                className={`wt-favicon-img ${className}`.trim()}
                loading="lazy"
                decoding="async"
            />
        );
    }

    const monogram = (alt || cleanDomain || 'W').trim().charAt(0).toUpperCase() || 'W';

    return (
        <span ref={hostRef} className="wt-favicon-host" aria-hidden={!fallbackIcon}>
            {fallbackIcon ? (
                <span className="wt-favicon-fallback">{fallbackIcon}</span>
            ) : (
                <span className="wt-favicon-monogram">{monogram}</span>
            )}
        </span>
    );
};

export default Favicon;
