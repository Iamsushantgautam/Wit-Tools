import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SearchX, RotateCcw, X } from 'lucide-react';
import { USEFUL_SKILLS } from '../../data/usefulSkills';
import { usePageMeta } from '../../utils/usePageMeta';
import '../../components/shopify-sections/shopifySections.css';

export default function UsefulSkills() {
  const [searchQuery, setSearchQuery] = useState('');

  usePageMeta({
    title: 'Useful Skills | Wit Tools',
    description:
      'Explore ready-to-use AI skill ZIP packages and open-source GitHub repositories in one clean collection.',
    url: '/useful-skills',
  });

  const filteredSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return USEFUL_SKILLS.filter((skill) => {
      if (!q) return true;
      const haystack = [
        skill.title,
        skill.category,
        skill.description,
        skill.sourceLabel || '',
        ...(skill.features || []),
        ...(skill.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery]);

  return (
    <main className="ss-page">
      <div className="ss-container">
        <header className="ss-hero">
          <div className="ss-title-row">
            <h1 className="ss-title">Useful Skills</h1>
          </div>
          <p className="ss-subtitle">
            Browse ready-to-use agent skill ZIP archives and open-source repositories. View setup guides, inspect contents, and download or open on GitHub.
          </p>
        </header>

        <div className="ss-controls-bar">
          <div className="ss-search-wrap">
            <Search size={16} className="ss-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="ss-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills or keywords..."
              aria-label="Search useful skills"
            />
            {searchQuery && (
              <button
                type="button"
                className="ss-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                title="Clear search"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {filteredSkills.length === 0 ? (
          <div className="ss-empty-state" role="status">
            <div className="ss-empty-icon" aria-hidden="true">
              <SearchX size={28} />
            </div>
            <h2>No matching skills found</h2>
            <p>
              Try clearing your search term to view every available skill package and repository.
            </p>
            <button
              type="button"
              className="ss-btn ss-btn-primary"
              onClick={() => setSearchQuery('')}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Show All Skills</span>
            </button>
          </div>
        ) : (
          <div className="ss-grid">
            {filteredSkills.map((skill) => {
              const detailsPath = `/useful-skills/${skill.slug}`;
              return (
                <article key={skill.id} className="ss-card">
                  <div className="ss-card-body">
                    <div className="ss-card-badges">
                      <span className="ss-cat-badge">{skill.category}</span>
                    </div>

                    <h2 className="ss-card-title">
                      <Link to={detailsPath}>{skill.title}</Link>
                    </h2>

                    <p className="ss-card-desc">{skill.description}</p>

                    <div className="ss-card-actions">
                      <Link to={detailsPath} className="ss-btn ss-btn-primary">
                        <span>View Details</span>
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
