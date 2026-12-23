# Components Reference

## Shared / Reusable Components

### 1. `Button` — Universal Button
- **Path:** `src/components/Common/Button/Button.jsx` (+ `Button.css`)
- **Props:** `variant` (`'primary' | 'secondary' | 'outline' | 'danger' | 'ghost'`), `size` (`'sm' | 'md' | 'lg'`), `to`, `href`, `icon`, `iconRight`, `fullWidth`, `disabled`, `type`, `onClick`, `className`
- **Features:** Renders as `<button>`, React Router `<Link>`, or external `<a>`; includes `:active` press feedback (`scale(0.97)`).
- **Used In:** `Home`, `ToolCard`, `ShopifyDev`, `ShopifyApps`, `ComingSoon`, and tool pages.

---

### 2. `Favicon` — Scalable Lazy Favicon Loader
- **Path:** `src/components/Common/Favicon/Favicon.jsx` (+ `Favicon.css`)
- **Props:** `src`, `domain`, `alt`, `fallbackIcon`, `className`, `size` (default `64`)
- **Features:**
  - Uses `IntersectionObserver` (`rootMargin: '200px 0px'`) so off-screen cards make zero favicon network requests until near viewport.
  - Backed by `src/utils/faviconCache.js` (`localStorage` + in-memory cache `wt_favicon_cache_v1`, 7-day TTL, max 1,000 entries, `MAX_CONCURRENT_LOADS = 4`, in-flight deduplication).
  - Requests `https://t2.gstatic.com/faviconV2?...` directly (avoiding `301` redirects) and renders `fallbackIcon` or a clean letter monogram placeholder if cached as failed or not yet visible.
- **Used In:** `ToolCard`, `ShopifyApps`.

---

### 3. `ToolCard` — Homepage Tool Card
- **Path:** `src/components/Common/ToolCard/ToolCard.jsx` (+ `ToolCard.css`)
- **Props:** `tool` (from `toolsData.jsx`), `className`
- **Features:** Renders inline SVG icons cleanly for internal tools and delegates remote external favicons to `<Favicon />`. Supports single links or multi-button footers using `<Button>`.

---

### 4. `Upload` — Drag & Drop File Upload
- **Path:** `src/components/Common/Upload/Upload.jsx`
- **Props:** `id`, `accept`, `onUpload`, `title`, `subtitle`, `limitText`, `multiple`, `acceptFormat`
- **Used In:** File-based PDF and image tools.

---

### 5. `ToolHeader` — Tool Page Header
- **Path:** `src/components/ToolHeader/ToolHeader.jsx`
- **Props:** `title`, `subtitle`, `theme` (`'light' | string`)

---

### 6. `CustomSelect` — Styled Dropdown
- **Path:** `src/components/Common/CustomSelect/CustomSelect.jsx`
- **Props:** `options`, `value`, `onChange`, `name`, `placeholder`, `className`

---

### 7. `CompareModal` — Before/After Image Comparison
- **Path:** `src/components/CompareModal/CompareModal.jsx`
- **Props:** `isOpen`, `onClose`, `fileName`, `originalUrl`, `originalSizeText`, `convertedUrl`, `convertedSizeText`

---

### 8. `Navbar`, `Footer`, `ScrollToTop`, `ComingSoon`, `NotFound`, `Icons`
- Core navigation, site footer (with PWA install trigger via `usePWAInstall`), route scroll reset, fallback pages, and SVG icon library (`src/components/Common/Icons.jsx`).

---

## Shopify Sections Components (`src/components/shopify-sections/`)

| Component | Purpose |
|-----------|---------|
| `SectionSearch` | Search input (`"Search Shopify sections..."`) with clear button |
| `SectionGrid` | Responsive 3 / 2 / 1 column grid with empty-search state |
| `SectionCard` | Static 16:9 WebP preview card with View Code, Copy Code, and Download actions |
| `CodeViewer` | Light-mode Liquid/HTML/CSS/JS/JSON syntax-highlighted viewer with line numbers, Download, Copy Code, and Esc-closable fullscreen mode |
| `CopyCodeButton` | Clipboard copy button with lazy `.liquid` fetch and 2s `"Copied!"` confirmation |
| `DownloadButton` | UTF-8 `.liquid` file download via `Blob` + `URL.createObjectURL()` |
| `InstallationGuide` | 4-step borderless Shopify setup instructions with duplicate-theme notice |
| `SectionFilters` | Reusable category pills filter component |

---

## Custom Hooks & Utilities

| Module | Purpose |
|--------|---------|
| `src/hooks/usePWAInstall.js` | Captures `beforeinstallprompt` for PWA installation |
| `src/utils/faviconCache.js` | Persistent bounded favicon cache and concurrency-limited image loader |
| `src/utils/copyCode.js` | Clipboard copy helper |
| `src/utils/downloadLiquid.js` | Downloads raw `.liquid` text as UTF-8 file |
| `src/utils/loadLiquidCode.js` | Cached `fetch` loader with `AbortSignal` for `/public/shopify-sections/liquid/*.liquid` |
| `src/utils/usePageMeta.js` | Updates `document.title`, meta description, canonical/OG tags per route |
