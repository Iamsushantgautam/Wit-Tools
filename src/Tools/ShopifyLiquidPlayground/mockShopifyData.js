function makeProductSvgDataUri(label, bgHex, accentHex, tagText = 'SHOP') {
  const safeLabel = String(label || '').replace(/[<>&"]/g, '');
  const safeTag = String(tagText || '').replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgHex}"/>
      <stop offset="100%" stop-color="${accentHex}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="800" fill="url(#g)"/>
  <circle cx="620" cy="180" r="140" fill="rgba(255,255,255,0.14)"/>
  <circle cx="170" cy="640" r="180" fill="rgba(255,255,255,0.08)"/>
  <rect x="230" y="210" width="340" height="340" rx="28" fill="rgba(255,255,255,0.92)"/>
  <path d="M315 395 L370 335 L425 385 L465 348 L505 395 Z" fill="${accentHex}" opacity="0.85"/>
  <circle cx="355" cy="300" r="24" fill="${accentHex}"/>
  <text x="400" y="472" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="24" font-weight="700" fill="#1f2328">${safeLabel}</text>
  <text x="400" y="640" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="20" font-weight="700" letter-spacing="4" fill="#ffffff">${safeTag}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_UPLOAD_IMAGES = [
  {
    id: 'sample-hero',
    label: 'Studio Hero Gradient',
    url: makeProductSvgDataUri('Editorial Lookbook', '#33333b', '#e5322d', 'NEW SEASON'),
  },
  {
    id: 'sample-feature',
    label: 'Minimalist Knitwear',
    url: makeProductSvgDataUri('Merino Knitwear', '#1e293b', '#475569', 'COLLECTION'),
  },
  {
    id: 'sample-lifestyle',
    label: 'Warm Ceramic Studio',
    url: makeProductSvgDataUri('Home Objects', '#7c2d12', '#d97706', 'HANDCRAFTED'),
  },
];

export function createInitialMockShopifyData() {
  const products = [
    {
      id: 1001,
      title: 'Minimalist Merino Overshirt',
      handle: 'minimalist-merino-overshirt',
      vendor: 'Wit Atelier',
      type: 'Apparel',
      price: 12800,
      compare_at_price: 15800,
      available: true,
      url: '#product-minimalist-merino-overshirt',
      tags: ['merino', 'new-arrival', 'outerwear'],
      options: ['Size', 'Color'],
      description: 'Breathable extra-fine merino wool overshirt tailored for year-round layering.',
      featured_image: makeProductSvgDataUri('Merino Overshirt', '#1e293b', '#334155', 'APPAREL'),
      images: [
        makeProductSvgDataUri('Merino Overshirt', '#1e293b', '#334155', 'APPAREL'),
        makeProductSvgDataUri('Overshirt Detail', '#334155', '#475569', 'DETAIL'),
      ],
      variants: [
        { id: 10011, title: 'S / Charcoal', price: 12800, compare_at_price: 15800, available: true, sku: 'WA-OV-S' },
        { id: 10012, title: 'M / Charcoal', price: 12800, compare_at_price: 15800, available: true, sku: 'WA-OV-M' },
        { id: 10013, title: 'L / Sand', price: 12800, compare_at_price: 15800, available: false, sku: 'WA-OV-L' },
      ],
      selected_or_first_available_variant: {
        id: 10011,
        title: 'S / Charcoal',
        price: 12800,
        available: true,
      },
    },
    {
      id: 1002,
      title: 'Ceramic Pour-Over Kettle',
      handle: 'ceramic-pour-over-kettle',
      vendor: 'Nordic Craft',
      type: 'Homeware',
      price: 6800,
      compare_at_price: null,
      available: true,
      url: '#product-ceramic-pour-over-kettle',
      tags: ['coffee', 'ceramic', 'bestseller'],
      options: ['Finish'],
      description: 'Matte stoneware gooseneck kettle designed for steady pour-over coffee extraction.',
      featured_image: makeProductSvgDataUri('Pour-Over Kettle', '#7c2d12', '#b45309', 'HOMEWARE'),
      images: [makeProductSvgDataUri('Pour-Over Kettle', '#7c2d12', '#b45309', 'HOMEWARE')],
      variants: [
        { id: 10021, title: 'Terracotta', price: 6800, compare_at_price: null, available: true, sku: 'NC-KT-TC' },
        { id: 10022, title: 'Chalk White', price: 6800, compare_at_price: null, available: true, sku: 'NC-KT-CW' },
      ],
      selected_or_first_available_variant: {
        id: 10021,
        title: 'Terracotta',
        price: 6800,
        available: true,
      },
    },
    {
      id: 1003,
      title: 'Studio Wireless Headphones',
      handle: 'studio-wireless-headphones',
      vendor: 'Acoustiq Lab',
      type: 'Audio',
      price: 24900,
      compare_at_price: 28900,
      available: true,
      url: '#product-studio-wireless-headphones',
      tags: ['audio', 'wireless', 'featured'],
      options: ['Edition'],
      description: 'Balanced planar-magnetic wireless headphones with 42-hour battery endurance.',
      featured_image: makeProductSvgDataUri('Studio Headphones', '#991b1b', '#e5322d', 'AUDIO'),
      images: [makeProductSvgDataUri('Studio Headphones', '#991b1b', '#e5322d', 'AUDIO')],
      variants: [
        { id: 10031, title: 'Obsidian Red', price: 24900, compare_at_price: 28900, available: true, sku: 'AL-HD-OR' },
      ],
      selected_or_first_available_variant: {
        id: 10031,
        title: 'Obsidian Red',
        price: 24900,
        available: true,
      },
    },
    {
      id: 1004,
      title: 'Botanical Hydrating Serum',
      handle: 'botanical-hydrating-serum',
      vendor: 'Verda Skin',
      type: 'Skincare',
      price: 4600,
      compare_at_price: null,
      available: true,
      url: '#product-botanical-hydrating-serum',
      tags: ['skincare', 'vegan', 'bestseller'],
      options: ['Size'],
      description: 'Cold-pressed squalane and niacinamide serum for daily barrier support.',
      featured_image: makeProductSvgDataUri('Hydrating Serum', '#065f46', '#059669', 'SKINCARE'),
      images: [makeProductSvgDataUri('Hydrating Serum', '#065f46', '#059669', 'SKINCARE')],
      variants: [
        { id: 10041, title: '30 ml', price: 4600, compare_at_price: null, available: true, sku: 'VS-SR-30' },
        { id: 10042, title: '50 ml', price: 6400, compare_at_price: null, available: true, sku: 'VS-SR-50' },
      ],
      selected_or_first_available_variant: {
        id: 10041,
        title: '30 ml',
        price: 4600,
        available: true,
      },
    },
    {
      id: 1005,
      title: 'Canvas Weekender Tote',
      handle: 'canvas-weekender-tote',
      vendor: 'Wit Atelier',
      type: 'Accessories',
      price: 8400,
      compare_at_price: 9800,
      available: true,
      url: '#product-canvas-weekender-tote',
      tags: ['bag', 'travel', 'canvas'],
      options: ['Color'],
      description: 'Heavyweight 18oz organic waxed cotton canvas tote with brass hardware.',
      featured_image: makeProductSvgDataUri('Weekender Tote', '#1d4ed8', '#2563eb', 'TRAVEL'),
      images: [makeProductSvgDataUri('Weekender Tote', '#1d4ed8', '#2563eb', 'TRAVEL')],
      variants: [
        { id: 10051, title: 'Slate Blue', price: 8400, compare_at_price: 9800, available: true, sku: 'WA-BG-SB' },
      ],
      selected_or_first_available_variant: {
        id: 10051,
        title: 'Slate Blue',
        price: 8400,
        available: true,
      },
    },
    {
      id: 1006,
      title: 'Stoneware Matcha Bowl Set',
      handle: 'stoneware-matcha-bowl-set',
      vendor: 'Nordic Craft',
      type: 'Homeware',
      price: 5400,
      compare_at_price: null,
      available: false,
      url: '#product-stoneware-matcha-bowl-set',
      tags: ['tea', 'ceramic'],
      options: ['Glaze'],
      description: 'Hand-thrown stoneware chawan with bamboo whisk and scoop.',
      featured_image: makeProductSvgDataUri('Matcha Bowl Set', '#33333b', '#52525b', 'SOLD OUT'),
      images: [makeProductSvgDataUri('Matcha Bowl Set', '#33333b', '#52525b', 'SOLD OUT')],
      variants: [
        { id: 10061, title: 'Moss Ash', price: 5400, compare_at_price: null, available: false, sku: 'NC-MB-MA' },
      ],
      selected_or_first_available_variant: {
        id: 10061,
        title: 'Moss Ash',
        price: 5400,
        available: false,
      },
    },
  ];

  const collections = {
    featured: {
      id: 2001,
      title: 'Featured Essentials',
      handle: 'featured',
      description: 'Curated seasonal favorites crafted for everyday utility.',
      url: '#collection-featured',
      image: makeProductSvgDataUri('Featured Collection', '#33333b', '#e5322d', 'CURATED'),
      products: products.slice(0, 4),
      products_count: 4,
      all_products_count: 4,
    },
    bestsellers: {
      id: 2002,
      title: 'Bestsellers',
      handle: 'bestsellers',
      description: 'Most-loved items across homeware, audio, and apparel.',
      url: '#collection-bestsellers',
      image: makeProductSvgDataUri('Bestsellers', '#065f46', '#059669', 'TOP RATED'),
      products: [products[2], products[1], products[3], products[4]],
      products_count: 4,
      all_products_count: 4,
    },
    all: {
      id: 2003,
      title: 'All Products',
      handle: 'all',
      description: 'Complete store catalog.',
      url: '#collection-all',
      image: makeProductSvgDataUri('All Products', '#1e293b', '#2563eb', 'CATALOG'),
      products,
      products_count: products.length,
      all_products_count: products.length,
    },
  };

  return {
    shop: {
      name: 'Wit Atelier Demo Store',
      domain: 'demo.wit-atelier.myshopify.com',
      url: 'https://demo.wit-atelier.myshopify.com',
      email: 'support@example.com',
      description: 'Modern design-forward goods for everyday routines.',
      currency: 'USD',
      money_format: '${{amount}}',
      money_with_currency_format: '${{amount}} USD',
    },
    product: products[0],
    collection: collections.featured,
    collections,
    all_products: Object.fromEntries(products.map((p) => [p.handle, p])),
    cart: {
      item_count: 2,
      total_price: 19600,
      currency: 'USD',
      items: [
        {
          id: 10011,
          title: 'Minimalist Merino Overshirt - S / Charcoal',
          product_title: 'Minimalist Merino Overshirt',
          quantity: 1,
          final_price: 12800,
          final_line_price: 12800,
          url: '#product-minimalist-merino-overshirt',
        },
        {
          id: 10021,
          title: 'Ceramic Pour-Over Kettle - Terracotta',
          product_title: 'Ceramic Pour-Over Kettle',
          quantity: 1,
          final_price: 6800,
          final_line_price: 6800,
          url: '#product-ceramic-pour-over-kettle',
        },
      ],
    },
    routes: {
      root_url: '/',
      collections_url: '/collections',
      all_products_collection_url: '/collections/all',
      search_url: '/search',
      cart_url: '/cart',
      account_url: '/account',
    },
    settings: {
      colors_accent_1: '#e5322d',
      colors_text: '#1f2328',
      colors_background_1: '#ffffff',
      page_width: 1200,
      card_border_radius: 10,
      show_vendor: true,
    },
    request: {
      design_mode: true,
      host: 'playground.wittools.local',
      page_type: 'index',
      locale: { iso_code: 'en', name: 'English' },
    },
    linklists: {
      'main-menu': {
        handle: 'main-menu',
        title: 'Main Menu',
        links: [
          { title: 'Shop All', url: '/collections/all', active: false },
          { title: 'Featured', url: '/collections/featured', active: true },
          { title: 'Bestsellers', url: '/collections/bestsellers', active: false },
          { title: 'Our Story', url: '/pages/about', active: false },
        ],
      },
      footer: {
        handle: 'footer',
        title: 'Footer Menu',
        links: [
          { title: 'Shipping & Returns', url: '/policies/shipping', active: false },
          { title: 'FAQ', url: '/pages/faq', active: false },
          { title: 'Contact', url: '/pages/contact', active: false },
        ],
      },
    },
  };
}
