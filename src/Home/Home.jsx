import React, { useEffect, useMemo, useRef, useState } from 'react';
import { tools, HOME_CATEGORY_ORDER } from '../data/toolsData';
import ToolCard from '../components/Common/ToolCard/ToolCard';
import Button from '../components/Common/Button/Button';
import './Home.css';

const INITIAL_VISIBLE_TOOLS = 24;
const VISIBLE_BATCH_SIZE = 24;

const ToolCardSkeleton = ({ tool }) => {
    const hasCustomButtons = Boolean(tool?.buttons && tool.buttons.length > 0);
    const isAutoLinkCard = !hasCustomButtons && Boolean(tool?.isExternal && tool?.url);
    const buttonCount = hasCustomButtons ? tool.buttons.length : (isAutoLinkCard ? 1 : 0);

    return (
        <div className="tool-card wt-card skeleton" aria-hidden="true">
            <div className="wt-card-header">
                <div className="skeleton-box wt-skeleton-icon"></div>
                <div className="skeleton-box wt-skeleton-title"></div>
            </div>
            <div className="tool-card-content">
                <div className="wt-skeleton-lines">
                    <div className="skeleton-box wt-skeleton-line"></div>
                    <div className="skeleton-box wt-skeleton-line short"></div>
                </div>
                {buttonCount > 0 && (
                    <div className={`tool-card-buttons ${isAutoLinkCard ? 'tool-card-buttons--end' : ''}`.trim()}>
                        {Array.from({ length: buttonCount }).map((_, idx) => (
                            <div key={idx} className="skeleton-box wt-skeleton-btn"></div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

const Home = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [activeCategory, setActiveCategory] = useState('All');
    const [visibleLimit, setVisibleLimit] = useState(INITIAL_VISIBLE_TOOLS);
    const loadMoreRef = useRef(null);

    useEffect(() => {
        const timer = setTimeout(() => setIsLoading(false), 350);
        return () => clearTimeout(timer);
    }, []);

    const filteredTools = useMemo(() => {
        const q = searchTerm.toLowerCase();
        return tools.filter(tool => {
            if (tool.isVisible === false) return false;
            const matchCategory = activeCategory === 'All' || tool.category === activeCategory;
            const matchSearch = !q ||
                tool.title.toLowerCase().includes(q) ||
                tool.desc.toLowerCase().includes(q) ||
                tool.category.toLowerCase().includes(q) ||
                (tool.tags && tool.tags.some(tag => tag.toLowerCase().includes(q)));
            return matchCategory && matchSearch;
        });
    }, [searchTerm, activeCategory]);

    // Windowed category grouping so 1,000+ tools mount incrementally instead of all at once.
    const { visibleSections, hasMoreTools } = useMemo(() => {
        const sections = [];
        let remaining = visibleLimit;
        let renderedTotal = 0;

        for (const cat of HOME_CATEGORY_ORDER) {
            const catTools = filteredTools.filter(t => t.category === cat);
            if (catTools.length === 0) continue;

            if (remaining <= 0) break;
            const slice = catTools.slice(0, remaining);
            sections.push({ category: cat, items: slice });
            remaining -= slice.length;
            renderedTotal += slice.length;
        }

        return {
            visibleSections: sections,
            hasMoreTools: renderedTotal < filteredTools.length,
        };
    }, [filteredTools, visibleLimit]);

    useEffect(() => {
        if (isLoading || !hasMoreTools) return undefined;
        const sentinel = loadMoreRef.current;
        if (!sentinel || typeof IntersectionObserver === 'undefined') return undefined;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setVisibleLimit((prev) => prev + VISIBLE_BATCH_SIZE);
                }
            },
            { rootMargin: '400px 0px' }
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [isLoading, hasMoreTools]);

    return (
        <div className="home-container">
            <header className="hero-section">
                <h1 className="home-title">The Master Hub for <span style={{ color: 'var(--primary)' }}>Tools</span></h1>
                <p className="home-subtitle">
                    Effortless processing. Instant results. 100% Secure.
                </p>

                <div className="search-container">
                    <div className={`search-bar ${searchTerm ? 'has-value' : ''}`}>
                        <svg className="search-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search tools, tags, or categories..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setVisibleLimit(INITIAL_VISIBLE_TOOLS);
                            }}
                        />
                        {searchTerm && (
                            <button
                                className="search-clear-btn"
                                onClick={() => {
                                    setSearchTerm('');
                                    setVisibleLimit(INITIAL_VISIBLE_TOOLS);
                                }}
                                title="Clear"
                            >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                    </div>

                    {(searchTerm || activeCategory !== 'All') && (
                        <div className="home-search-meta">
                            <span className="home-result-count"><strong>{filteredTools.length}</strong> result{filteredTools.length !== 1 ? 's' : ''}</span>
                            <button
                                className="home-clear-all"
                                onClick={() => {
                                    setSearchTerm('');
                                    setActiveCategory('All');
                                    setVisibleLimit(INITIAL_VISIBLE_TOOLS);
                                }}
                            >
                                Clear all filters
                            </button>
                        </div>
                    )}
                </div>
            </header>

            <div className="tools-sections-wrapper">
                {visibleSections.map(({ category, items }) => (
                    <section key={category} className="tool-category-section">
                        <div className="section-header">
                            <h2 className="section-title">{category}</h2>
                            <div className="section-line"></div>
                        </div>
                        <div className="tool-grid">
                            {isLoading ? (
                                items.map((tool) => (
                                    <ToolCardSkeleton key={tool.id} tool={tool} />
                                ))
                            ) : (
                                items.map(tool => (
                                    <ToolCard key={tool.id} tool={tool} />
                                ))
                            )}
                        </div>
                    </section>
                ))}

                {!isLoading && hasMoreTools && (
                    <div ref={loadMoreRef} className="home-load-more">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setVisibleLimit((prev) => prev + VISIBLE_BATCH_SIZE)}
                        >
                            Show More Tools ({filteredTools.length - visibleSections.reduce((acc, s) => acc + s.items.length, 0)} remaining)
                        </Button>
                    </div>
                )}

                {filteredTools.length === 0 && (
                    <div className="no-results">
                        <div className="no-results-icon">🔍</div>
                        <h3>No tools found matching "{searchTerm}"</h3>
                        <p>Try searching for broader terms like "Image" or "PDF".</p>
                        <Button
                            variant="secondary"
                            size="md"
                            onClick={() => {
                                setSearchTerm('');
                                setVisibleLimit(INITIAL_VISIBLE_TOOLS);
                            }}
                        >
                            Clear Search
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Home;
