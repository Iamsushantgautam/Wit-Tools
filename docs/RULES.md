# Coding Rules & Conventions

## File Naming

| Type | Convention | Example |
|------|-----------|---------|
| **Tool folder** | PascalCase under `src/Tools/` | `ShopifyLiquidPlayground/`, `MarkdownStudio/` |
| **Component file** | PascalCase `.jsx` | `Favicon.jsx`, `CodeViewer.jsx`, `Button.jsx` |
| **CSS file** | Co-located `.css` | `Favicon.css`, `shopifySections.css` |
| **Utility / Data file** | camelCase `.js` / `.json` / `.jsx` | `faviconCache.js`, `shopifySections.js`, `toolsData.jsx` |
| **Serverless API** | kebab-case `.js` under `api/` | `shopify-liquid-ai.js`, `md-ai.js` |

## Architecture & UI Conventions

- **Design Tokens (`src/index.css`):** Use `--primary` (`#e5322d`), `--secondary` (`#33333b`), `--bg-main` (`#f5f5fa`), `--card-bg` (`#ffffff`), `--border-color` (`#e2e2e8`), `--radius-xs` (`8px`), `--radius-sm` (`16px`), and `box-shadow: none` for Wit Tools pages.
- **Flat, Light-Mode Consistency:** Keep tool UIs clean, border-driven, and light-mode consistent unless a component explicitly supports user themes.
- **Shared Primitives First:**
  - Use `<Button>` (`src/components/Common/Button/Button.jsx`) for buttons and CTA links.
  - Use `<Favicon>` (`src/components/Common/Favicon/Favicon.jsx`) + `src/utils/faviconCache.js` for any external website/app favicons (never write raw `google.com/s2/favicons` `<img src>` tags directly in cards).
  - Use `<Upload>` (`src/components/Common/Upload/Upload.jsx`) for file drop zones.
- **Scalability Patterns:**
  - Lazy-load every route page and tool via `React.lazy()` in `src/App.jsx`.
  - Keep large catalogs scalable via progressive batch rendering (`Home.jsx`) or URL-synced `?page=` pagination (`ShopifyApps.jsx` via `useSearchParams`), resetting to page 1 only when `searchParams.has('page')`.
  - Guard against React 19 `react-hooks/set-state-in-effect` warnings: derive clamped pagination/state during render or update inside event/async callbacks rather than calling synchronous `setState` inside `useEffect`.

## DOs

1. **DO** process files locally in the browser whenever possible.
2. **DO** put Gemini, Cloudinary, and ClearBackdrop secret keys strictly behind `/api/*.js` handlers (never `VITE_*` for secrets).
3. **DO** keep Shopify Liquid sections scoped by `#{{ section.id }}` or `#lt-{{ section.id }}` with valid OS 2.0 `{% schema %}` presets.
4. **DO** run `npx eslint` on edited files and `npm run build` before finalizing changes.
5. **DO** update `README.md` and `docs/*` when routes, APIs, components, or schemas change.

## DON'Ts

1. **DON'T** introduce TypeScript — this is a pure JavaScript/JSX project.
2. **DON'T** fire eager unthrottled remote favicon requests across large card lists.
3. **DON'T** run `eval()` or unsandboxed user Liquid JS scripts in the main app window (keep Liquid Playground previews sandboxed in an iframe).
4. **DON'T** store sensitive keys or user uploaded tool code persistently when in-memory state suffices.
