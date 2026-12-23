# LLM Context — Wit Tools (Single Source of Truth)

> Read this file first before making changes.  
> Last updated: 2026-12-23

---

## 1. Project Purpose

Wit Tools is a **free, browser-first web utility suite** covering PDF tools, image processing, EXIF metadata tools, Markdown authoring (`MarkdownStudio`), and Shopify section development (`ShopifyLiquidPlayground`, `Free Shopify Sections`, `ShopifyDev`, `ShopifyApps`). Most processing runs locally in the browser; optional AI/cloud features route through `/api/*` serverless endpoints.

**Live:** `https://wittools.vercel.app/`  
**Author:** Sushant Gautam (`sushant.online`)

---

## 2. Tech Stack

- **Framework:** React 19 + Vite 7 (JavaScript/JSX — no TypeScript)
- **Routing:** React Router DOM v7
- **Styling:** `src/index.css` design tokens + co-located CSS + Tailwind CSS v4 (`@tailwindcss/vite`)
- **Editors & Engines:** `@monaco-editor/react`, `liquidjs`, `lucide-react`
- **PDF & Files:** `jspdf`, `pdf-lib`, `pdfjs-dist`, `jszip`, `file-saver`
- **Images:** `browser-image-compression`, `react-image-crop`, `qrcode.react`
- **PWA / Analytics:** `vite-plugin-pwa` (Workbox), `@vercel/analytics`
- **Serverless / APIs:** `api/*.js` (Gemini AI, Cloudinary, ClearBackdrop), `remove.bg`

---

## 3. Core Architecture & Key Directories

- `api/` — Serverless handlers + Vite dev middleware (`/api/md-ai`, `/api/shopify-liquid-ai`, `/api/img-generate`, `/api/ai-bg`, `/api/img-upscale`, `/api/cloudinary-bg-remove`, `/api/bg-remove`)
- `src/App.jsx` — Lazy-loaded routes (`React.lazy()` + `Suspense`)
- `src/Home/` — Landing page with search, `ToolCardSkeleton` grid matching per-category tool counts, and `IntersectionObserver` progressive batch rendering (`24` tools per batch)
- `src/Tools/` — 33 tool folders (PDF, Image, Metadata, `MarkdownStudio`, `ShopifyLiquidPlayground`, `SvgGenerator`, `InvoiceGenerator`, `QrGenerator`, `YTVideoScreenshot`, `GooglDriveLinkConvertTODownoaldable`)
- `src/components/Common/` — `Button` (with `:active` feedback), `Favicon` (lazy `IntersectionObserver` + `faviconCache.js` queue), `ToolCard`, `Upload`, `CustomSelect`, `Icons`
- `src/components/shopify-sections/` — `SectionSearch`, `SectionGrid`, `SectionCard`, `CodeViewer` (light mode + fullscreen), `CopyCodeButton`, `DownloadButton`, `InstallationGuide`
- `src/pages/Shopify/` — `ShopifyDev` (clean flat prompt cards with `Button` active copied state) & `ShopifyApps` (paginated `?page=` directory, 9 per page)
- `src/pages/ShopifySections.jsx` & `ShopifySectionDetails.jsx` — `/shopify-sections` and `/shopify-sections/:slug`
- `src/data/` — `toolsData.jsx`, `shopifySections.js`, and JSON tool catalogs
- `src/utils/` — `faviconCache.js`, `copyCode.js`, `downloadLiquid.js`, `loadLiquidCode.js`, `usePageMeta.js`
- `public/shopify-sections/` — 17 OS 2.0 `.liquid` files and 17 `1280x720` `.webp` previews

---

## 4. Scalability & Performance Conventions

1. **Favicons (`Favicon.jsx` + `faviconCache.js`):** External favicons only load when within `200px` of the viewport (`IntersectionObserver`), run through a concurrency queue (`MAX_CONCURRENT_LOADS = 4`) with URL deduplication, use direct `t2.gstatic.com/faviconV2` URLs (zero `301` redirect), and cache results in `localStorage` (`wt_favicon_cache_v1`, 7-day TTL, max 1,000 entries).
2. **Homepage Grid (`Home.jsx`):** Uses `useMemo` filtering and renders tools progressively in `24`-item batches across `HOME_CATEGORY_ORDER`.
3. **Shopify Apps Pagination (`ShopifyApps.jsx`):** Synced with `?page=` via `useSearchParams` (`9` cards per page); only the active page renders cards/favicons and filter resets only touch `?page=` if already present.

---

## 5. Design Tokens (`src/index.css`)

- Primary: `--primary: #e5322d`, Secondary: `--secondary: #33333b`
- Background: `--bg-main: #f5f5fa`, Card: `--card-bg: #ffffff`, Border: `--border-color: #e2e2e8`
- Radii: `--radius-xs: 8px`, `--radius-sm: 16px`
- Flat aesthetic: `box-shadow: none`, light mode, clean crisp borders.

---

## 6. Verification Commands

```bash
npm run lint     # ESLint 9 checks
npm run build    # Vite production build + PWA precache generation
```
