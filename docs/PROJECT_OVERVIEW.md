# Project Overview

## What is Wit Tools?

Wit Tools is a free, fast, and privacy-first web utility suite providing browser-based tools for PDF manipulation, image processing, metadata inspection, QR codes, Markdown authoring, and Shopify theme/section development. Most processing happens **locally in the browser**, complemented by optional `/api/*` serverless endpoints and client APIs for AI-powered features. Deployed as a PWA on Vercel.

**Live URL:** `https://wittools.vercel.app/`  
**Author:** Sushant Gautam ([sushant.online](https://sushant.online))

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | React 19 + Vite 7 |
| **Language** | JavaScript (JSX) |
| **Routing** | React Router DOM v7 |
| **Styling** | CSS custom property tokens (`src/index.css`), per-component CSS, Tailwind CSS v4 (`@tailwindcss/vite`) |
| **Code & Liquid Engine** | `@monaco-editor/react`, `liquidjs`, `lucide-react` |
| **PDF Processing** | `jspdf`, `pdf-lib`, `pdfjs-dist` |
| **Image Processing** | `browser-image-compression`, `react-image-crop` |
| **Utilities** | `axios`, `file-saver`, `jszip`, `qrcode.react` |
| **PWA** | `vite-plugin-pwa` (Workbox-based) |
| **Analytics** | `@vercel/analytics` |
| **Serverless / APIs** | `/api/*` handlers (`api/*.js`), [remove.bg](https://www.remove.bg/api), Google Gemini, Cloudinary, ClearBackdrop |
| **Hosting** | Vercel (SPA rewrite + serverless `/api/*` via `vercel.json`) |
| **Linting** | ESLint 9 with React Hooks + React Refresh plugins |
| **Build Target** | ES2022 |

---

## How to Run Locally

```bash
# 1. Clone the repository
git clone <repo-url>
cd wit-tools

# 2. Install dependencies
npm install

# 3. Create .env file from template
cp .env.example .env
# Edit .env with optional API keys

# 4. Start development server (includes local /api/* middleware)
npm run dev
# App runs at http://localhost:5173

# 5. Run ESLint
npm run lint

# 6. Build for production
npm run build

# 7. Preview production build
npm run preview
```

---

## Environment Variables

| Variable | Scope | Description |
|----------|-------|-------------|
| `VITE_REMOVE_BG_API_KEY` | Client (`PassportPhotoMaker`) | API key from [remove.bg](https://www.remove.bg/api) |
| `CLEARBACKDROP_API_KEY` | Server proxy (`/api/bg-remove`) | API key for ClearBackdrop background removal |
| `GEMINI_API_KEY` | Server (`/api/ai-bg`, `/api/img-generate`, `/api/md-ai`, `/api/shopify-liquid-ai`) | Google Gemini API key |
| `CLOUDINARY_CLOUD_NAME` | Server (`/api/img-upscale`, `/api/cloudinary-bg-remove`) | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Server (`/api/img-upscale`, `/api/cloudinary-bg-remove`) | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Server (`/api/img-upscale`, `/api/cloudinary-bg-remove`) | Cloudinary API secret |

---

## NPM Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `dev` | `vite` | Start dev server with HMR and local `/api/*` middleware |
| `build` | `vite build` | Production build |
| `lint` | `eslint .` | Run ESLint across the repository |
| `preview` | `vite preview` | Preview production build |
