import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../Button/Button';
import './ToolCard.css';

const getFaviconUrl = (tool) => {
    if (tool.iconUrl) return tool.iconUrl;
    if (tool.isExternal && tool.url && tool.useFavicon !== false) {
        try {
            const domain = tool.faviconDomain || new URL(tool.url).hostname;
            return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
        } catch {
            return '/favicon.svg';
        }
    }
    return null;
};

const getDomain = (tool) => {
    if (tool?.faviconDomain) return tool.faviconDomain;
    if (!tool?.url) return '';
    try {
        return new URL(tool.url).hostname;
    } catch {
        return '';
    }
};

const ToolCard = ({ tool, className = '' }) => {
    const initialFavicon = tool ? getFaviconUrl(tool) : null;
    const [fallbackState, setFallbackState] = useState({ base: initialFavicon, step: 0 });

    if (!tool) return null;

    const currentStep = fallbackState.base === initialFavicon ? fallbackState.step : 0;
    const domain = getDomain(tool);

    let imgSrc = null;
    if (initialFavicon) {
        if (currentStep === 0) imgSrc = initialFavicon;
        else if (currentStep === 1 && domain) imgSrc = `https://${domain}/favicon.ico`;
        else if (currentStep === 2 && domain) imgSrc = `https://icons.duckduckgo.com/ip3/${domain}.ico`;
    }

    const showImage = Boolean(imgSrc);
    const cardClassName = `tool-card wt-card ${className}`.trim();
    const hasCustomButtons = Boolean(tool.buttons && tool.buttons.length > 0);
    const isAutoLinkCard = !hasCustomButtons && Boolean(tool.isExternal && tool.url);
    const cardButtons = hasCustomButtons
        ? tool.buttons
        : (isAutoLinkCard ? [{ label: 'Visit', url: tool.url, primary: true, showArrow: true }] : []);

    const handleImageLoad = (e) => {
        if (currentStep === 0 && e.target.src.includes('google.com/s2/favicons') && e.target.naturalWidth <= 16 && domain) {
            setFallbackState({ base: initialFavicon, step: 1 });
        }
    };

    const handleImageError = () => {
        if (currentStep === 0 && imgSrc?.includes('google.com/s2/favicons') && domain) {
            setFallbackState({ base: initialFavicon, step: 1 });
            return;
        }
        if (currentStep <= 1 && imgSrc && !imgSrc.includes('duckduckgo.com') && !imgSrc.startsWith('/') && !imgSrc.startsWith('data:') && domain) {
            setFallbackState({ base: initialFavicon, step: 2 });
            return;
        }
        setFallbackState({ base: initialFavicon, step: 3 });
    };

    const cardContent = (
        <>
            <div className="wt-card-header">
                <div className={`tool-icon-wrapper ${showImage ? 'tool-icon-wrapper--image' : (tool.color || '')}`.trim()}>
                    {showImage ? (
                        <img
                            src={imgSrc}
                            alt={tool.title}
                            className="tool-favicon"
                            onLoad={handleImageLoad}
                            onError={handleImageError}
                        />
                    ) : (
                        <span className="wt-card-icon-fallback">
                            {tool.icon || <img src="/favicon.svg" alt="Wit Tools" className="tool-favicon" />}
                        </span>
                    )}
                </div>
                <h3>{tool.title}</h3>
            </div>

            <div className="tool-card-content">
                <p>{tool.desc}</p>
                {cardButtons.length > 0 && (
                    <div
                        className={`tool-card-buttons ${isAutoLinkCard ? 'tool-card-buttons--end' : ''}`.trim()}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {cardButtons.map((btn, idx) => {
                            const isInternalRoute = typeof btn.url === 'string' && btn.url.startsWith('/');
                            const buttonIcon = btn.icon === 'github' ? (
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                                </svg>
                            ) : null;
                            const buttonIconRight = btn.showArrow ? (
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M5 12h14" />
                                    <path d="m12 5 7 7-7 7" />
                                </svg>
                            ) : null;

                            return (
                                <Button
                                    key={idx}
                                    to={isInternalRoute ? btn.url : undefined}
                                    href={isInternalRoute ? undefined : btn.url}
                                    variant="secondary"
                                    size="sm"
                                    className={btn.primary ? 'wt-card-btn-primary' : 'wt-card-btn-secondary'}
                                    icon={buttonIcon}
                                    iconRight={buttonIconRight}
                                >
                                    {btn.label}
                                </Button>
                            );
                        })}
                    </div>
                )}
            </div>
        </>
    );

    if (tool.isExternal && cardButtons.length > 0) {
        return (
            <div className={cardClassName}>
                {cardContent}
            </div>
        );
    }

    if (tool.isExternal) {
        return (
            <a className={cardClassName} href={tool.url} target="_blank" rel="noopener noreferrer">
                {cardContent}
            </a>
        );
    }

    const toPath = tool.id === 'coming-soon'
        ? `/coming-soon?tool=${encodeURIComponent(tool.title)}`
        : `/${tool.id}`;

    return (
        <Link className={cardClassName} to={toPath}>
            {cardContent}
        </Link>
    );
};

export default ToolCard;
