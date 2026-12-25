import { Link } from 'react-router-dom';
import Button from '../Button/Button';
import Favicon from '../Favicon/Favicon';
import { extractDomain } from '../../../utils/faviconCache';
import './ToolCard.css';

const ToolCard = ({ tool, className = '' }) => {
    if (!tool) return null;

    const domain = tool.faviconDomain || extractDomain(tool.url);
    const hasExplicitIconUrl = Boolean(tool.iconUrl);
    const usesRemoteFavicon = hasExplicitIconUrl || Boolean(tool.isExternal && tool.url && tool.useFavicon !== false && domain);

    const hasCustomButtons = Boolean(tool.buttons && tool.buttons.length > 0);
    const isAutoLinkCard = !hasCustomButtons && Boolean(tool.isExternal && tool.url);
    const cardButtons = hasCustomButtons
        ? tool.buttons
        : (isAutoLinkCard ? [{ label: 'Visit', url: tool.url, primary: true, showArrow: true }] : []);
    const isMultiActionCard = Boolean((tool.isExternal || hasCustomButtons) && cardButtons.length > 0);
    const cardClassName = `tool-card wt-card ${isMultiActionCard ? 'wt-card--static' : ''} ${className}`.trim();

    const cardContent = (
        <>
            <div className="wt-card-header">
                <div className={`tool-icon-wrapper ${usesRemoteFavicon ? 'tool-icon-wrapper--image' : (tool.color || '')}`.trim()}>
                    {usesRemoteFavicon ? (
                        <Favicon
                            src={tool.iconUrl || ''}
                            domain={domain}
                            alt={tool.title}
                            className="tool-favicon"
                            fallbackIcon={tool.icon || null}
                            size={64}
                        />
                    ) : (
                        <span className="wt-card-icon-fallback">
                            {tool.icon || <img src="/favicon.svg" alt="Wit Tools" className="tool-favicon" />}
                        </span>
                    )}
                </div>
                <h3>{tool.title}</h3>
                {!isMultiActionCard && (
                    <span className="wt-card-arrow" aria-hidden="true">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 12h14" />
                            <path d="m12 5 7 7-7 7" />
                        </svg>
                    </span>
                )}
            </div>

            <div className="tool-card-content">
                <p>{tool.desc}</p>
                {cardButtons.length > 0 && (
                    <div
                        className="tool-card-buttons tool-card-buttons--end"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {cardButtons.map((btn, idx) => {
                            const isInternalRoute = typeof btn.url === 'string' && btn.url.startsWith('/');
                            const buttonIcon = btn.icon === 'github' ? (
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                                </svg>
                            ) : btn.icon === 'download' ? (
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="7 10 12 15 17 10" />
                                    <line x1="12" y1="15" x2="12" y2="3" />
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
                                    to={isInternalRoute && !btn.download ? btn.url : undefined}
                                    href={isInternalRoute && !btn.download ? undefined : btn.url}
                                    download={btn.download || undefined}
                                    target={btn.download ? '_self' : undefined}
                                    rel={btn.download ? undefined : undefined}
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

    if (isMultiActionCard) {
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
