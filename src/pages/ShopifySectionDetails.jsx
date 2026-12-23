import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  ImageOff,
  LayoutGrid,
  Minus,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { findShopifySectionBySlug } from '../data/shopifySections';
import { loadLiquidCode } from '../utils/loadLiquidCode';
import { usePageMeta } from '../utils/usePageMeta';
import CopyCodeButton from '../components/shopify-sections/CopyCodeButton';
import DownloadButton from '../components/shopify-sections/DownloadButton';
import CodeViewer from '../components/shopify-sections/CodeViewer';
import InstallationGuide from '../components/shopify-sections/InstallationGuide';
import '../components/shopify-sections/shopifySections.css';

const SECTION_FAQS = [
  {
    q: 'Does this section work with Shopify Online Store 2.0 themes like Dawn?',
    a: 'Yes. Every section includes a standard JSON schema with presets so it can be added, reordered, and customized inside the Shopify Theme Editor.',
  },
  {
    q: 'Can I customize colours, spacing, and mobile sizing?',
    a: 'Yes. Fonts, padding, margins, background colours, border radius, and separate desktop/mobile layout controls are configurable right in the theme editor sidebar.',
  },
  {
    q: 'Can I add this section multiple times on the same page?',
    a: 'Yes. All CSS rules and inline scripts are scoped to each section instance ID so multiple blocks never conflict.',
  },
  {
    q: 'Do I need any paid Shopify apps or subscriptions?',
    a: 'No. Every section is 100% free vanilla Shopify Liquid, scoped CSS, and lightweight native JavaScript with zero monthly fees.',
  },
];

export default function ShopifySectionDetails() {
  const { slug } = useParams();
  const section = findShopifySectionBySlug(slug);

  const [retryCount, setRetryCount] = useState(0);
  const requestKey = section ? `${section.codePath}|${retryCount}` : '';
  const [codeState, setCodeState] = useState({ key: '', text: '', error: '' });
  const [failedImgPath, setFailedImgPath] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const liquidCode = codeState.key === requestKey ? codeState.text : '';
  const loadError = codeState.key === requestKey ? codeState.error : '';
  const loadingCode = Boolean(section && codeState.key !== requestKey);
  const imgError = Boolean(section && failedImgPath === section.thumbnail);

  usePageMeta({
    title: section
      ? `${section.title} — Free Shopify Liquid Section | Wit Tools`
      : 'Section Not Found — Free Shopify Sections | Wit Tools',
    description:
      section?.description ||
      'Free, ready-to-use Shopify Online Store 2.0 Liquid section files with installation guide.',
    ogImage: section?.thumbnail,
    url: section ? `/shopify-sections/${section.slug}` : '/shopify-sections',
  });

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!section) return undefined;

    const controller = new AbortController();

    loadLiquidCode(section.codePath, controller.signal)
      .then((text) => {
        setCodeState({ key: requestKey, text, error: '' });
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setCodeState({
          key: requestKey,
          text: '',
          error: err?.message || 'Unable to load Liquid source code.',
        });
      });

    return () => controller.abort();
  }, [section, requestKey]);

  const handleNotify = useCallback((type, message) => {
    setToast({ type, message });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  if (!section) {
    return (
      <main className="ss-page ss-details-page">
        <div className="ss-container ss-details-container">
          <div className="ss-empty-state" role="status">
            <div className="ss-empty-icon" aria-hidden="true">
              <AlertCircle size={26} />
            </div>
            <h1>Shopify Section Not Found</h1>
            <p>The requested section slug could not be matched in the Free Shopify Sections library.</p>
            <Link to="/shopify-sections" className="ss-btn ss-btn-primary">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to All Sections</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="ss-page ss-details-page">
      {toast && (
        <div
          className={`ss-toast ${toast.type === 'error' ? 'is-error' : 'is-success'}`}
          role="status"
          aria-live="polite"
        >
          {toast.type === 'error' ? (
            <AlertCircle size={16} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={16} aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="ss-details-shell">
        {/* Band 1: Centered Hero Header & 3 Metadata Pills */}
        <section className="ss-band ss-dh-band">
          <div className="ss-dh-inner">
            <nav className="ss-dh-breadcrumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/shopify-sections">Free Sections</Link>
              <span aria-hidden="true">/</span>
              <span className="is-current" aria-current="page">
                {section.category}
              </span>
            </nav>

            <h1 className="ss-dh-title">{section.title}</h1>
            <p className="ss-dh-subtitle">{section.description}</p>

            <div className="ss-dh-pills">
              <span className="ss-meta-pill">
                <FileText size={14} aria-hidden="true" />
                <span>One section file</span>
              </span>
              <span className="ss-meta-pill">
                <LayoutGrid size={14} aria-hidden="true" />
                <span>{section.category}</span>
              </span>
              <span className="ss-meta-pill">
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>Edit in the theme editor</span>
              </span>
            </div>

            <div className="ss-dh-cta-row">
              <CopyCodeButton
                code={liquidCode}
                codePath={section.codePath}
                label="Copy Code"
                copiedLabel="Copied!"
                variant="primary"
                onNotify={handleNotify}
              />
              <DownloadButton
                code={liquidCode}
                codePath={section.codePath}
                filename={section.filename}
                label="Download Liquid File"
                variant="outline"
                onNotify={handleNotify}
              />
              <Link to="/shopify-sections" className="ss-btn ss-btn-outline">
                <ArrowLeft size={14} aria-hidden="true" />
                <span>All Sections</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Band 2: Framed Showcase Static Preview */}
        <section className="ss-band ss-dp-band" aria-label="Section static preview">
          <div className="ss-dp-stage">
            <div className="ss-dp-pill-top">Preview &middot; What you&apos;ll build</div>

            <figure className="ss-dp-frame">
              {!imgError ? (
                <img
                  key={section.thumbnail}
                  src={section.thumbnail}
                  alt={`${section.title} static preview`}
                  width={1280}
                  height={720}
                  onError={() => setFailedImgPath(section.thumbnail)}
                />
              ) : (
                <div className="ss-card-img-fallback" aria-hidden="true">
                  <ImageOff size={32} />
                  <span>{section.title}</span>
                </div>
              )}
            </figure>

            <p className="ss-dp-pill-bottom">
              Preview with the default settings. Colours, text and layout can all be changed in the theme editor.
            </p>
          </div>
        </section>

        {/* Band 3: 4-Step Install + Dark Code Viewer Split */}
        <section className="ss-band ss-split-band ss-install-code-band">
          <div className="ss-split-left">
            <InstallationGuide
              filename={section.filename}
              sectionSlug={section.slug}
              sectionTitle={section.title}
              description={section.description}
            />
          </div>
          <div className="ss-split-right">
            <CodeViewer
              code={liquidCode}
              filename={section.filename}
              loading={loadingCode}
              error={loadError}
              onRetry={() => setRetryCount((c) => c + 1)}
              onNotify={handleNotify}
            />
          </div>
        </section>

        {/* Band 4: Good to Know / Features & Customization Options Split */}
        <section className="ss-band ss-split-band ss-tips-band" aria-labelledby="ss-tips-heading">
          <div className="ss-split-left">
            <span className="ss-kicker">GOOD TO KNOW</span>
            <h2 id="ss-tips-heading" className="ss-split-title">
              Tips for setting it up
            </h2>
            <div className="ss-tips-meta">
              <span>
                Filename: <code>{section.filename}</code>
              </span>
              <span>
                Updated: <strong>{section.updatedAt}</strong>
              </span>
            </div>
          </div>

          <div className="ss-split-right">
            <ul className="ss-tips-list">
              {section.features.map((feat, idx) => (
                <li key={idx}>
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <div className="ss-tips-options">
              <span className="ss-tips-opt-label">Supported Theme Editor controls:</span>
              <div className="ss-options-wrap">
                {section.customizationOptions.map((opt, idx) => (
                  <span key={idx} className="ss-option-tag">
                    {opt}
                  </span>
                ))}
              </div>
            </div>

            <p className="ss-tips-more">
              Browse more:{' '}
              <Link to="/shopify-sections">All Free Shopify Sections &rarr;</Link>
            </p>
          </div>
        </section>

        {/* Band 5: Frequently Asked Questions Split */}
        <section className="ss-band ss-split-band ss-faq-band" aria-labelledby="ss-faq-heading">
          <div className="ss-split-left">
            <h2 id="ss-faq-heading" className="ss-split-title">
              Frequently asked questions
            </h2>
          </div>

          <div className="ss-split-right ss-faq-col">
            {SECTION_FAQS.map((item, idx) => {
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
