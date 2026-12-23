import React from 'react';

export default function SectionFilters({
  categories,
  selectedCategory,
  onSelectCategory,
  categoryCounts,
}) {
  return (
    <nav className="ss-filters-wrap" aria-label="Section categories">
      <div className="ss-filters-list" role="tablist">
        {categories.map((cat) => {
          const isActive = selectedCategory === cat;
          const count = categoryCounts[cat] ?? 0;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`ss-filter-pill ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectCategory(cat)}
            >
              <span>{cat}</span>
              <span className="ss-filter-count">{count}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
