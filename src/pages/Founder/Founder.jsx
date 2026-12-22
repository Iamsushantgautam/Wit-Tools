import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/Common/Button/Button';
import chromeExtensions from '../../data/chromeExtensions.json';
import witpinLogo from '../../WitPin/imgs/witpin-logo.png';
import './Founder.css';

const FOUNDER_IMAGE = '/founder.png';

const ExternalLinkIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
);

const ArrowDownIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19" />
    <polyline points="19 12 12 19 5 12" />
  </svg>
);

const ArrowUpRightIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="7" y1="17" x2="17" y2="7" />
    <polyline points="7 7 17 7 17 17" />
  </svg>
);

const GlobeIcon = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <line x1="2" y1="12" x2="22" y2="12" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
  </svg>
);

const PuzzleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z" />
  </svg>
);

const ShieldCheckIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const CodeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="16 18 22 12 16 6" />
    <polyline points="8 6 2 12 8 18" />
  </svg>
);

const MailIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

const GitHubIcon = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

const LinkedInIcon = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
  </svg>
);

const InstagramIcon = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

const ShopifyBagIcon = () => (
  <svg viewBox="0 0 48 48" width="28" height="28" aria-hidden="true">
    <path fill="#7cb342" d="M37.216,11.78c-0.023-0.211-0.211-0.305-0.351-0.305s-3.21-0.234-3.21-0.234s-2.132-2.132-2.39-2.343c-0.234-0.234-0.68-0.164-0.867-0.117c-0.023,0-0.469,0.141-1.195,0.375c-0.726-2.086-1.968-3.984-4.194-3.984h-0.211C24.187,4.375,23.391,4,22.735,4c-5.155,0-7.639,6.444-8.412,9.725c-2.015,0.633-3.445,1.054-3.609,1.125c-1.125,0.351-1.148,0.375-1.289,1.429c-0.117,0.797-3.046,23.456-3.046,23.456L29.179,44l12.373-2.671C41.575,41.282,37.24,11.991,37.216,11.78z M27.937,9.483c-0.562,0.164-1.242,0.375-1.921,0.609V9.671c0-1.265-0.164-2.296-0.469-3.117C26.718,6.695,27.445,7.984,27.937,9.483L27.937,9.483z M24.117,6.812c0.305,0.797,0.516,1.922,0.516,3.468v0.234c-1.265,0.398-2.601,0.797-3.984,1.242C21.422,8.804,22.899,7.351,24.117,6.812L24.117,6.812z M22.617,5.359c0.234,0,0.469,0.094,0.656,0.234c-1.664,0.773-3.421,2.718-4.148,6.655 c-1.101,0.351-2.156,0.656-3.163,0.984C16.806,10.233,18.915,5.359,22.617,5.359z" />
    <path fill="#558b2f" d="M36.865,11.428c-0.141,0-3.21-0.234-3.21-0.234s-2.132-2.132-2.39-2.343C31.17,8.757,31.053,8.71,30.96,8.71L29.249,44l12.373-2.671c0,0-4.335-29.338-4.359-29.549C37.169,11.569,37.005,11.475,36.865,11.428z" />
    <path fill="#fff" d="M24.792,18.593l-1.475,4.449c0,0-1.337-0.715-2.927-0.715c-2.374,0-2.489,1.498-2.489,1.867c0,2.028,5.301,2.812,5.301,7.583c0,3.757-2.374,6.177-5.578,6.177c-3.872,0-5.808-2.397-5.808-2.397l1.037-3.411c0,0,2.028,1.752,3.734,1.752c1.129,0,1.59-0.876,1.59-1.521c0-2.651-4.333-2.766-4.333-7.145c0-3.665,2.628-7.214,7.952-7.214C23.777,17.994,24.792,18.593,24.792,18.593z" />
  </svg>
);

const getExtMeta = (id) => {
  const ext = chromeExtensions.find((item) => item.id === id);
  const githubBtn = ext?.buttons?.find((btn) => btn.icon === 'github');
  return {
    url: ext?.url || '#',
    githubUrl: githubBtn?.url || null,
    iconUrl: ext?.iconUrl || null,
  };
};

export function Founder() {
  const [imgError, setImgError] = useState(false);

  const witscraper = getExtMeta('shopify-scraper');
  const witpin = getExtMeta('witpin');
  const witcopy = getExtMeta('wit-text-copier');
  const witmedia = getExtMeta('wit-media-downloader');

  const works = [
    {
      id: 'portfolio',
      title: 'Sushant Gautam',
      subtitle: 'Developer Portfolio & Projects',
      icon: FOUNDER_IMAGE,
      isPortrait: true,
      websiteUrl: 'https://sushant.online',
      websiteLabel: 'Visit Portfolio',
      githubUrl: null,
    },
    {
      id: 'shopify-scraper',
      title: 'WitScraper',
      subtitle: 'Shopify Product Scraper',
      svgIcon: <ShopifyBagIcon />,
      isPortrait: false,
      websiteUrl: witscraper.url,
      websiteLabel: 'Website',
      githubUrl: witscraper.githubUrl,
    },
    {
      id: 'witpin',
      title: 'WitPin',
      subtitle: 'Tab & Website Organizer',
      icon: witpinLogo,
      isPortrait: false,
      to: '/witpin',
      websiteLabel: 'Website',
      githubUrl: witpin.githubUrl,
    },
    {
      id: 'witcet',
      title: 'WITCET',
      subtitle: 'B.Tech Notes, PYQs & Internships',
      icon: 'https://witcet.vercel.app/favicon.svg',
      fallbackIcon: 'https://www.google.com/s2/favicons?domain=witcet.vercel.app&sz=128',
      isPortrait: false,
      websiteUrl: 'https://witcet.vercel.app/',
      websiteLabel: 'Visit WITCET',
      githubUrl: null,
    },
    {
      id: 'wit-text-copier',
      title: 'Witcopy',
      subtitle: 'Extract Any Text (OCR)',
      icon: 'https://witcopy.vercel.app/assets/favicon-B6vmADqx.png',
      fallbackIcon: 'https://www.google.com/s2/favicons?domain=witcopy.vercel.app&sz=128',
      isPortrait: false,
      websiteUrl: witcopy.url,
      websiteLabel: 'Website',
      githubUrl: witcopy.githubUrl,
    },
    {
      id: 'wit-media-downloader',
      title: 'Wit Media',
      subtitle: 'Downloader & BG Remover',
      icon: witmedia.iconUrl,
      isPortrait: false,
      websiteUrl: witmedia.url,
      websiteLabel: 'Website',
      githubUrl: witmedia.githubUrl,
    },
  ];

  const socials = [
    {
      id: 'linkedin',
      name: 'LinkedIn',
      handle: '@iamushantgautam',
      description: 'Connect for MERN Stack & Shopify opportunities.',
      url: 'https://www.linkedin.com/in/iamushantgautam',
      icon: <LinkedInIcon size={20} />,
      iconVariant: 'linkedin',
      btnLabel: 'Connect',
    },
    {
      id: 'github',
      name: 'GitHub',
      handle: '@iamsushantgautam',
      description: 'Explore open-source tools and Chrome extensions.',
      url: 'https://github.com/iamsushantgautam',
      icon: <GitHubIcon size={20} />,
      iconVariant: 'github',
      btnLabel: 'Follow',
    },
    {
      id: 'instagram',
      name: 'Instagram',
      handle: '@sushant.webdev',
      description: 'Follow web dev tips, builds, and updates.',
      url: 'https://www.instagram.com/sushant.webdev',
      icon: <InstagramIcon size={20} />,
      iconVariant: 'instagram',
      btnLabel: 'Follow',
    },
  ];

  return (
    <div className="fnd-page">
      {/* Editorial Hero Canvas */}
      <div className="fnd-container fnd-hero-wrap">
        <div id="about" className="fnd-hero">
          {/* Left Vertical Editorial Rail (Desktop) */}
          <aside className="fnd-rail" aria-hidden="true">
            <span className="fnd-rail-text">Building for the next gen</span>
            <div className="fnd-rail-line" />
            <span className="fnd-rail-year">© 2024</span>
          </aside>

          {/* Main Hero Area */}
          <div className="fnd-hero-main">
            {/* Subtle Architectural Background Lines */}
            <div className="fnd-arch-lines" aria-hidden="true">
              <div className="fnd-arch-top" />
              <div className="fnd-arch-left" />
              <div className="fnd-arch-mid" />
            </div>

            {/* Center Split: Editorial Typography + Right Portrait */}
            <div className="fnd-hero-grid">
              <div className="fnd-hero-copy">
                <div className="fnd-headline-block">
                  <h1 className="fnd-hello">Hello,</h1>
                  <div className="fnd-intro-indent">
                    <h2 className="fnd-name">I&apos;m Sushant Gautam</h2>
                    <p className="fnd-bio-lead">
                      Creator of <strong>Wit Tools</strong> &amp; privacy-first Chrome extensions.
                      Building fast, browser-native utilities for developers, creators, and students.
                    </p>
                  </div>
                </div>

                {/* Editorial Stats Grid */}
                <div className="fnd-stats-grid">
                  <div className="fnd-stat-item">
                    <p className="fnd-stat-value">4+</p>
                    <div className="fnd-stat-bar fnd-bar-emerald" />
                    <p className="fnd-stat-label">Chrome Extensions</p>
                  </div>

                  <div className="fnd-stat-item">
                    <p className="fnd-stat-value">MERN</p>
                    <div className="fnd-stat-bar fnd-bar-primary" />
                    <p className="fnd-stat-label">&amp; Shopify Dev</p>
                  </div>

                  <div className="fnd-stat-item">
                    <p className="fnd-stat-value">100%</p>
                    <div className="fnd-stat-bar fnd-bar-indigo" />
                    <p className="fnd-stat-label">Local-First Tools</p>
                  </div>
                </div>

                {/* Quick Social & External Links */}
                <div className="fnd-hero-actions">
                  <Button
                    href="https://sushant.online"
                    variant="outline"
                    size="sm"
                    icon={<ExternalLinkIcon />}
                  >
                    Portfolio
                  </Button>
                  <Button
                    href="https://www.linkedin.com/in/iamushantgautam"
                    variant="outline"
                    size="sm"
                    icon={<LinkedInIcon />}
                  >
                    LinkedIn
                  </Button>
                  <Button
                    href="https://github.com/iamsushantgautam"
                    variant="outline"
                    size="sm"
                    icon={<GitHubIcon />}
                  >
                    GitHub
                  </Button>
                  <Button
                    href="https://www.instagram.com/sushant.webdev"
                    variant="outline"
                    size="sm"
                    icon={<InstagramIcon />}
                  >
                    Instagram
                  </Button>
                  <Button
                    href="https://witcet.vercel.app/"
                    variant="outline"
                    size="sm"
                    icon={<GlobeIcon />}
                  >
                    WITCET
                  </Button>
                </div>
              </div>

              {/* Right Portrait Column */}
              <div className="fnd-portrait-col">
                {!imgError ? (
                  <img
                    src={FOUNDER_IMAGE}
                    alt="Sushant Gautam — Creator of Wit Tools"
                    onError={() => setImgError(true)}
                    className="fnd-portrait-img"
                  />
                ) : (
                  <div className="fnd-portrait-fallback">
                    <span className="fnd-fallback-initials">SG</span>
                    <span className="fnd-fallback-name">Sushant Gautam</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Scroll Strip */}
            <footer className="fnd-scroll-strip">
              <span>Scroll down</span>
              <a href="#background" className="fnd-discover-link">
                <span>Discover More</span>
                <ArrowDownIcon />
              </a>
            </footer>
          </div>
        </div>
      </div>

      {/* Background — Story & Direction */}
      <section id="background" className="fnd-container fnd-section">
        <div className="fnd-section-head">
          <p className="fnd-eyebrow fnd-eyebrow-red">Background</p>
          <h2 className="fnd-section-title">About &amp; Direction</h2>
        </div>

        <div className="fnd-story-grid">
          <article className="fnd-story-main">
            <h3 className="fnd-sub-heading">About</h3>
            <p className="fnd-paragraph">
              Passionate MERN Stack &amp; Shopify Developer focused on building scalable,
              responsive, and user-focused web applications. Skilled in React.js, Node.js,
              Express.js, MongoDB, Shopify Liquid, JWT Authentication, and AI integrations using
              Google Gemini API. Dedicated to creating efficient digital experiences while
              continuously exploring advanced React, performance optimization, and scalable system
              design. Currently pursuing M.Tech in Computer Science &amp; Engineering. Open to
              opportunities in MERN Stack and Shopify Development.
            </p>
            <p className="fnd-paragraph">
              Alongside client and product work, I created <strong>Wit Tools</strong> to bring
              essential PDF, AI image, and developer utilities into one fast, privacy-first
              workspace that runs directly in the browser — alongside a growing suite of Chrome
              extensions and <strong>WITCET</strong>, a clean study platform for engineering
              students.
            </p>
          </article>

          <article className="fnd-story-side">
            <h3 className="fnd-sub-heading">Direction</h3>
            <ul className="fnd-direction-list">
              <li>
                <span className="fnd-dot fnd-dot-emerald" />
                <span>
                  Keep <strong>Wit Tools</strong> fast, browser-native, and free from signups,
                  paywalls, or unnecessary tracking.
                </span>
              </li>
              <li>
                <span className="fnd-dot fnd-dot-primary" />
                <span>
                  Expand open, local-first Chrome extensions like <strong>WitScraper</strong>,{' '}
                  <strong>WitPin</strong>, <strong>Witcopy</strong>, and{' '}
                  <strong>Wit Media</strong> for everyday workflows.
                </span>
              </li>
              <li>
                <span className="fnd-dot fnd-dot-indigo" />
                <span>
                  Focus on shipping practical, high-performance software that solves real problems
                  cleanly.
                </span>
              </li>
            </ul>
          </article>
        </div>
      </section>

      {/* Focus Areas Section */}
      <section id="focus" className="fnd-container fnd-section">
        <div className="fnd-section-head">
          <p className="fnd-eyebrow fnd-eyebrow-emerald">Focus Areas</p>
          <h2 className="fnd-section-title">What I Build</h2>
        </div>

        <div className="fnd-grid-3">
          <article className="fnd-card">
            <div className="fnd-icon-box fnd-icon-red">
              <GlobeIcon size={20} />
            </div>
            <h3 className="fnd-card-title">Wit Tools Suite</h3>
            <p className="fnd-card-desc">
              A zero-latency web workspace offering PDF converters, AI background removal, image
              upscaling, QR generation, and daily developer utilities.
            </p>
          </article>

          <article className="fnd-card">
            <div className="fnd-icon-box fnd-icon-emerald">
              <PuzzleIcon />
            </div>
            <h3 className="fnd-card-title">Chrome Extensions</h3>
            <p className="fnd-card-desc">
              A growing collection of local-first Chrome extensions built for Shopify product
              scraping, media conversion, OCR text extraction, and tab organization.
            </p>
          </article>

          <article className="fnd-card">
            <div className="fnd-icon-box fnd-icon-indigo">
              <ShieldCheckIcon />
            </div>
            <h3 className="fnd-card-title">Privacy-First Software</h3>
            <p className="fnd-card-desc">
              Open-source and browser-native tools designed to run directly on your device without
              unnecessary tracking or cloud dependencies.
            </p>
          </article>
        </div>
      </section>

      {/* Selected Works — 3x2 Grid */}
      <section id="extensions" className="fnd-container fnd-section">
        <div className="fnd-section-row">
          <div className="fnd-section-head">
            <p className="fnd-eyebrow fnd-eyebrow-red">Projects &amp; Extensions</p>
            <h2 className="fnd-section-title">Tools &amp; Extensions</h2>
          </div>

          <Link to="/" className="fnd-explore-link">
            <span>Explore All Tools</span>
            <ArrowUpRightIcon />
          </Link>
        </div>

        <div className="fnd-grid-3">
          {works.map((item) => (
            <article key={item.id} className="fnd-card fnd-work-card">
              <div className="fnd-work-top">
                <div className="fnd-work-meta">
                  <h3 className="fnd-card-title">{item.title}</h3>
                  <p className="fnd-work-subtitle">{item.subtitle}</p>
                </div>

                <div
                  className={`fnd-work-thumb ${
                    item.isPortrait ? 'fnd-work-thumb-portrait' : 'fnd-work-thumb-icon'
                  }`}
                >
                  {item.svgIcon ? (
                    item.svgIcon
                  ) : (
                    <img
                      src={item.icon}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        if (item.fallbackIcon && !e.currentTarget.dataset.fallbackApplied) {
                          e.currentTarget.dataset.fallbackApplied = '1';
                          e.currentTarget.src = item.fallbackIcon;
                        }
                      }}
                      className={item.isPortrait ? 'fnd-img-portrait' : 'fnd-img-contain'}
                    />
                  )}
                </div>
              </div>

              <div className="fnd-card-footer">
                <Button
                  to={item.to}
                  href={item.websiteUrl}
                  variant="outline"
                  size="sm"
                  icon={<GlobeIcon />}
                >
                  {item.websiteLabel}
                </Button>
                {item.githubUrl && (
                  <Button
                    href={item.githubUrl}
                    variant="outline"
                    size="sm"
                    icon={<GitHubIcon />}
                  >
                    GitHub
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Social Media Cards */}
      <section id="social" className="fnd-container fnd-section">
        <div className="fnd-section-head">
          <p className="fnd-eyebrow fnd-eyebrow-red">Social Media</p>
          <h2 className="fnd-section-title">Connect Online</h2>
        </div>

        <div className="fnd-grid-3">
          {socials.map((social) => (
            <article key={social.id} className="fnd-card fnd-social-card">
              <div className="fnd-social-body">
                <div className="fnd-work-top">
                  <div className="fnd-work-meta">
                    <h3 className="fnd-card-title">{social.name}</h3>
                    <p className="fnd-work-subtitle">{social.handle}</p>
                  </div>
                  <div className={`fnd-social-badge fnd-social-${social.iconVariant}`}>
                    {social.icon}
                  </div>
                </div>
                <p className="fnd-card-desc">{social.description}</p>
              </div>

              <div className="fnd-card-footer">
                <Button
                  href={social.url}
                  variant="outline"
                  size="sm"
                  iconRight={<ArrowUpRightIcon />}
                >
                  {social.btnLabel}
                </Button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Connect Strip */}
      <section id="connect" className="fnd-container fnd-connect-section">
        <div className="fnd-connect-strip">
          <div className="fnd-connect-info">
            <div className="fnd-connect-icon">
              <CodeIcon />
            </div>
            <div>
              <h3 className="fnd-connect-title">
                Want to collaborate or learn more about Wit Tools?
              </h3>
              <p className="fnd-connect-sub">
                Reach out directly or explore our mission.
              </p>
            </div>
          </div>

          <div className="fnd-connect-actions">
            <Button to="/about" variant="outline" size="sm">
              About Wit Tools
            </Button>
            <Button
              to="/contact"
              variant="primary"
              size="sm"
              icon={<MailIcon />}
            >
              Contact
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Founder;
