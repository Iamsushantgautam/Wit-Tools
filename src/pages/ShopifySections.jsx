import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { SHOPIFY_SECTIONS } from '../data/shopifySections';
import { usePageMeta } from '../utils/usePageMeta';
import SectionSearch from '../components/shopify-sections/SectionSearch';
import SectionGrid from '../components/shopify-sections/SectionGrid';
import '../components/shopify-sections/shopifySections.css';

export default function ShopifySections() {
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  usePageMeta({
    title: 'Free Shopify Sections — Copy & Download Ready Liquid Files | Wit Tools',
    description:
      'Explore free, customizable Shopify Online Store 2.0 Liquid sections. Browse previews, copy code, or download .liquid files for your Shopify theme.',
    ogImage: '/shopify-sections/previews/custom-hero-banner.webp',
    url: '/shopify-sections',
  });

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleNotify = useCallback((type, message) => {
    setToast({ type, message });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = SHOPIFY_SECTIONS.filter((sec) => {
      if (!q) return true;

      const haystack = [
        sec.title,
        sec.category,
        sec.description,
        sec.filename,
        ...(sec.features || []),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });

    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [searchQuery]);

  const handleResetFilters = () => {
    setSearchQuery('');
  };

  return (
    <main className="ss-page">
      {toast && (
        <div
          className={`ss-toast ${toast.type === 'error' ? 'is-error' : 'is-success'}`}
          role="status"
          aria-live="polite"
        >
          {toast.type === 'error' ? (
            <AlertCircle size={16} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={16} aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="ss-container">
        <header className="ss-hero">
          <div className="ss-title-row">
            <h1 className="ss-title">Free Shopify Sections</h1>
            <span className="ss-free-pill">
              <Sparkles size={13} aria-hidden="true" />
              <span>100% Free</span>
            </span>
          </div>
          <p className="ss-subtitle">
            Explore free, customizable Shopify Liquid sections. Copy the code or download the Liquid file and enhance your Shopify store.
          </p>
        </header>

        <SectionSearch
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <SectionGrid
          sections={filteredSections}
          onResetFilters={handleResetFilters}
          onNotify={handleNotify}
        />
      </div>
    </main>
  );
}
