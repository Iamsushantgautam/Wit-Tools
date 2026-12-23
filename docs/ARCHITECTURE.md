# Architecture

## System Architecture Diagram

```mermaid
graph TB
    subgraph Client["Browser (Client-Side SPA)"]
        UI["React 19 UI Layer"]
        Router["React Router v7"]
        Tools["Tool Components (33 folders)<br/>PDF, Image, Metadata, Markdown, Shopify"]
        ShopifyLib["Free Shopify Sections<br/>Static Previews + Code Viewer"]
        Components["Shared Primitives<br/>Button, Upload, ToolCard, Favicon"]
        Cache["Favicon Cache & Queue<br/>localStorage + IntersectionObserver"]
        Data["Data Layer<br/>JSON configs + toolsData.jsx + shopifySections.js"]
        PWA["PWA Service Worker<br/>Workbox (NetworkOnly for /api/*)"]
    end

    subgraph Serverless["Vercel Serverless / Vite Dev Middleware"]
        ApiHandlers["/api/* Handlers<br/>ai-bg, cloudinary-bg-remove, img-generate,<br/>img-upscale, md-ai, shopify-liquid-ai, bg-remove"]
    end

    subgraph External["External Services"]
        Gemini["Google Gemini API"]
        Cloudinary["Cloudinary API"]
        RemoveBG["remove.bg / ClearBackdrop"]
        FormSubmit["FormSubmit.co (Forms)"]
        Gstatic["t2.gstatic.com/faviconV2 CDN"]
    end

    UI --> Router
    Router --> Tools
    Router --> ShopifyLib
    Tools --> Components
    Components --> Cache
    Cache -->|"Lazy, queued (max 4)"| Gstatic
    Tools --> Data
    Tools -->|"POST /api/*"| ApiHandlers
    ApiHandlers --> Gemini
    ApiHandlers --> Cloudinary
    ApiHandlers --> RemoveBG
    UI -->|"Form POST"| FormSubmit
    PWA -->|"Offline caching"| Client
```

## Data Flow & Scalability

1. **Client-Side File Processing:** Tools such as PDF Merge/Split/Compress, Image Compressor/Resizer/Converter, Metadata Editor/Remover, Markdown Studio, and Shopify Liquid Playground execute transformations directly in browser memory via `pdf-lib`, `jspdf`, `pdfjs-dist`, `browser-image-compression`, and `liquidjs`.
2. **Serverless AI / Cloud Endpoints (`/api/*`):** In development, `vite.config.js` attaches middleware under `/api/*` using handlers from `api/*.js` (keeping `GEMINI_API_KEY`, `CLOUDINARY_*`, and `CLEARBACKDROP_API_KEY` server-side). In production on Vercel, those files serve as serverless functions.
3. **Scalable Catalog & Favicon Loading:**
   - `Home.jsx` progressively renders tool cards in `24`-card batches via `IntersectionObserver` (`INITIAL_VISIBLE_TOOLS = 24`, `VISIBLE_BATCH_SIZE = 24`) so scaling to 1,000+ tools keeps initial DOM size bounded.
   - `Favicon.jsx` + `src/utils/faviconCache.js` lazily load external favicons only when within `200px` of the viewport, deduplicate in-flight requests, cap concurrent loads at `4`, cache resolved/failed domains in `localStorage` (`wt_favicon_cache_v1`, 7-day TTL, max 1,000 entries), and use direct `t2.gstatic.com/faviconV2` URLs without `301` redirects.
   - `ShopifyApps.jsx` uses URL-synced pagination (`?page=`, 9 apps per page) via `useSearchParams`.

## Folder Responsibility Map

| Folder | Responsibility |
|--------|---------------|
| `/api/` | Serverless Node HTTP handlers & Vite dev middleware for AI, Cloudinary, and BG removal |
| `/src/App.jsx` | Root component, lazy route definitions, Suspense fallback |
| `/src/Home/` | Landing page with search, windowed category sections, and card skeletons |
| `/src/Tools/` | 33 tool implementations (including Markdown Studio & Shopify Liquid Playground) |
| `/src/components/` | Navbar, Footer, ToolHeader, CompareModal, Common primitives (`Button`, `Favicon`, `ToolCard`, `Upload`, `CustomSelect`), and `shopify-sections/` |
| `/src/data/` | JSON catalogs, `toolsData.jsx`, and `shopifySections.js` registry |
| `/src/pages/` | Static info pages, `ShopifyDev`, `ShopifyApps`, `ShopifySections`, `ShopifySectionDetails` |
| `/src/utils/` | `faviconCache.js`, `copyCode.js`, `downloadLiquid.js`, `loadLiquidCode.js`, `usePageMeta.js` |
| `/public/` | Static assets, workers, `shopify-sections/liquid/*.liquid`, and `shopify-sections/previews/*.webp` |

## Build & Chunk Strategy

`vite.config.js` splits vendor dependencies via `manualChunks`:

| Chunk Name | Contents |
|-----------|----------|
| `vendor-core` | `react`, `react-dom`, `react-router`, `react-router-dom`, `scheduler`, `@remix-run` |
| `vendor-pdfjs` | `pdfjs-dist` |
| `vendor-jspdf` | `jspdf` |
| `vendor-pdflib` | `pdf-lib` |
| `vendor-media` | `browser-image-compression`, `react-image-crop`, `jszip`, `gif.js`, `gifenc` |
| `vendor-playground` | `liquidjs`, `@monaco-editor/*`, `lucide-react` |
| `vendor-utils` | Remaining `node_modules` |

All route pages and tools are lazy-loaded via `React.lazy()`.
