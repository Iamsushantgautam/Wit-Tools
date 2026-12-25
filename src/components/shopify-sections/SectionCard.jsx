import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, ImageOff } from 'lucide-react';

export default function SectionCard({ section }) {
  const [imgError, setImgError] = useState(false);
  const detailsPath = `/shopify-sections/${section.slug}`;
  const hasCode = Boolean(section.codePath);
  const hasPrompt = Boolean(section.prompt);
  const hasThumbnail = Boolean(section.thumbnail);

  return (
    <article className="ss-card">
      {hasThumbnail && (
        <div className="ss-card-media-wrap">
          <Link
            to={detailsPath}
            className="ss-card-media"
            aria-label={`View ${section.title} details`}
          >
            {!imgError ? (
              <img
                src={section.thumbnail}
                alt={`${section.title} preview`}
                loading="lazy"
                decoding="async"
                width={1280}
                height={720}
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="ss-card-img-fallback" aria-hidden="true">
                <ImageOff size={24} />
                <span>{section.title}</span>
              </div>
            )}
          </Link>
        </div>
      )}

      <div className="ss-card-body">
        <div className="ss-card-badges">
          <span className="ss-cat-badge">{section.category}</span>
          {section.isFree && <span className="ss-free-badge">100% Free</span>}
        </div>

        <h2 className="ss-card-title">
          <Link to={detailsPath}>{section.title}</Link>
        </h2>

        <p className="ss-card-desc">{section.description}</p>

        {!hasThumbnail && hasPrompt && (
          <div className="ss-card-prompt-preview" aria-label="Prompt snippet">
            <p>{section.prompt}</p>
          </div>
        )}

        <div className="ss-card-actions">
          <Link to={detailsPath} className="ss-btn ss-btn-primary">
            {hasCode && <Code2 size={14} aria-hidden="true" />}
            <span>{hasCode ? 'View Code' : 'View Prompt'}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
