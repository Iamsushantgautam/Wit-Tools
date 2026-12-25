export const SECTION_CATEGORIES = [
  'All Sections',
  'Custom Sections',
  'Product Sections',
  'Collection Sections',
  'Image with Text',
  'Hero Sections',
  'Marketing',
  'Content',
  'Social Proof',
];

export const STANDARD_INSTALLATION_STEPS = [
  'Download or copy the Liquid section code.',
  'Open your Shopify Admin dashboard.',
  'Navigate to Online Store > Themes.',
  'Click Edit Code on your selected theme.',
  'Open the Sections folder.',
  'Create a new section with the provided filename.',
  'Paste the downloaded Liquid code.',
  'Save the file.',
  'Open the Shopify Theme Editor.',
  'Click Add Section and select the new section.',
  'Customize the section according to your requirements.',
];

export const SHOPIFY_SECTIONS = [
  {
    id: 'sec-wit-runway',
    slug: 'wit-runway',
    title: 'Wit Runway: Try the Look',
    description:
      'Interactive editorial lookbook and shop-the-look section with pinned outfit hotspots, multi-piece sidebar, bundle add-to-bag, and native Shopify /cart/add.js support.',
    category: 'Custom Sections',
    thumbnail: '/shopify-sections/previews/wit-runway.webp',
    images: [
      '/shopify-sections/previews/wit-runway.webp',
      '/shopify-sections/previews/wit-runway-2.webp',
      '/shopify-sections/previews/wit-runway-3.webp',
    ],
    video: '/shopify-sections/videos/try-the-look.mp4',
    filename: 'wit-runway.liquid',
    codePath: '/shopify-sections/liquid/wit-runway.liquid',
    features: [
      'Interactive shoppable look pins positioned by X/Y coordinates',
      'Multi-look switcher with optional autoplay timer bar',
      'Add individual pieces or full look directly via Shopify /cart/add.js',
      'Responsive split layout with mobile bottom sheet drawer',
      'Zero external dependencies with scoped section styles',
    ],
    customizationOptions: [
      'Up to 6 Pinned Products per Look',
      'Stage, Panel & Card Colors',
      'Panel Layout & Width Slider',
      'Desktop & Mobile Heading Sizes',
      'Corner & Button Radius',
      'Autoplay Speed & Button Style',
    ],
    createdAt: '2026-12-25',
    updatedAt: '2026-12-25',
    isFree: true,
    installationSteps: STANDARD_INSTALLATION_STEPS,
  },
  {
    id: 'sec-wit-handrail',
    slug: 'wit-handrail',
    title: 'Wit Handrail: Hanging Garment Rail',
    description:
      'Interactive boutique garment rail showcasing products on hangers with tilted price tags, side/front/back view switching, quick-view modal, and instant add to cart.',
    category: 'Product Sections',
    thumbnail: '/shopify-sections/previews/wit-handrail-cover.webp',
    video: '/shopify-sections/videos/handrail.mp4',
    filename: 'wit-handrail.liquid',
    codePath: '/shopify-sections/liquid/wit-handrail.liquid',
    features: [
      'Curved or straight boutique rail with hanging garment physics',
      'Works with manual Garment blocks or a fallback Shopify collection',
      'Built-in Quick-View modal with variant selector & /cart/add.js',
      'Supports Promo / Editorial cards mixed directly onto the rail',
      'Supports Side, Front & Back garment view thumbnails',
    ],
    customizationOptions: [
      'Curved or Straight Rail Style',
      'Collection or Manual Garment Blocks',
      'Idle & Hover Scale / Angle Physics',
      'Rail, Tag, Accent & Background Colors',
      'Mobile Info Position & Alignment',
      'Price Tag & Back-View Hover Toggles',
    ],
    createdAt: '2026-12-25',
    updatedAt: '2026-12-25',
    isFree: true,
    installationSteps: STANDARD_INSTALLATION_STEPS,
  },
  {
    id: 'sec-wit-dual-cards',
    slug: 'wit-dual-cards',
    title: 'Wit Dual Cards: Luxury Collection Cards',
    description:
      'Side-by-side collection cards with full-cover imagery, smooth hover image zoom, soft top-and-bottom readability gradient, pill CTA button, and circular arrow button.',
    category: 'Collection Sections',
    thumbnail: '/shopify-sections/previews/wit-dual-cards.webp',
    filename: 'wit-dual-cards.liquid',
    codePath: '/shopify-sections/liquid/wit-dual-cards.liquid',
    prompt: 'Create a custom Shopify homepage section with a premium luxury layout featuring two side by side collection cards.\n\nSection layout requirements:\nThe section should be full width with generous padding and rounded corners. Inside the section, display two equal width cards aligned horizontally on desktop and stacked vertically on mobile.\n\nEach card must include:\n- A full background image covering the entire card using object fit cover\n- A soft dark gradient overlay for text readability\n- Large bold uppercase heading aligned to the top left\n- A smaller subtitle text below the heading\n- A rounded pill shaped button positioned near the bottom left\n- A circular arrow icon button on the bottom right for navigation\n- Smooth hover animation with slight zoom on background image\n- Clean luxury aesthetic similar to premium fragrance brands\n\nLeft card content:\n- Heading text: IMPRESSIONS\n- Subtitle text: Designer inspired perfumes\n- Button text: SHOP IMPRESSIONS\n- Link to: /collections/impressions\n\nRight card content:\n- Heading text: ORIGINALS\n- Subtitle text: Exclusive Dossier perfumes\n- Button text: SHOP ORIGINALS\n- Link to: /collections/originals\n\nTechnical requirements:\n- Build this as a Shopify section using Liquid, HTML, and CSS\n- Allow background images, headings, subtitles, and links to be editable from the Shopify theme customizer\n- Ensure accessibility with proper contrast and semantic markup',
    features: [
      'Equal 2-column desktop grid that stacks cleanly on mobile',
      'Smooth CSS image scale hover effect with reduced-motion support',
      'Configurable gradient scrim tint and opacity controls',
      'Accessible card overlay link alongside pill & arrow CTA',
    ],
    customizationOptions: [
      'Collection Card Image & Link',
      'Heading, Subtitle & Button Label',
      'Card Height & Gap (Desktop/Mobile)',
      'Overlay Color & Opacity',
      'Button & Text Color Controls',
      'Section Max Width & Padding',
    ],
    createdAt: '2026-12-25',
    updatedAt: '2026-12-25',
    isFree: true,
    installationSteps: STANDARD_INSTALLATION_STEPS,
  },
  {
    id: 'sec-wit-subscription-promo',
    slug: 'wit-subscription-promo',
    title: 'Wit Subscription Promo',
    description:
      'Clean two-column subscription promotion section pairing lifestyle product photography on the left with eyebrow copy, headline, checklist benefits, and CTA button.',
    category: 'Image with Text',
    thumbnail: '/shopify-sections/previews/wit-subscription-promo.webp',
    filename: 'wit-subscription-promo.liquid',
    codePath: '/shopify-sections/liquid/wit-subscription-promo.liquid',
    prompt: `Act as a senior Shopify theme developer and conversion focused UI designer.

Create a custom Shopify section that displays a two column subscription promotion block for a premium pet food brand.

Layout and structure:
- Two column layout on desktop
- Left column shows a large lifestyle image of a dog eating from a bowl
- Right column contains subscription text content and benefits
- Content vertically centered relative to the image
- Background white and clean
- Maximum width aligned to Shopify theme container

Left column image:
- Single image upload from Shopify settings
- Image displays full height, object-fit contain or cover depending on screen size
- No text overlay on image
- Responsive scaling for mobile

Right column content:
- Small eyebrow text at top: "PureTail Delivered"
- Large bold headline: "Subscribe and Save 5%"
- Supporting paragraph explaining automatic delivery convenience
- Checklist style benefits list with SVG check icons (brand accent green)
- Primary CTA button at the bottom (rounded, solid dark color, hover state included)

Default PureTail content:
- Eyebrow: PureTail Delivered
- Headline: Subscribe and Save 5%
- Body text: What is better than PureTail food, treats, and supplements? Enjoy automatic delivery to your door along with exclusive benefits designed to make feeding your pet effortless.
- Benefits list:
  • Easy to manage delivery schedules
  • Priority shipping
  • Guaranteed in-stock availability
  • 5% savings on all products
  • Free bonus items for subscribers
  • A reason to get excited when the doorbell rings
- CTA button text: Learn More

Styling:
- Modern sans-serif typography with strong headline hierarchy
- Comfortable spacing between list items
- Check icons built with SVG
- Brand colors configurable in section settings

Mobile behavior:
- Stack columns vertically
- Image appears above content
- Text remains left aligned
- CTA button full width on mobile

Technical requirements:
- Build as a Shopify section using Liquid, HTML, and CSS
- All text, image, button text, and button link editable from Shopify theme customizer
- Ensure accessibility with proper contrast and semantic markup`,
    features: [
      'Two-column desktop layout with customizable column gap & image fit',
      'Repeatable benefit checklist items using inline checkmark SVG icons',
      'Separate desktop and mobile image height, aspect ratio & typography',
      'Full-width CTA button on mobile with optional new-tab behavior',
    ],
    customizationOptions: [
      'Product/Lifestyle Image & Alt Text',
      'Eyebrow, Heading & Body Text',
      'Unlimited Benefit Checklist Blocks',
      'Button Label, Link & Hover Color',
      'Accent Checkmark & Text Colors',
      'Desktop & Mobile Padding Controls',
    ],
    createdAt: '2026-12-25',
    updatedAt: '2026-12-25',
    isFree: true,
    installationSteps: STANDARD_INSTALLATION_STEPS,
  },
  {
    id: 'sec-feature-checklist',
    slug: 'feature-checklist',
    title: 'Product Feature Checklist',
    description:
      'Compact horizontal highlight bar containing 3 icon checklist items on a single line, designed to fit cleanly under the product title.',
    category: 'Product Sections',
    thumbnail: '/shopify-sections/previews/feature-checklist.webp',
    prompt:
      'Create a small horizontal feature highlight section placed just below the product title. The section should have a soft-colored background with rounded corners, and the color should be customizable. Inside the block, display three feature items fully in one line with even spacing. Each item should include a small green checkmark icon enclosed in a circle on the left, followed by a short, bold text label on the right. Make sure the icons and text are visually balanced on one line, and the entire section aligns with the margins of the product heading and surrounding content.',
    features: [
      'Compact horizontal highlight bar sized for product detail pages',
      'Three evenly spaced checklist items on a single balanced line',
      'Circular checkmark SVG icon paired with bold feature labels',
      'Soft customizable background fill and rounded corner styling',
    ],
    customizationOptions: [
      'Background & Icon Accent Color',
      'Three Editable Feature Labels',
      'Corner Radius & Inner Spacing',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-bakery-custom-collage',
    slug: 'bakery-custom-collage',
    title: 'Bakery Service Collage',
    description:
      'Premium "Made Just For You" two-column block pairing benefit checklist copy on the left with a 5-image masonry collage on the right.',
    category: 'Content',
    thumbnail: '/shopify-sections/previews/made-just-for-you.webp',
    prompt:
      'Act as a senior Shopify theme developer. Generate a custom Shopify section matching a premium bakery \'Made Just For You\' service section.\n\nLanguages: Liquid, HTML, CSS (No JavaScript)\n\nLayout:\n- Two column layout (vertically centered alignment, large premium spacing).\n- Left column: Content.\n- Right column: Image collage (Masonry / collage grid with 5 images, large rounded corners, object-fit cover).\n\nLeft Column Content:\n- Badge: "Personalized Just For You" (pill badge with soft background).\n- Heading: Line 1: "Made Just", Line 2: "For You" (with "For You" in an accent highlight color).\n- Description: "Celebrate life\'s special moments with personalized cakes and dessert boxes. From birthdays to anniversaries, we create custom treats that make your celebrations unforgettable."\n- Feature list (checklist style with outline icons):\n  * Custom cake designs for any occasion\n  * Personalized message on cakes\n  * Curated dessert boxes\n  * Corporate gifting options\n- CTA Button: "Request Custom Order" (primary button with rounded corners).\n\nDesign Guidelines:\n- Background color: Soft pastel cream / off-white.\n- Brand style: Elegant premium bakery.\n- Typography: Elegant serif heading, clean readable body text.\n- Hover effects: Subtle image zoom or elevation on the collage images.\n\nSchema settings:\n- Section settings: badge_text, heading_line_1, heading_line_2, description, button_label, button_link.\n- Blocks settings: image_picker (Collage Image, limit to 5 blocks).\n\nOutput: sections/made-just-for-you.liquid code with full schema.',
    features: [
      'Zero-JavaScript Liquid + CSS two-column masonry showcase',
      'Badge, two-line highlighted heading, description, and benefit checklist',
      'Up to 5 rounded collage image blocks with subtle hover lift',
    ],
    customizationOptions: [
      'Badge, Heading Lines & Highlight Color',
      'Up to 5 Collage Image Blocks',
      'CTA Button Label & Link',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-testimonials-carousel',
    slug: 'testimonials-carousel',
    title: 'Testimonials Carousel',
    description:
      'Autoplay carousel showcasing customer reviews with 5-star ratings, navigation arrows, and bottom pagination dots.',
    category: 'Social Proof',
    prompt:
      "Create a testimonials carousel. Each slide should display a customer's quote, their name, and a 5-star rating icon. Include navigation arrows and pagination dots at the bottom. The carousel should autoplay and have options to set the autoplay speed and number of testimonials shown.",
    features: [
      'Customer quote, author name, and 5-star rating display per slide',
      'Configurable autoplay interval and visible slide count',
      'Previous/next navigation arrows and pagination dots',
    ],
    customizationOptions: [
      'Autoplay Speed Control',
      'Number of Testimonials Shown',
      'Slide Blocks (Quote, Name, Stars)',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-two-column-hero',
    slug: 'two-column-hero',
    title: 'Two-Column Hero Banner',
    description:
      'Split hero with a prominent visual column on the left paired with headline, subheadline, and CTA button on the right.',
    category: 'Hero Sections',
    prompt:
      'Create a two-column hero banner. The left column features a large, eye-catching image, and the right column contains a prominent headline, a concise subheadline, and a CTA button. Allow customization of image, text, button text, and button link. Ensure images adapt well on mobile.',
    features: [
      'Balanced 2-column desktop hero layout',
      'Adaptive responsive image sizing for mobile screens',
      'Editable headline, subheadline, and CTA link',
    ],
    customizationOptions: [
      'Hero Image Picker',
      'Headline & Subheadline Text',
      'CTA Label & Destination Link',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-countdown-timer',
    slug: 'countdown-timer',
    title: 'Countdown Timer Section',
    description:
      'Flash sale countdown displaying days, hours, minutes, and seconds until a configurable campaign end date.',
    category: 'Marketing',
    prompt:
      'Design a countdown timer block for a flash sale section. The timer should display days, hours, minutes, and seconds, clearly indicating the time remaining until a specified date. Include a message above the timer like "Sale Ends In:" and allow the customization of the date and time.',
    features: [
      'Live days, hours, minutes, and seconds countdown readout',
      'Customizable pre-timer heading message',
      'Theme Editor date and time target inputs',
    ],
    customizationOptions: [
      'End Date & Time Target',
      'Banner Message Copy',
      'Timer Styling & Colors',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-process-block',
    slug: 'process-block',
    title: 'Process Steps Section',
    description:
      'Numbered three-step horizontal workflow layout explaining how a product or service works, stacking cleanly on mobile.',
    category: 'Content',
    prompt:
      'Create a process section with three steps. Each step should include a numerical indicator (1, 2, 3), a bold title for the step, and a short description explaining the process. Use a horizontal layout for desktop and stack vertically on mobile. Easy to customize step titles and descriptions.',
    features: [
      'Clear 1–2–3 numbered step indicators',
      'Horizontal 3-column desktop grid with mobile vertical stack',
      'Editable step titles and concise descriptions',
    ],
    customizationOptions: [
      'Step Numbers & Titles',
      'Step Descriptions',
      'Desktop / Mobile Spacing',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-faq-accordion',
    slug: 'faq-accordion',
    title: 'FAQ Accordion Section',
    description:
      'Expandable FAQ items with clickable questions that toggle answers smoothly and support adding/removing blocks.',
    category: 'Content',
    prompt:
      'Build an FAQ section with an accordion layout. Each FAQ item should have a clickable question that expands to reveal the answer. Start with at least three example FAQ items. Ensure the section allows adding or removing FAQ items if needed and modifying questions and answers.',
    features: [
      'Clickable accordion toggle per question',
      'Three default FAQ preset blocks included',
      'Add, reorder, or remove FAQ blocks from Theme Editor',
    ],
    customizationOptions: [
      'Unlimited FAQ Item Blocks',
      'Editable Question & Answer Text',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-why-choose-us',
    slug: 'why-choose-us',
    title: 'Why Choose Us Section',
    description:
      'Four-benefit card grid with custom icons, bold titles, and descriptions in a responsive 2×2 desktop layout.',
    category: 'Content',
    prompt:
      'Develop a "Why Choose Us" section with four distinct benefit cards. Each card should feature a custom icon (allow icon selection or upload), a bold benefit title, and a brief supporting description. Arrange these cards in a two-by-two grid on the desktop and stack vertically on mobile.',
    features: [
      'Four distinct value-proposition cards in a 2×2 desktop grid',
      'Custom icon picker or upload per card block',
      'Stacks cleanly into a single column on mobile viewports',
    ],
    customizationOptions: [
      'Icon Selection / Upload',
      'Card Title & Description',
      'Grid Spacing & Background',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-newsletter-signup',
    slug: 'newsletter-signup',
    title: 'Newsletter Signup Block',
    description:
      'Email capture section pairing offer headline and short body copy with an inline email input and subscribe button.',
    category: 'Marketing',
    prompt:
      'Create a newsletter signup block. It includes an enticing headline like "Join Our Community & Get 10% Off Your First Order," a short body text, an email input field, and a "Subscribe" button. Position the input field and button horizontally. Allow customization of the text and button color.',
    features: [
      'Horizontal email input and Subscribe CTA pairing',
      'Shopify native customer newsletter form compatible',
      'Customizable offer copy, input text, and button colors',
    ],
    customizationOptions: [
      'Headline & Supporting Copy',
      'Button Label & Colors',
      'Text & Background Colors',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-info-card',
    slug: 'info-card',
    title: 'Vertical Info Card',
    description:
      'Clean vertical highlight card with a circular image badge at the top, bold title, feature summary, and optional CTA button.',
    category: 'Content',
    prompt:
      'Create a vertical info card block. This card features a small circular image at the top, followed by a bold title, and a descriptive paragraph about a product feature. Include an optional "Learn More" button at the bottom. Allow customization of the image, title, description, and button link.',
    features: [
      'Circular top image frame paired with centered/vertical copy',
      'Optional Learn More button with configurable destination URL',
      'Clean card spacing suited for feature spotlights',
    ],
    customizationOptions: [
      'Circular Image Picker',
      'Title & Paragraph Copy',
      'Optional CTA Label & Link',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-comparison-table',
    slug: 'comparison-table',
    title: 'Product Comparison Table',
    description:
      'Side-by-side comparison table weighing two products across 5+ customizable features with checkmarks or Yes/No indicators.',
    category: 'Product Sections',
    prompt:
      'Design a product comparison table. This table allows you to compare two products side-by-side across at least five customizable features. Include a column for features and separate columns for each product to list whether they have that feature (e.g., checkmark/cross icon or "Yes"/"No").',
    features: [
      'Three-column feature vs. Product A vs. Product B comparison',
      'Supports 5+ customizable feature rows',
      'Checkmark/cross or Yes/No status indicator per attribute',
    ],
    customizationOptions: [
      'Product Column Headings',
      'Repeatable Feature Row Blocks',
      'Status Icon / Text Controls',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-featured-collection',
    slug: 'featured-collection',
    title: 'Featured Collection Grid',
    description:
      'Responsive 3-column collection product grid displaying thumbnails, titles, prices, and basic filtering controls.',
    category: 'Collection Sections',
    prompt:
      'Generate a featured collection grid that displays products from a selected collection. The grid should show three products per row on desktop and one on mobile. Include basic filtering options (e.g., by price range, availability). Each product thumbnail should display the product image, title, and price with easy-to-read content. Enable the selection of the featured collection.',
    features: [
      'Theme Editor collection picker displaying product image, title, and price',
      '3 columns on desktop, 1 column on mobile',
      'Optional price range and stock availability filters',
    ],
    customizationOptions: [
      'Featured Collection Picker',
      'Filter Bar Toggles',
      'Product Card Typography & Spacing',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-hero-banner-advanced',
    slug: 'hero-banner-advanced',
    title: '2-Column Hero (Advanced)',
    description:
      'Edge-to-edge split hero with a full-bleed 50% image column paired with a complementary tinted copy and CTA column.',
    category: 'Hero Sections',
    prompt:
      'Create a hero banner with a two-column layout. The Left column (1/2 width) has a full-width image that spans edge-to-edge with no padding or margin. The right column (1/2 width) contains a headline, supporting paragraph, and a call-to-action button. The background of this column should use a soft solid color that complements the image. On mobile devices, stack the image on top and the text below.',
    features: [
      'Edge-to-edge full-bleed left media column with zero margin/padding',
      'Complementary soft tinted background on the copy column',
      'Automatically stacks image above copy on mobile screens',
    ],
    customizationOptions: [
      'Full-Bleed Image Picker',
      'Panel Background & Text Colors',
      'Headline, Body & CTA Link',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
  {
    id: 'sec-icon-feature-3col',
    slug: 'icon-feature-3col',
    title: '3-Column Icon Feature Section',
    description:
      'Full-width three-column strip featuring centered icons, bold headings, short copy, and subtle vertical dividers.',
    category: 'Content',
    prompt:
      'Create a full-width section with three equally spaced vertical columns, each displaying a center-aligned icon, a bold heading, and a short descriptive text beneath. Include vertical dividers between columns. The section should be edge-to-edge with customizable background color and icon upload support.',
    features: [
      'Three equal center-aligned columns separated by vertical dividers',
      'Icon upload support paired with heading and short copy',
      'Full-width edge-to-edge background color customization',
    ],
    customizationOptions: [
      'Column Icon Upload & Copy',
      'Background & Divider Colors',
      'Section Padding Controls',
    ],
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
    isFree: true,
  },
];

export function findShopifySectionBySlug(slug) {
  return SHOPIFY_SECTIONS.find((sec) => sec.slug === slug) || null;
}
