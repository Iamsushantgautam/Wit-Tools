import React from 'react';
import { RotateCcw, SearchX } from 'lucide-react';
import SectionCard from './SectionCard';

export default function SectionGrid({
  sections,
  isLoading = false,
  onResetFilters,
  onNotify,
}) {
  if (isLoading) {
    return (
      <div className="ss-grid" aria-busy="true" aria-label="Loading Shopify sections">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="ss-card ss-skeleton-card" aria-hidden="true">
            <div className="ss-skeleton-media" />
            <div className="ss-card-body">
              <div className="ss-skeleton-line is-short" />
              <div className="ss-skeleton-line is-title" />
              <div className="ss-skeleton-line" />
              <div className="ss-skeleton-line is-mid" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!sections || sections.length === 0) {
    return (
      <div className="ss-empty-state" role="status">
        <div className="ss-empty-icon" aria-hidden="true">
          <SearchX size={28} />
        </div>
        <h2>No matching Shopify sections found</h2>
        <p>
          Try clearing your search term or switching back to All Sections to browse every free OS 2.0 template.
        </p>
        {typeof onResetFilters === 'function' && (
          <button
            type="button"
            className="ss-btn ss-btn-primary"
            onClick={onResetFilters}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Show All Sections</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="ss-grid">
      {sections.map((section) => (
        <SectionCard key={section.id} section={section} onNotify={onNotify} />
      ))}
    </div>
  );
}
