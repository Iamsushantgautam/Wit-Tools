# API & Routes Documentation

## Overview

Wit Tools executes most file processing directly in the browser. For AI generation, cloud upscaling, and background removal, it includes serverless HTTP handlers under `api/` (also wired into Vite dev middleware in `vite.config.js`) alongside external integrations.

---

## Internal API Endpoints (`/api/*`)

| Endpoint | Handler | Env Vars Required | Purpose |
|----------|---------|-------------------|---------|
| `POST /api/md-ai` | `api/md-ai.js` | `GEMINI_API_KEY` | Gemini AI writing/formatting assistant for Markdown Studio |
| `POST /api/shopify-liquid-ai` | `api/shopify-liquid-ai.js` | `GEMINI_API_KEY` | Gemini AI section code assistant for Shopify Liquid Playground |
| `POST /api/img-generate` | `api/img-generate.js` | `GEMINI_API_KEY` | AI image generation for ImgGenerator |
| `POST /api/ai-bg` | `api/ai-bg.js` | `GEMINI_API_KEY` | AI background generation helper |
| `POST /api/img-upscale` | `api/img-upscale.js` | `CLOUDINARY_*` | Image upscaling via Cloudinary |
| `POST /api/cloudinary-bg-remove` | `api/cloudinary-bg-remove.js` | `CLOUDINARY_*` | Cloudinary background removal |
| `POST /api/bg-remove` | `api/bg-remove.js` (Vite proxy -> ClearBackdrop) | `CLEARBACKDROP_API_KEY` | Background removal via ClearBackdrop |

---

## External API Integrations

| Service | Purpose | Used By |
|---------|---------|---------|
| `https://api.remove.bg/v1.0/removebg` | Passport photo background removal (`VITE_REMOVE_BG_API_KEY`) | `PassportPhotoMaker.jsx` |
| `https://formsubmit.co/*` | Contact & feedback email form submissions | `Contact.jsx`, `Feedback.jsx` |
| `https://t2.gstatic.com/faviconV2` | Direct cached external tool/app favicons (no `301` redirect) | `src/utils/faviconCache.js` via `Favicon.jsx` |

---

## Client-Side Routes (`src/App.jsx`)

### Utility & Tool Routes
| Route | Component | Description |
|-------|-----------|-------------|
| `/` | `Home` | Tool hub with search & progressive batch rendering |
| `/img-to-pdf` | `ImgToPdf` | Convert images to PDF |
| `/img-resizer` | `ImgResizer` | Resize images to custom dimensions |
| `/img-optimizer` | `ImgOptimizer` | Combined resize + compression |
| `/img-compressor` | `ImgCompressor` | Compress image file size |
| `/img-converter` | `ImgConverter` | Convert image formats |
| `/img-upscaler` | `ImgUpscaler` | AI/cloud image upscaling |
| `/img-generator` | `ImgGenerator` | AI image generator |
| `/img-color-extractor`, `/image-color-extractor` | `ImageColorExtractor` | Extract color palettes from images |
| `/png-to-webp` | `PngToWebp` | Bulk PNG to WebP converter |
| `/bg-remover` | `BgRemover` | Background remover |
| `/passport-photo-maker` | `PassportPhotoMaker` | Passport/profile photo maker |
| `/pdf-compressor` | `PdfCompressor` | Compress PDF size |
| `/pdf-merge` | `PdfMerge` | Merge PDFs |
| `/pdf-split` | `PdfSplit` | Split PDFs |
| `/pdf-page-number` | `PdfPageNumber` | Add page numbers to PDFs |
| `/pdf-page-arranger`, `/pdf-organizer` | `PdfPageArranger` | Reorder/delete PDF pages |
| `/pdf-security` | `PdfSecurity` | Lock/unlock PDFs |
| `/pdf-to-img` | `PdfToImg` | Convert PDF pages to images |
| `/pdf-to-word` | `PdfToWord` | Convert PDF to Word |
| `/pdf-to-markdown` | `PdfToMarkdown` | Convert PDF to Markdown |
| `/word-to-pdf` | `WordToPdf` | Convert Word documents to PDF |
| `/ppt-to-pdf` | `PptToPdf` | Convert PowerPoint decks to PDF |
| `/watermark` | `Watermark` | Add watermarks to images/PDFs |
| `/qr-generator` | `QrGenerator` | Generate QR codes |
| `/yt-screenshot` | `YTVideoScreenshot` | Capture video frame screenshots |
| `/svg-generator` | `SvgGenerator` | SVG pattern/wave generator |
| `/invoice-generator` | `InvoiceGenerator` | Generate downloadable PDF invoices |
| `/metadata-viewer` | `MetadataViewer` | Inspect file/image EXIF metadata |
| `/metadata-editor` | `MetadataEditor` | Edit file/image metadata |
| `/metadata-remover` | `MetadataRemover` | Strip file/image EXIF metadata |
| `/google-drive-downloader` | `GooglDriveLinkConvertTODownoaldable` | Direct Google Drive download link generator |
| `/markdown-studio`, `/readme-viewer`, `/markdown-viewer` | `MarkdownStudio` | Fullscreen Markdown viewer & studio |
| `/md-generator`, `/readme-generator` | `MarkdownStudio` | 3-column Markdown generator + Gemini AI |
| `/md-templates` | `MarkdownStudio` | Prebuilt Markdown templates |

### Shopify & Resource Routes
| Route | Component | Description |
|-------|-----------|-------------|
| `/shopify-liquid-playground`, `/liquid-playground` | `ShopifyLiquidPlayground` | Client-side Liquid section editor, schema customizer & live preview |
| `/shopify-sections` | `ShopifySections` | Free Shopify Online Store 2.0 sections library |
| `/shopify-sections/:slug` | `ShopifySectionDetails` | Section details, 4-step install guide, tips, FAQ & `.liquid` viewer |
| `/shopify-dev` | `ShopifyDev` | Copyable Shopify AI prompts |
| `/shopify-apps` | `ShopifyApps` | Paginated (`?page=`) Shopify apps directory |
| `/chatgpt-tools`, `/chatgpt-secret-codes` | `ChatGPTTools` | ChatGPT slash commands & prompt library |
| `/witpin` | `WitPin` | WitPin browser extension landing page |

### Informational & Legal Routes
`/about`, `/founder`, `/faq`, `/contact`, `/feedback`, `/coming-soon`, `/privacy`, `/terms`, `*` (`NotFound`)
