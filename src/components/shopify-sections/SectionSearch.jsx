import React from 'react';
import { Search, X } from 'lucide-react';

export default function SectionSearch({
  searchQuery,
  onSearchChange,
}) {
  return (
    <div className="ss-controls-bar">
      <div className="ss-search-wrap">
        <Search size={16} className="ss-search-icon" aria-hidden="true" />
        <input
          type="search"
          className="ss-search-input"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search Shopify sections or AI prompts..."
          aria-label="Search Shopify sections or AI prompts"
        />
        {searchQuery && (
          <button
            type="button"
            className="ss-search-clear"
            onClick={() => onSearchChange('')}
            aria-label="Clear search query"
            title="Clear search"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
