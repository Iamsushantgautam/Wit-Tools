/* global process */
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { handleAiBgRequest } from './api/ai-bg.js'
import { handleImgUpscaleRequest } from './api/img-upscale.js'
import { handleImgGenerateRequest } from './api/img-generate.js'
import { handleCloudinaryBgRemoveRequest } from './api/cloudinary-bg-remove.js'
import { handleMdAiRequest } from './api/md-ai.js'
import { handleShopifyLiquidAiRequest } from './api/shopify-liquid-ai.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      {
        name: 'wit-local-api',
        configureServer(server) {
          server.middlewares.use('/api/ai-bg', (req, res) =>
            handleAiBgRequest(req, res, env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY)
          )
          server.middlewares.use('/api/img-upscale', (req, res) =>
            handleImgUpscaleRequest(req, res, {
              cloudName: env.CLOUDINARY_CLOUD_NAME,
              apiKey: env.CLOUDINARY_API_KEY,
              apiSecret: env.CLOUDINARY_API_SECRET,
            })
          )
          server.middlewares.use('/api/cloudinary-bg-remove', (req, res) =>
            handleCloudinaryBgRemoveRequest(req, res, {
              cloudName: env.CLOUDINARY_CLOUD_NAME,
              apiKey: env.CLOUDINARY_API_KEY,
              apiSecret: env.CLOUDINARY_API_SECRET,
            })
          )
          server.middlewares.use('/api/img-generate', (req, res) =>
            handleImgGenerateRequest(req, res, env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY)
          )
          server.middlewares.use('/api/md-ai', (req, res) =>
            handleMdAiRequest(req, res, env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY)
          )
          server.middlewares.use('/api/shopify-liquid-ai', (req, res) =>
            handleShopifyLiquidAiRequest(req, res, env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY)
          )
        },
      },
      react(),
      tailwindcss(),
      VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Wit Tools - Free Online Utilities',
        short_name: 'Wit Tools',
        description: 'Free, fast & secure all-in-one web utility suite. PDF tools, image tools, QR codes and more.',
        theme_color: '#e5322d',
        background_color: '#33333b',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        orientation: 'portrait-primary',
        icons: [
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
        shortcuts: [
          { name: 'PDF Compressor', url: '/pdf-compressor', description: 'Compress PDF files' },
          { name: 'Image to PDF', url: '/img-to-pdf', description: 'Convert images to PDF' },
          { name: 'BG Remover', url: '/bg-remover', description: 'Remove image background' },
          { name: 'QR Generator', url: '/qr-generator', description: 'Generate QR codes' },
        ],
        categories: ['productivity', 'utilities'],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, // 4 MiB
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: /^\/api\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/api\.remove\.bg\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /^https:\/\/formsubmit\.co\/.*/i,
            handler: 'NetworkOnly',
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  server: {
    proxy: {
      '/api/bg-remove': {
        target: 'https://clearbackdrop.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/bg-remove/, '/api/v1/remove-background'),
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            const apiKey = env.CLEARBACKDROP_API_KEY || env.VITE_CLEARBACKDROP_API_KEY
            if (apiKey) {
              proxyReq.setHeader('X-API-Key', apiKey)
            }
          })
        },
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, '/');
          if (normalizedId.includes('/node_modules/')) {
            if (
              normalizedId.includes('/node_modules/react/') ||
              normalizedId.includes('/node_modules/react-dom/') ||
              normalizedId.includes('/node_modules/react-router/') ||
              normalizedId.includes('/node_modules/react-router-dom/') ||
              normalizedId.includes('/node_modules/scheduler/') ||
              normalizedId.includes('/node_modules/@remix-run/')
            ) {
              return 'vendor-core';
            }
            if (normalizedId.includes('/node_modules/pdfjs-dist/')) {
              return 'vendor-pdfjs';
            }
            if (normalizedId.includes('/node_modules/jspdf/')) {
              return 'vendor-jspdf';
            }
            if (normalizedId.includes('/node_modules/pdf-lib/')) {
              return 'vendor-pdflib';
            }
            if (
              normalizedId.includes('/node_modules/browser-image-compression/') ||
              normalizedId.includes('/node_modules/react-image-crop/') ||
              normalizedId.includes('/node_modules/jszip/') ||
              normalizedId.includes('/node_modules/gif.js/') ||
              normalizedId.includes('/node_modules/gifenc/')
            ) {
              return 'vendor-media';
            }
            if (
              normalizedId.includes('/node_modules/liquidjs/') ||
              normalizedId.includes('/node_modules/@monaco-editor/') ||
              normalizedId.includes('/node_modules/lucide-react/')
            ) {
              return 'vendor-playground';
            }
            return 'vendor-utils';
          }
        },
      },
    },
  },
  esbuild: {
    target: "es2022"
  },
  optimizeDeps: {
    esbuildOptions: {
      target: "es2022",
    },
  },
  }
})
