import { useEffect } from 'react';

function setMetaTag(selector, attrName, attrValue, content) {
  let el = document.head.querySelector(selector);
  const existed = Boolean(el);
  const prevContent = el ? el.getAttribute('content') : null;

  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);

  return () => {
    if (!existed && el.parentNode) {
      el.parentNode.removeChild(el);
    } else if (existed && prevContent !== null) {
      el.setAttribute('content', prevContent);
    }
  };
}

/**
 * Sets document title, description, and Open Graph metadata for section library routes.
 */
export function usePageMeta({ title, description, ogImage, url }) {
  useEffect(() => {
    const prevTitle = document.title;
    if (title) document.title = title;

    const cleanups = [];
    if (description) {
      cleanups.push(
        setMetaTag('meta[name="description"]', 'name', 'description', description),
        setMetaTag('meta[property="og:description"]', 'property', 'og:description', description)
      );
    }
    if (title) {
      cleanups.push(setMetaTag('meta[property="og:title"]', 'property', 'og:title', title));
    }
    cleanups.push(setMetaTag('meta[property="og:type"]', 'property', 'og:type', 'website'));

    if (ogImage) {
      const absImage = ogImage.startsWith('http')
        ? ogImage
        : `${window.location.origin}${ogImage}`;
      cleanups.push(setMetaTag('meta[property="og:image"]', 'property', 'og:image', absImage));
    }
    if (url) {
      const absUrl = url.startsWith('http') ? url : `${window.location.origin}${url}`;
      cleanups.push(setMetaTag('meta[property="og:url"]', 'property', 'og:url', absUrl));
    }

    return () => {
      document.title = prevTitle;
      cleanups.forEach((fn) => fn());
    };
  }, [title, description, ogImage, url]);
}
