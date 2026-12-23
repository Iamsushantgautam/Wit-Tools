# Data & Schemas

## Overview

Wit Tools uses static configuration registries (`src/data/`) and browser-local storage caches (`localStorage`) rather than a server database.

---

## Tool Catalog Schema (`src/data/*.json` & `toolsData.jsx`)

### Internal Tool (`internalTools.json`)
```json
{
  "id": "img-to-pdf",
  "title": "Image to PDF",
  "desc": "Convert images into a single PDF document.",
  "icon": "IconImage",
  "category": "Image Tools",
  "color": "icon-yellow",
  "tags": ["PDF", "Convert"],
  "isVisible": true
}
```

### External Tool (`shopifyTools.json`, `chromeExtensions.json`, `UsefullChromeExtensions.json`, `usefulWebsites.json`, `myOwnWebsites.json`)
```json
{
  "id": "witcet",
  "title": "Witcet.online",
  "desc": "Partner resource hub.",
  "category": "My Websites",
  "color": "icon-purple",
  "isExternal": true,
  "url": "https://witcet.online",
  "useFavicon": true,
  "faviconDomain": "witcet.online",
  "buttons": [
    { "label": "Visit", "url": "https://witcet.online", "primary": true, "showArrow": true }
  ],
  "tags": ["AI", "Resources"],
  "isVisible": true
}
```

---

## Free Shopify Sections Registry (`src/data/shopifySections.js`)

Each of the 17 free sections follows:

```js
{
  id: 'custom-hero-banner',
  slug: 'custom-hero-banner',
  title: 'Custom Hero Banner',
  description: 'Responsive full-width Shopify hero banner with desktop/mobile images...',
  category: 'Hero Sections',
  thumbnail: '/shopify-sections/previews/custom-hero-banner.webp',
  filename: 'custom-hero-banner.liquid',
  codePath: '/shopify-sections/liquid/custom-hero-banner.liquid',
  intro: 'Lead-in overview shown in the Install section.',
  features: ['Desktop and mobile image pickers', 'Scoped CSS by section.id'],
  customizationOptions: ['Heading, subheading & button', 'Colors, padding & height'],
  tips: ['Use a high-contrast overlay color...', 'Keep hero copy concise...'],
  faqs: [{ question: '...', answer: '...' }],
  createdAt: '2026-12-23',
  updatedAt: '2026-12-23',
  isFree: true
}
```

---

## Client-Side Favicon Cache Schema (`src/utils/faviconCache.js`)

Stored under `localStorage["wt_favicon_cache_v1"]` (bounded to `1000` entries, 7-day TTL):

```json
{
  "domain:example.com": {
    "status": "ok",
    "url": "https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https%3A%2F%2Fexample.com&size=64",
    "ts": 1798042000000
  }
}
```

---

## ChatGPT Data Schema (`src/chatgpt-tools/chatgptData.js`)

```json
{
  "id": "unique-id",
  "code": "/slashcommand",
  "title": "Display Title",
  "shortDesc": "Short description",
  "fullDesc": "Full description",
  "category": "category-id",
  "bestFor": ["tag1", "tag2"],
  "promptTemplate": "Full prompt text...",
  "imageUrl": "/path/to/preview.webp"
}
```
