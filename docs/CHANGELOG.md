# Changelog

Track all meaningful changes to the project.

---

## [2026-12-23] — Shopify Tools, Markdown Studio & Scalability Upgrades

| File Changed | What Changed | Why |
|-------------|-------------|-----|
| `src/utils/faviconCache.js`, `src/components/Common/Favicon/*` | Added persistent `localStorage` favicon cache, concurrency queue (max 4), `IntersectionObserver` viewport lazy-loading, and direct `t2.gstatic.com/faviconV2` lookup | Prevent 1,000+ simultaneous favicon HTTP requests & `301` redirects at scale |
| `src/components/Common/ToolCard/ToolCard.jsx`, `src/pages/Shopify/ShopifyApps.jsx` | Replaced raw `google.com/s2/favicons` fallback cascade with `<Favicon />` | Unify lazy/cached favicon loading with clean monogram fallback |
| `src/Home/Home.jsx`, `src/Home/Home.css` | Fixed skeleton cards to match per-section tool count & card anatomy; added `24`-item progressive batch rendering via `IntersectionObserver` | Eliminate 3-card gap in 4-col skeleton grid and scale DOM rendering to 1,000+ tools |
| `src/pages/Shopify/ShopifyApps.jsx`, `src/pages/Shopify/ShopifyApps.css` | Redesigned header UI, removed external-link icon from `Visit App Store`, switched buttons to `<Button>`, removed app count text, added `?page=` URL-synced pagination | Cleaner responsive UX and on-demand per-page rendering |
| `src/pages/Shopify/ShopifyDev.jsx`, `src/pages/Shopify/ShopifyDev.css`, `src/components/Common/Button/Button.css` | Redesigned header UI, simplified flat cards (`--radius-sm`), moved plain-text category under title, removed toast/overlays, added `<Button>` `:active` and `Copied!` state | Align with Wit Tools flat design system |
| `src/pages/ShopifySections.jsx`, `src/pages/ShopifySectionDetails.jsx`, `src/components/shopify-sections/*`, `public/shopify-sections/*` | Built Free Shopify Sections library (17 `.liquid` files & WebP previews), 5-band details UI, light-mode `CodeViewer`, removed filter/sort bar & green preview backdrop | Provide ready-to-copy/download OS 2.0 Shopify sections |
| `src/Tools/ShopifyLiquidPlayground/*`, `src/Tools/MarkdownStudio/*`, `api/*.js` | Built Shopify Liquid Playground (Monaco + LiquidJS + Gemini AI) and block-based Markdown Studio (editor, fullscreen viewer, templates, Gemini AI) | Client-side Shopify section & Markdown authoring workflows |
| `README.md`, `docs/*.md` | Updated README and all `docs/` references | Keep documentation in sync with codebase |

---

## [2026-10-15] — Documentation System Created

| File Changed | What Changed | Why |
|-------------|-------------|-----|
| `docs/*.md`, `.cursorrules`, `.claude-rules`, `AGENT_RULES.md` | Initialized repository documentation system | Project documentation baseline |
