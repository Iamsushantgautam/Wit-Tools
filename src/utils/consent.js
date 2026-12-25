const CONSENT_STORAGE_KEY = 'wt_cookie_consent';
const CONSENT_EVENT = 'wt:consent-change';
const OPEN_BANNER_EVENT = 'wt:open-cookie-banner';

export function getCookieConsent() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.status === 'accepted' || parsed?.status === 'rejected') {
      return parsed.status;
    }
    return null;
  } catch {
    return null;
  }
}

export function applyGtagConsent(status) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  const granted = status === 'accepted' ? 'granted' : 'denied';
  window.gtag('consent', 'update', {
    analytics_storage: granted,
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
}

export function setCookieConsent(status) {
  if (typeof window === 'undefined') return;
  if (status !== 'accepted' && status !== 'rejected') return;

  try {
    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({
        status,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }

  applyGtagConsent(status);
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: status }));
}

export function onConsentChange(callback) {
  if (typeof window === 'undefined') return () => {};
  const handler = (event) => callback(event.detail);
  window.addEventListener(CONSENT_EVENT, handler);
  return () => window.removeEventListener(CONSENT_EVENT, handler);
}

export function openCookieBanner() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_BANNER_EVENT));
}

export function onOpenCookieBanner(callback) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(OPEN_BANNER_EVENT, callback);
  return () => window.removeEventListener(OPEN_BANNER_EVENT, callback);
}
