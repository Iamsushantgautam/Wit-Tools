import React, { useMemo, useState } from 'react';
import { SHOPIFY_SECTIONS } from '../data/shopifySections';
import { usePageMeta } from '../utils/usePageMeta';
import SectionSearch from '../components/shopify-sections/SectionSearch';
import SectionGrid from '../components/shopify-sections/SectionGrid';
import '../components/shopify-sections/shopifySections.css';

export default function ShopifySections() {
  const [searchQuery, setSearchQuery] = useState('');

  usePageMeta({
    title: 'Shopify Sections & AI Prompts | Wit Tools',
    description:
      'Explore Shopify Online Store 2.0 Liquid sections and AI prompts in one library. View code, copy prompts, or download .liquid files during early access.',
    ogImage: '/shopify-sections/previews/wit-runway.webp',
    url: '/shopify-sections',
  });

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = SHOPIFY_SECTIONS.filter((sec) => {
      if (!q) return true;

      const haystack = [
        sec.title,
        sec.category,
        sec.description,
        sec.filename || '',
        sec.prompt || '',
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
      <div className="ss-container">
        <header className="ss-hero">
          <div className="ss-title-row">
            <h1 className="ss-title">Shopify Sections &amp; AI Prompts</h1>
            <span className="ss-free-pill">Early Access &middot; Paid Later</span>
          </div>
          <p className="ss-subtitle">
            Explore customizable Shopify Liquid sections and AI builder prompts. Currently unlocked for early access; these sections will transition to paid plans in the future.
          </p>
        </header>

        <SectionSearch
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <SectionGrid
          sections={filteredSections}
          onResetFilters={handleResetFilters}
        />
      </div>
    </main>
  );
}
