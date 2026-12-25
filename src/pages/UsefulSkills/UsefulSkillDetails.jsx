import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileArchive,
  GitBranch,
  LayoutGrid,
  Minus,
  Plus,
} from 'lucide-react';
import { findUsefulSkillBySlug } from '../../data/usefulSkills';
import { usePageMeta } from '../../utils/usePageMeta';
import '../../components/shopify-sections/shopifySections.css';

const SKILL_FAQS = [
  {
    q: 'How do I install a downloaded skill ZIP?',
    a: 'Download the .zip file, extract its folder into your workspace .agents/skills/ or global agent skills directory, and ensure SKILL.md is inside that skill folder.',
  },
  {
    q: 'Where do GitHub-linked skills come from?',
    a: 'GitHub links point directly to the public upstream open-source repository so you can inspect the source code, read installation docs, and check the latest releases.',
  },
  {
    q: 'Are these skills free to use?',
    a: 'Yes. Skills listed here are free to download or access from their respective open-source repositories; check any upstream LICENSE file for repository terms.',
  },
];

export default function UsefulSkillDetails() {
  const { slug } = useParams();
  const skill = findUsefulSkillBySlug(slug);
  const [openFaqIndex, setOpenFaqIndex] = useState(null);

  usePageMeta({
    title: skill ? `${skill.title} | Useful Skills | Wit Tools` : 'Skill Not Found | Wit Tools',
    description:
      skill?.description ||
      'Download agent skill ZIP files or open verified open-source repositories on Wit Tools.',
    url: skill ? `/useful-skills/${skill.slug}` : '/useful-skills',
  });

  if (!skill) {
    return (
      <main className="ss-page ss-details-page">
        <div className="ss-container ss-details-container">
          <div className="ss-empty-state" role="status">
            <div className="ss-empty-icon" aria-hidden="true">
              <AlertCircle size={26} />
            </div>
            <h1>Skill Not Found</h1>
            <p>The requested skill could not be found in the Useful Skills collection.</p>
            <Link to="/useful-skills" className="ss-btn ss-btn-primary">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to Useful Skills</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="ss-page ss-details-page">
      <div className="ss-details-shell">
        {/* Band 1: Centered Hero Header & Metadata Pills */}
        <section className="ss-band ss-dh-band">
          <div className="ss-dh-inner">
            <nav className="ss-dh-breadcrumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/useful-skills">Useful Skills</Link>
              <span aria-hidden="true">/</span>
              <span className="is-current" aria-current="page">
                {skill.category}
              </span>
            </nav>

            <h1 className="ss-dh-title">{skill.title}</h1>
            <p className="ss-dh-subtitle">{skill.description}</p>

            <div className="ss-dh-pills">
              <span className="ss-meta-pill">
                {skill.kind === 'zip' ? (
                  <FileArchive size={14} aria-hidden="true" />
                ) : (
                  <GitBranch size={14} aria-hidden="true" />
                )}
                <span>{skill.kind === 'zip' ? 'ZIP Skill Package' : 'GitHub Repository'}</span>
              </span>
              <span className="ss-meta-pill">
                <LayoutGrid size={14} aria-hidden="true" />
                <span>{skill.category}</span>
              </span>
            </div>

            <div className="ss-dh-cta-row">
              {skill.downloadUrl && (
                <a
                  href={skill.downloadUrl}
                  download={skill.downloadFilename || true}
                  className="ss-btn ss-btn-primary"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>Download ZIP</span>
                </a>
              )}
              {skill.githubUrl && (
                <a
                  href={skill.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`ss-btn ${skill.downloadUrl ? 'ss-btn-outline' : 'ss-btn-primary'}`}
                >
                  <span>Open on GitHub</span>
                </a>
              )}
              <Link to="/useful-skills" className="ss-btn ss-btn-outline">
                <ArrowLeft size={14} aria-hidden="true" />
                <span>All Skills</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Band 2: Setup Steps + Package / Repository Overview Split */}
        <section className="ss-band ss-split-band ss-install-code-band">
          <div className="ss-split-left">
            <div className="ss-install-col">
              <span className="ss-kicker">SETUP GUIDE</span>
              <h2 className="ss-install-title">Add it in 4 steps</h2>
              <p className="ss-install-summary">{skill.description}</p>

              <ol className="ss-install-steps">
                {skill.installSteps.map((step, idx) => (
                  <li key={idx} className="ss-install-step">
                    <span className="ss-step-num" aria-hidden="true">
                      {idx + 1}
                    </span>
                    <div className="ss-step-content">
                      <h3 className="ss-step-title">{step.title}</h3>
                      <p className="ss-step-body">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="ss-split-right ss-prompt-left">
            <span className="ss-kicker">
              {skill.kind === 'zip' ? 'PACKAGE CONTENTS' : 'REPOSITORY DETAILS'}
            </span>
            <h2 className="ss-split-title">
              {skill.kind === 'zip' ? 'Included files' : 'Source overview'}
            </h2>
            <div className="ss-prompt-viewer">
              <pre className="ss-prompt-pre">{skill.summaryLines.join('\n')}</pre>
            </div>
          </div>
        </section>

        {/* Band 3: Good to Know / Features & Tags Split */}
        <section className="ss-band ss-split-band ss-tips-band" aria-labelledby="ss-tips-heading">
          <div className="ss-split-left">
            <span className="ss-kicker">GOOD TO KNOW</span>
            <h2 id="ss-tips-heading" className="ss-split-title">
              Key highlights
            </h2>
            <div className="ss-tips-meta">
              <span>
                Source: <code>{skill.sourceLabel}</code>
              </span>
              <span>
                Updated: <strong>{skill.updatedAt}</strong>
              </span>
            </div>
          </div>

          <div className="ss-split-right">
            <ul className="ss-tips-list">
              {skill.features.map((feat, idx) => (
                <li key={idx}>
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <div className="ss-tips-options">
              <span className="ss-tips-opt-label">Topics &amp; keywords:</span>
              <div className="ss-options-wrap">
                {skill.tags.map((tag, idx) => (
                  <span key={idx} className="ss-option-tag">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <p className="ss-tips-more">
              Browse more:{' '}
              <Link to="/useful-skills">All Useful Skills &rarr;</Link>
            </p>
          </div>
        </section>

        {/* Band 4: Frequently Asked Questions Split */}
        <section className="ss-band ss-split-band ss-faq-band" aria-labelledby="ss-faq-heading">
          <div className="ss-split-left">
            <h2 id="ss-faq-heading" className="ss-split-title">
              Frequently asked questions
            </h2>
          </div>

          <div className="ss-split-right ss-faq-col">
            {SKILL_FAQS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx} className="ss-faq-row">
                  <button
                    type="button"
                    className="ss-faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex((prev) => (prev === idx ? null : idx))}
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <Minus size={16} aria-hidden="true" />
                    ) : (
                      <Plus size={16} aria-hidden="true" />
                    )}
                  </button>
                  {isOpen && <p className="ss-faq-answer">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
