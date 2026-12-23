# Wit Tools

Wit Tools is a fast, free, and privacy-focused browser utility suite for PDF manipulation, image processing, metadata management, Markdown authoring, and Shopify theme/section development. Most processing runs **100% locally in the browser**, with optional serverless AI and cloud endpoints for background removal, upscaling, and code assistance.

---

## Features

### PDF & Document Tools
- **Merge PDF** (`/pdf-merge`), **Split PDF** (`/pdf-split`), **Compress PDF** (`/pdf-compressor`)
- **PDF Security** (`/pdf-security`) — lock/unlock password-protected PDFs
- **PDF Page Number** (`/pdf-page-number`) & **PDF Page Arranger** (`/pdf-page-arranger`, `/pdf-organizer`)
- **PDF to Image** (`/pdf-to-img`), **PDF to Word** (`/pdf-to-word`), **PDF to Markdown** (`/pdf-to-markdown`)
- **Word to PDF** (`/word-to-pdf`), **PPT to PDF** (`/ppt-to-pdf`)
- **Invoice Generator** (`/invoice-generator`)

### Image & Media Tools
- **Image to PDF** (`/img-to-pdf`), **Image Compressor** (`/img-compressor`), **Image Resizer** (`/img-resizer`)
- **Image Optimizer** (`/img-optimizer`), **Image Converter** (`/img-converter`), **Bulk PNG to WebP** (`/png-to-webp`)
- **Background Remover** (`/bg-remover`), **Image Upscaler** (`/img-upscaler`), **AI Image Generator** (`/img-generator`)
- **Passport Photo Maker** (`/passport-photo-maker`), **Image Color Extractor** (`/img-color-extractor`)
- **Watermark Tool** (`/watermark`), **SVG Generator** (`/svg-generator`), **YouTube Video Screenshot** (`/yt-screenshot`)
- **Metadata Viewer** (`/metadata-viewer`), **Metadata Editor** (`/metadata-editor`), **Metadata Remover** (`/metadata-remover`)

### Developer, Shopify & Productivity Tools
- **Markdown Studio** (`/markdown-studio`, `/md-generator`, `/readme-viewer`, `/md-templates`) — section-based Markdown builder, templates, live preview, and Gemini-assisted writing
- **Shopify Liquid Playground** (`/shopify-liquid-playground`, `/liquid-playground`) — client-side Shopify Liquid section editor (Monaco Editor + LiquidJS), schema customizer, block manager, sandboxed preview, and Gemini assistant
- **Free Shopify Sections** (`/shopify-sections`, `/shopify-sections/:slug`) — copy- and download-ready Online Store 2.0 `.liquid` sections with static previews and 4-step setup guides
- **Shopify AI Prompts** (`/shopify-dev`) & **Shopify Apps Directory** (`/shopify-apps`) — curated prompts and paginated app directory (`?page=`)
- **QR Code Generator** (`/qr-generator`), **Google Drive Direct Link Converter** (`/google-drive-downloader`), **ChatGPT Secret Codes** (`/chatgpt-tools`)

---

## Tech Stack

- **Frontend:** [React 19](https://react.dev/) + [Vite 7](https://vitejs.dev/)
- **Routing:** [React Router DOM v7](https://reactrouter.com/)
- **Styling:** CSS design tokens (`src/index.css`) + [Tailwind CSS v4](https://tailwindcss.com/)
- **Code & Templating:** `@monaco-editor/react`, `liquidjs`, `lucide-react`
- **PDF & File Processing:** `jspdf`, `pdf-lib`, `pdfjs-dist`, `jszip`, `file-saver`
- **Image Processing:** `browser-image-compression`, `react-image-crop`, `qrcode.react`
- **PWA & Analytics:** `vite-plugin-pwa` (Workbox), `@vercel/analytics`

---

## Setup and Installation

1. **Clone the repository:**
   ```bash
   git clone <your-repository-url>
   cd wit-tools
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in only the keys needed for optional API-backed tools:
   ```env
   # Client-side remove.bg key (PassportPhotoMaker)
   VITE_REMOVE_BG_API_KEY=your_remove_bg_api_key_here

   # Server-side keys (handled via Vite dev middleware & Vercel /api/* functions)
   CLEARBACKDROP_API_KEY=your_clearbackdrop_api_key_here
   GEMINI_API_KEY=your_google_gemini_api_key_here
   CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
   CLOUDINARY_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Lint and build for production:**
   ```bash
   npm run lint
   npm run build
   ```

---

## Documentation

Project architecture, API routes, component references, schemas, and coding rules live in [docs/](docs/):

- [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/FOLDER_STRUCTURE.md](docs/FOLDER_STRUCTURE.md)
- [docs/API_DOCS.md](docs/API_DOCS.md)
- [docs/COMPONENTS.md](docs/COMPONENTS.md)
- [docs/SCHEMA.md](docs/SCHEMA.md)
- [docs/RULES.md](docs/RULES.md)
- [docs/CHANGELOG.md](docs/CHANGELOG.md)
- [docs/LLM_CONTEXT.md](docs/LLM_CONTEXT.md)

---

## License

Created for personal and educational use. Please respect licenses of all third-party dependencies.
