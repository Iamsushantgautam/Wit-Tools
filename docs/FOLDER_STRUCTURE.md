# Folder Structure

```
wit-tools/
├── .env                          # Local environment variables (gitignored)
├── .env.example                  # Environment variable template
├── .gitignore                    # Git ignore rules
├── eslint.config.js              # ESLint 9 flat config (React Hooks + Refresh)
├── index.html                    # SPA entry point with SEO meta tags & PWA config
├── package.json                  # Dependencies and npm scripts
├── vercel.json                   # Vercel SPA rewrites & serverless config
├── vite.config.js                # Vite config: React, Tailwind v4, PWA, local /api/* middleware, manualChunks
├── README.md                     # Project readme
│
├── api/                          # Vercel serverless / Vite dev API handlers
│   ├── ai-bg.js                  # Gemini AI background generation/editing helper
│   ├── bg-remove.js              # ClearBackdrop background removal handler
│   ├── cloudinary-bg-remove.js   # Cloudinary background removal handler
│   ├── img-generate.js           # AI image generation endpoint
│   ├── img-upscale.js            # Cloudinary upscaling endpoint
│   ├── md-ai.js                  # Gemini AI assistant for Markdown Studio
│   └── shopify-liquid-ai.js      # Gemini AI assistant for Shopify Liquid Playground
│
├── public/                       # Static assets served at root
│   ├── favicon.svg               # App icon
│   ├── gif.worker.js             # GIF encoding web worker
│   ├── pdf.worker.min.mjs        # PDF.js rendering web worker
│   ├── robots.txt                # Search engine crawl rules
│   ├── sitemap.xml               # XML sitemap
│   ├── previews/                 # OG/social & featured preview images
│   └── shopify-sections/         # Free Shopify Sections static assets
│       ├── liquid/               # 17 Online Store 2.0 .liquid section files
│       └── previews/             # 17 static 16:9 WebP preview images (1280x720)
│
├── docs/                         # Project documentation
│
└── src/                          # Application source code
    ├── main.jsx                  # React entry: StrictMode + BrowserRouter
    ├── App.jsx                   # Root component: routes, lazy loading, layout
    ├── App.css                   # App-level styles & fallback spinner
    ├── index.css                 # Global design tokens, utility classes
    │
    ├── Home/                     # Landing page
    │   ├── Home.jsx              # Hero, search, progressive batch sections & skeletons
    │   └── Home.css              # Home page + skeleton shimmer styles
    │
    ├── Tools/                    # 33 tool implementations
    │   ├── BgRemover/
    │   ├── GooglDriveLinkConvertTODownoaldable/
    │   ├── ImageColorExtractor/
    │   ├── ImgCompressor/
    │   ├── ImgConverter/
    │   ├── ImgGenerator/
    │   ├── ImgOptimizer/
    │   ├── ImgResizer/
    │   ├── ImgToPdf/
    │   ├── ImgUpscaler/
    │   ├── InvoiceGenerator/
    │   ├── MarkdownStudio/       # Block-based .md editor, viewer, templates & Gemini AI
    │   ├── MetadataEditor/
    │   ├── MetadataRemover/
    │   ├── MetadataViewer/
    │   ├── PassportPhotoMaker/
    │   ├── PdfCompressor/
    │   ├── PdfMerge/
    │   ├── PdfPageArranger/
    │   ├── PdfPageNumber/
    │   ├── PdfSecurity/
    │   ├── PdfSplit/
    │   ├── PdfToImg/
    │   ├── PdfToMarkdown/
    │   ├── PdfToWord/
    │   ├── PngToWebp/
    │   ├── PptToPdf/
    │   ├── QrGenerator/
    │   ├── ShopifyLiquidPlayground/ # Monaco + LiquidJS Shopify section live playground
    │   ├── SvgGenerator/
    │   ├── Watermark/
    │   ├── WordToPdf/
    │   └── YTVideoScreenshot/
    │
    ├── components/               # Shared & feature UI components
    │   ├── ScrollToTop.jsx       # Scrolls to top on route change
    │   ├── Navbar/               # Desktop mega-menu + mobile accordion nav
    │   ├── Footer/               # Site footer, social links, PWA install
    │   ├── ToolHeader/           # Tool page header
    │   ├── CompareModal/         # Before/after image comparison modal
    │   ├── ComingSoon/           # Placeholder route component
    │   ├── NotFound/             # 404 page
    │   ├── shopify-sections/     # Free Shopify Sections library UI
    │   │   ├── CodeViewer.jsx    # Light-mode Liquid syntax-highlighted code viewer + fullscreen
    │   │   ├── CopyCodeButton.jsx
    │   │   ├── DownloadButton.jsx
    │   │   ├── InstallationGuide.jsx
    │   │   ├── SectionCard.jsx
    │   │   ├── SectionFilters.jsx
    │   │   ├── SectionGrid.jsx
    │   │   ├── SectionSearch.jsx
    │   │   └── shopifySections.css
    │   └── Common/               # Primitive reusable UI components
    │       ├── Icons.jsx
    │       ├── Button/           # Universal button with :active press state
    │       ├── CustomSelect/
    │       ├── Favicon/          # Lazy, cached, concurrency-limited external favicon loader
    │       │   ├── Favicon.jsx
    │       │   └── Favicon.css
    │       ├── ToolCard/         # Homepage tool card using Favicon & Button
    │       └── Upload/           # Drag-and-drop file upload zone
    │
    ├── data/                     # Tool & section registries
    │   ├── toolsData.jsx         # Aggregates JSON catalogs + maps icon components
    │   ├── shopifySections.js    # Centralized registry for 17 Free Shopify Sections
    │   ├── internalTools.json
    │   ├── shopifyTools.json
    │   ├── myOwnWebsites.json
    │   ├── chromeExtensions.json
    │   ├── UsefullChromeExtensions.json
    │   └── usefulWebsites.json
    │
    ├── utils/                    # Shared helper utilities
    │   ├── copyCode.js           # Clipboard copy helper with fallback
    │   ├── downloadLiquid.js     # UTF-8 .liquid Blob download helper
    │   ├── faviconCache.js       # Persistent localStorage + queued favicon loader
    │   ├── loadLiquidCode.js     # Cached local fetch for .liquid source files
    │   └── usePageMeta.js        # Dynamic title, meta description & OG tags
    │
    ├── hooks/                    # Custom React hooks
    │   └── usePWAInstall.js
    │
    ├── pages/                    # Pages & Shopify directories
    │   ├── About/
    │   ├── Contact/
    │   ├── FAQ/
    │   ├── Feedback/
    │   ├── Founder/
    │   ├── Legal/
    │   ├── Shopify/              # ShopifyDev.jsx (AI prompts) & ShopifyApps.jsx (paginated directory)
    │   ├── ShopifySections.jsx   # /shopify-sections catalog page
    │   └── ShopifySectionDetails.jsx # /shopify-sections/:slug details page
    │
    ├── chatgpt-tools/            # ChatGPT Secret Codes prompt library
    └── WitPin/                   # WitPin browser extension landing page
```
