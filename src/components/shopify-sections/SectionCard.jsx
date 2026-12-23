import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, ImageOff } from 'lucide-react';
import CopyCodeButton from './CopyCodeButton';
import DownloadButton from './DownloadButton';

export default function SectionCard({ section, onNotify }) {
  const [imgError, setImgError] = useState(false);
  const detailsPath = `/shopify-sections/${section.slug}`;

  return (
    <article className="ss-card">
      <Link
        to={detailsPath}
        className="ss-card-media"
        aria-label={`View ${section.title} Liquid code and details`}
      >
        {!imgError ? (
          <img
            src={section.thumbnail}
            alt={`${section.title} static preview`}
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

      <div className="ss-card-body">
        <div className="ss-card-badges">
          <span className="ss-cat-badge">{section.category}</span>
          {section.isFree && <span className="ss-free-badge">100% Free</span>}
        </div>

        <h2 className="ss-card-title">
          <Link to={detailsPath}>{section.title}</Link>
        </h2>

        <p className="ss-card-desc">{section.description}</p>

        <div className="ss-card-actions">
          <Link to={detailsPath} className="ss-btn ss-btn-primary">
            <Code2 size={14} aria-hidden="true" />
            <span>View Code</span>
          </Link>

          <CopyCodeButton
            codePath={section.codePath}
            label="Copy"
            copiedLabel="Copied!"
            variant="outline"
            onNotify={onNotify}
          />

          <DownloadButton
            codePath={section.codePath}
            filename={section.filename}
            label="Download"
            variant="outline"
            onNotify={onNotify}
          />
        </div>
      </div>
    </article>
  );
}
