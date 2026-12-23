import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function InstallationGuide({
  filename,
  sectionSlug,
  sectionTitle,
  description,
}) {
  const cleanSectionName =
    sectionSlug || String(filename || 'custom-section').replace(/\.liquid$/i, '');

  const steps = [
    {
      title: 'Open your theme code',
      body: 'In Shopify admin go to Online Store > Themes. Next to the theme you want to edit, click the three dots and choose Edit code.',
    },
    {
      title: 'Create the section',
      body: (
        <>
          In the Sections folder click Add a new section, name it{' '}
          <code>{cleanSectionName}</code>, delete the placeholder code, paste in the
          code shown and click Save.
        </>
      ),
    },
    {
      title: 'Add it in the theme editor',
      body: (
        <>
          Click Customize, go to the page area where you want it, click Add
          section and choose <strong>{sectionTitle || 'the new section'}</strong>.
        </>
      ),
    },
    {
      title: 'Make it yours',
      body: 'Change the settings in the sidebar, drag the section where you want it, and click Save.',
    },
  ];

  return (
    <div className="ss-install-col" aria-labelledby="ss-install-heading">
      <span className="ss-kicker">INSTALL</span>
      <h2 id="ss-install-heading" className="ss-install-title">
        Add it to your store in 4 steps
      </h2>

      <div className="ss-install-warn" role="note">
        <AlertTriangle size={16} aria-hidden="true" />
        <span>
          <strong>Important:</strong> Before making any changes to your theme, duplicate it
          in Online Store &gt; Themes so you have a backup.
        </span>
      </div>

      {description && <p className="ss-install-summary">{description}</p>}

      <ol className="ss-install-steps">
        {steps.map((step, index) => (
          <li key={index} className="ss-install-step">
            <span className="ss-step-num" aria-hidden="true">
              {index + 1}
            </span>
            <div className="ss-step-content">
              <h3 className="ss-step-title">{step.title}</h3>
              <p className="ss-step-body">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
