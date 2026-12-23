export const EXAMPLE_SECTIONS = [
  {
    id: 'announcement-bar',
    name: 'Announcement Bar',
    category: 'Header',
    desc: 'Interactive rotating top announcement bar with dismiss toggle and customizable colors.',
    code: `{%- style -%}
  .slp-ann-bar {
    background-color: {{ section.settings.bg_color }};
    color: {{ section.settings.text_color }};
    font-size: 13.5px;
    padding: 10px 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    position: relative;
  }
  .slp-ann-link {
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 3px;
    font-weight: 600;
  }
  .slp-ann-nav {
    border: 1px solid currentColor;
    background: transparent;
    color: inherit;
    border-radius: 999px;
    width: 24px;
    height: 24px;
    cursor: pointer;
    font-size: 12px;
    opacity: 0.8;
  }
  .slp-ann-nav:hover { opacity: 1; }
{%- endstyle -%}

<div class="slp-ann-bar" data-announcement-bar>
  {% if section.blocks.size > 1 %}
    <button type="button" class="slp-ann-nav" data-prev aria-label="Previous announcement">&larr;</button>
  {% endif %}

  <div class="slp-ann-track">
    {% for block in section.blocks %}
      <div
        class="slp-ann-item"
        data-slide
        {{ block.shopify_attributes }}
        {% unless forloop.first %}style="display:none"{% endunless %}
      >
        <span>{{ block.settings.text }}</span>
        {% if block.settings.link_label != blank %}
          <a href="{{ block.settings.link | default: '#' }}" class="slp-ann-link">
            {{ block.settings.link_label }}
          </a>
        {% endif %}
      </div>
    {% else %}
      <span>{{ section.settings.fallback_text }}</span>
    {% endfor %}
  </div>

  {% if section.blocks.size > 1 %}
    <button type="button" class="slp-ann-nav" data-next aria-label="Next announcement">&rarr;</button>
  {% endif %}
</div>

{% javascript %}
  const bar = document.querySelector('[data-announcement-bar]');
  if (bar) {
    const slides = Array.from(bar.querySelectorAll('[data-slide]'));
    let idx = 0;
    const show = (nextIdx) => {
      if (!slides.length) return;
      idx = (nextIdx + slides.length) % slides.length;
      slides.forEach((el, i) => {
        el.style.display = i === idx ? 'block' : 'none';
      });
    };
    bar.querySelector('[data-prev]')?.addEventListener('click', () => show(idx - 1));
    bar.querySelector('[data-next]')?.addEventListener('click', () => show(idx + 1));
  }
{% endjavascript %}

{% schema %}
{
  "name": "Announcement Bar",
  "max_blocks": 5,
  "settings": [
    {
      "type": "color",
      "id": "bg_color",
      "label": "Background color",
      "default": "#33333b"
    },
    {
      "type": "color",
      "id": "text_color",
      "label": "Text color",
      "default": "#ffffff"
    },
    {
      "type": "text",
      "id": "fallback_text",
      "label": "Fallback text (when no blocks)",
      "default": "Free worldwide express shipping on orders over $90"
    }
  ],
  "blocks": [
    {
      "type": "announcement",
      "name": "Announcement",
      "settings": [
        {
          "type": "text",
          "id": "text",
          "label": "Message",
          "default": "New Autumn Capsule Collection is live"
        },
        {
          "type": "text",
          "id": "link_label",
          "label": "Link label",
          "default": "Shop Now"
        },
        {
          "type": "url",
          "id": "link",
          "label": "Link URL",
          "default": "/collections/featured"
        }
      ]
    }
  ],
  "presets": [
    {
      "name": "Announcement Bar",
      "blocks": [
        {
          "type": "announcement",
          "settings": {
            "text": "Free express shipping on orders over $90",
            "link_label": "Explore Catalog"
          }
        },
        {
          "type": "announcement",
          "settings": {
            "text": "Save 15% on your first order with code WELCOME15",
            "link_label": "View Offer"
          }
        }
      ]
    }
  ]
}
{% endschema %}`,
  },
  {
    id: 'hero-banner',
    name: 'Hero Banner',
    category: 'Hero',
    desc: 'Full-width hero banner with image picker / placeholder SVG fallback, overlay opacity slider, and dual CTAs.',
    code: `{%- style -%}
  .slp-hero {
    position: relative;
    min-height: {{ section.settings.min_height }}px;
    display: flex;
    align-items: center;
    justify-content: {{ section.settings.content_align }};
    padding: 56px 28px;
    overflow: hidden;
    background: #1f2328;
    color: {{ section.settings.text_color }};
    text-align: {% if section.settings.content_align == 'center' %}center{% else %}left{% endif %};
  }
  .slp-hero-media {
    position: absolute;
    inset: 0;
    z-index: 0;
  }
  .slp-hero-media img,
  .slp-hero-media svg {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .slp-hero-overlay {
    position: absolute;
    inset: 0;
    background: rgba(15, 23, 42, {{ section.settings.overlay_opacity | divided_by: 100.0 }});
    z-index: 1;
  }
  .slp-hero-inner {
    position: relative;
    z-index: 2;
    max-width: 680px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    align-items: {% if section.settings.content_align == 'center' %}center{% else %}flex-start{% endif %};
  }
  .slp-hero-eyebrow {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 999px;
    background: {{ section.settings.accent_color }};
    color: #ffffff;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .slp-hero-title {
    margin: 0;
    font-size: clamp(28px, 5vw, 48px);
    line-height: 1.1;
    font-weight: 800;
  }
  .slp-hero-sub {
    margin: 0;
    font-size: 16px;
    line-height: 1.6;
    opacity: 0.92;
  }
  .slp-hero-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 6px;
  }
  .slp-btn-primary {
    display: inline-flex;
    align-items: center;
    padding: 12px 24px;
    border-radius: 8px;
    background: {{ section.settings.accent_color }};
    color: #ffffff;
    text-decoration: none;
    font-weight: 700;
    font-size: 14px;
  }
  .slp-btn-secondary {
    display: inline-flex;
    align-items: center;
    padding: 12px 24px;
    border-radius: 8px;
    border: 1.5px solid rgba(255,255,255,0.65);
    color: {{ section.settings.text_color }};
    text-decoration: none;
    font-weight: 700;
    font-size: 14px;
  }
{%- endstyle -%}

<section class="slp-hero">
  <div class="slp-hero-media">
    {% if section.settings.image != blank %}
      {{ section.settings.image | image_url: width: 1600 | image_tag: alt: section.settings.heading }}
    {% else %}
      {{ 'lifestyle-1' | placeholder_svg_tag: 'placeholder-svg' }}
    {% endif %}
  </div>
  <div class="slp-hero-overlay"></div>

  <div class="slp-hero-inner">
    {% if section.settings.eyebrow != blank %}
      <span class="slp-hero-eyebrow">{{ section.settings.eyebrow }}</span>
    {% endif %}
    <h1 class="slp-hero-title">{{ section.settings.heading }}</h1>
    <div class="slp-hero-sub">{{ section.settings.subheading }}</div>
    <div class="slp-hero-actions">
      {% if section.settings.cta_label != blank %}
        <a href="{{ section.settings.cta_link | default: '#' }}" class="slp-btn-primary">{{ section.settings.cta_label }}</a>
      {% endif %}
      {% if section.settings.secondary_label != blank %}
        <a href="{{ section.settings.secondary_link | default: '#' }}" class="slp-btn-secondary">{{ section.settings.secondary_label }}</a>
      {% endif %}
    </div>
  </div>
</section>

{% schema %}
{
  "name": "Hero Banner",
  "settings": [
    {
      "type": "image_picker",
      "id": "image",
      "label": "Background image"
    },
    {
      "type": "range",
      "id": "min_height",
      "label": "Section height",
      "min": 280,
      "max": 680,
      "step": 20,
      "unit": "px",
      "default": 440
    },
    {
      "type": "range",
      "id": "overlay_opacity",
      "label": "Overlay darkness",
      "min": 0,
      "max": 85,
      "step": 5,
      "unit": "%",
      "default": 55
    },
    {
      "type": "select",
      "id": "content_align",
      "label": "Content alignment",
      "options": [
        { "value": "center", "label": "Center" },
        { "value": "flex-start", "label": "Left" }
      ],
      "default": "center"
    },
    {
      "type": "text",
      "id": "eyebrow",
      "label": "Badge label",
      "default": "Limited Edition"
    },
    {
      "type": "text",
      "id": "heading",
      "label": "Heading",
      "default": "Crafted Objects for Everyday Rituals"
    },
    {
      "type": "richtext",
      "id": "subheading",
      "label": "Subheading",
      "default": "<p>Explore small-batch textiles, stoneware, and acoustic essentials engineered in our studio.</p>"
    },
    {
      "type": "text",
      "id": "cta_label",
      "label": "Primary button text",
      "default": "Shop Featured"
    },
    {
      "type": "url",
      "id": "cta_link",
      "label": "Primary button link",
      "default": "/collections/featured"
    },
    {
      "type": "text",
      "id": "secondary_label",
      "label": "Secondary button text",
      "default": "View Lookbook"
    },
    {
      "type": "url",
      "id": "secondary_link",
      "label": "Secondary button link",
      "default": "/collections/all"
    },
    {
      "type": "color",
      "id": "accent_color",
      "label": "Accent color",
      "default": "#e5322d"
    },
    {
      "type": "color",
      "id": "text_color",
      "label": "Text color",
      "default": "#ffffff"
    }
  ],
  "presets": [
    {
      "name": "Hero Banner"
    }
  ]
}
{% endschema %}`,
  },
  {
    id: 'image-with-text',
    name: 'Image with Text',
    category: 'Editorial',
    desc: 'Split editorial layout with image position toggle, checklist blocks, and call-to-action button.',
    code: `{%- style -%}
  .slp-iwt {
    background: {{ section.settings.bg_color }};
    padding: {{ section.settings.padding_y }}px 24px;
  }
  .slp-iwt-grid {
    max-width: 1120px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 40px;
    align-items: center;
  }
  .slp-iwt-media {
    border-radius: 12px;
    overflow: hidden;
    background: #f1f5f9;
    aspect-ratio: 4 / 3;
    {% if section.settings.layout == 'text_first' %}order: 2;{% endif %}
  }
  .slp-iwt-media img,
  .slp-iwt-media svg {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .slp-iwt-body {
    display: flex;
    flex-direction: column;
    gap: 14px;
    color: {{ section.settings.text_color }};
  }
  .slp-iwt-eyebrow {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #e5322d;
  }
  .slp-iwt-title {
    margin: 0;
    font-size: clamp(24px, 3vw, 34px);
    line-height: 1.2;
  }
  .slp-iwt-list {
    margin: 4px 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .slp-iwt-list li {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14.5px;
    font-weight: 600;
  }
  .slp-iwt-btn {
    align-self: flex-start;
    margin-top: 6px;
    padding: 11px 22px;
    border-radius: 8px;
    background: #e5322d;
    color: #ffffff;
    text-decoration: none;
    font-weight: 700;
    font-size: 14px;
  }
  @media (max-width: 760px) {
    .slp-iwt-grid { grid-template-columns: 1fr; gap: 24px; }
    .slp-iwt-media { order: 0 !important; }
  }
{%- endstyle -%}

<section class="slp-iwt">
  <div class="slp-iwt-grid">
    <div class="slp-iwt-media">
      {% if section.settings.image != blank %}
        {{ section.settings.image | image_url: width: 1000 | image_tag: alt: section.settings.heading }}
      {% else %}
        {{ 'collection-1' | placeholder_svg_tag: 'placeholder-svg' }}
      {% endif %}
    </div>

    <div class="slp-iwt-body">
      {% if section.settings.eyebrow != blank %}
        <span class="slp-iwt-eyebrow">{{ section.settings.eyebrow }}</span>
      {% endif %}
      <h2 class="slp-iwt-title">{{ section.settings.heading }}</h2>
      <div>{{ section.settings.text }}</div>

      {% if section.blocks.size > 0 %}
        <ul class="slp-iwt-list">
          {% for block in section.blocks %}
            <li {{ block.shopify_attributes }}>
              <span style="color:#059669">&#10003;</span>
              <span>{{ block.settings.item }}</span>
            </li>
          {% endfor %}
        </ul>
      {% endif %}

      {% if section.settings.button_label != blank %}
        <a href="{{ section.settings.button_link | default: '#' }}" class="slp-iwt-btn">
          {{ section.settings.button_label }}
        </a>
      {% endif %}
    </div>
  </div>
</section>

{% schema %}
{
  "name": "Image with Text",
  "settings": [
    {
      "type": "image_picker",
      "id": "image",
      "label": "Image"
    },
    {
      "type": "select",
      "id": "layout",
      "label": "Desktop image placement",
      "options": [
        { "value": "image_first", "label": "Image first (Left)" },
        { "value": "text_first", "label": "Image second (Right)" }
      ],
      "default": "image_first"
    },
    {
      "type": "text",
      "id": "eyebrow",
      "label": "Eyebrow text",
      "default": "Material Focus"
    },
    {
      "type": "text",
      "id": "heading",
      "label": "Heading",
      "default": "Engineered from Traceable Extra-Fine Merino"
    },
    {
      "type": "richtext",
      "id": "text",
      "label": "Body copy",
      "default": "<p>Spun for breathable comfort across changing climates with minimal care required.</p>"
    },
    {
      "type": "text",
      "id": "button_label",
      "label": "Button label",
      "default": "Read Our Craft"
    },
    {
      "type": "url",
      "id": "button_link",
      "label": "Button link",
      "default": "/collections/featured"
    },
    {
      "type": "color",
      "id": "bg_color",
      "label": "Background color",
      "default": "#ffffff"
    },
    {
      "type": "color",
      "id": "text_color",
      "label": "Text color",
      "default": "#1f2328"
    },
    {
      "type": "range",
      "id": "padding_y",
      "label": "Vertical padding",
      "min": 20,
      "max": 80,
      "step": 4,
      "unit": "px",
      "default": 48
    }
  ],
  "blocks": [
    {
      "type": "benefit",
      "name": "Checklist Item",
      "settings": [
        {
          "type": "text",
          "id": "item",
          "label": "Benefit",
          "default": "Naturally odor-resistant and thermoregulating"
        }
      ]
    }
  ],
  "presets": [
    {
      "name": "Image with Text",
      "blocks": [
        { "type": "benefit", "settings": { "item": "Naturally odor-resistant fibers" } },
        { "type": "benefit", "settings": { "item": "Double-stitched seams for longevity" } },
        { "type": "benefit", "settings": { "item": "30-day complimentary returns" } }
      ]
    }
  ]
}
{% endschema %}`,
  },
  {
    id: 'featured-collection',
    name: 'Featured Collection',
    category: 'Merchandising',
    desc: 'Collection showcase reading live products from mock store collections with money filters and responsive columns.',
    code: `{%- style -%}
  .slp-fc {
    background: {{ section.settings.bg_color }};
    padding: 44px 24px;
    color: #1f2328;
  }
  .slp-fc-wrap {
    max-width: 1140px;
    margin: 0 auto;
  }
  .slp-fc-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px;
    margin-bottom: 24px;
  }
  .slp-fc-head h2 { margin: 0; font-size: 28px; }
  .slp-fc-sub { margin: 4px 0 0; color: #64748b; font-size: 14px; }
  .slp-fc-grid {
    display: grid;
    grid-template-columns: repeat({{ section.settings.columns }}, minmax(0, 1fr));
    gap: 20px;
  }
  .slp-card {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    background: #ffffff;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .slp-card-img {
    position: relative;
    aspect-ratio: 1 / 1;
    background: #f8fafc;
  }
  .slp-card-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .slp-sale-pill {
    position: absolute;
    top: 10px;
    left: 10px;
    background: #e5322d;
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 999px;
  }
  .slp-card-body {
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
  }
  .slp-vendor { font-size: 11.5px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
  .slp-prod-title { margin: 0; font-size: 15px; font-weight: 700; color: #1f2328; }
  .slp-price-row { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; }
  .slp-compare { text-decoration: line-through; color: #94a3b8; font-weight: 500; }
  @media (max-width: 820px) { .slp-fc-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 500px) { .slp-fc-grid { grid-template-columns: 1fr; } }
{%- endstyle -%}

{%- assign active_col = collections[section.settings.collection] | default: collection -%}

<section class="slp-fc">
  <div class="slp-fc-wrap">
    <div class="slp-fc-head">
      <div>
        <h2>{{ section.settings.heading | default: active_col.title }}</h2>
        {% if active_col.description != blank %}
          <p class="slp-fc-sub">{{ active_col.description }}</p>
        {% endif %}
      </div>
      {% if section.settings.show_view_all %}
        <a href="{{ active_col.url | default: routes.collections_url }}" style="color:#e5322d;font-weight:700;font-size:14px;text-decoration:none;">
          View all ({{ active_col.products_count }}) &rarr;
        </a>
      {% endif %}
    </div>

    <div class="slp-fc-grid">
      {% for item in active_col.products limit: section.settings.limit %}
        <article class="slp-card">
          <div class="slp-card-img">
            {% if item.featured_image %}
              <img src="{{ item.featured_image | image_url: width: 600 }}" alt="{{ item.title }}" />
            {% else %}
              {{ 'product-1' | placeholder_svg_tag }}
            {% endif %}
            {% if item.compare_at_price > item.price %}
              <span class="slp-sale-pill">Sale</span>
            {% endif %}
          </div>
          <div class="slp-card-body">
            {% if section.settings.show_vendor %}
              <span class="slp-vendor">{{ item.vendor }}</span>
            {% endif %}
            <h3 class="slp-prod-title">{{ item.title }}</h3>
            <div class="slp-price-row">
              <span>{{ item.price | money }}</span>
              {% if item.compare_at_price > item.price %}
                <span class="slp-compare">{{ item.compare_at_price | money }}</span>
              {% endif %}
            </div>
          </div>
        </article>
      {% endfor %}
    </div>
  </div>
</section>

{% schema %}
{
  "name": "Featured Collection",
  "settings": [
    {
      "type": "text",
      "id": "heading",
      "label": "Heading",
      "default": "Featured Collection"
    },
    {
      "type": "collection",
      "id": "collection",
      "label": "Collection",
      "default": "featured"
    },
    {
      "type": "range",
      "id": "columns",
      "label": "Desktop columns",
      "min": 2,
      "max": 4,
      "step": 1,
      "default": 4
    },
    {
      "type": "range",
      "id": "limit",
      "label": "Products to show",
      "min": 2,
      "max": 6,
      "step": 1,
      "default": 4
    },
    {
      "type": "checkbox",
      "id": "show_vendor",
      "label": "Show product vendor",
      "default": true
    },
    {
      "type": "checkbox",
      "id": "show_view_all",
      "label": "Show 'View all' link",
      "default": true
    },
    {
      "type": "color",
      "id": "bg_color",
      "label": "Section background",
      "default": "#ffffff"
    }
  ],
  "presets": [
    {
      "name": "Featured Collection"
    }
  ]
}
{% endschema %}`,
  },
  {
    id: 'product-grid',
    name: 'Product Grid',
    category: 'Merchandising',
    desc: 'Interactive product catalog grid with collection filtering and currency display.',
    code: `{%- style -%}
  .slp-pg { padding: 40px 24px; background: #f8fafc; color: #1f2328; }
  .slp-pg-inner { max-width: 1140px; margin: 0 auto; }
  .slp-pg-grid {
    display: grid;
    grid-template-columns: repeat({{ section.settings.grid_columns }}, minmax(0, 1fr));
    gap: 18px;
  }
  .slp-pg-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .slp-pg-thumb { aspect-ratio: 1 / 1; border-radius: 8px; overflow: hidden; }
  .slp-pg-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .slp-pg-add {
    border: none;
    border-radius: 6px;
    padding: 9px 12px;
    font-weight: 700;
    font-size: 13px;
    cursor: pointer;
    background: {{ section.settings.btn_color }};
    color: #ffffff;
  }
  .slp-pg-add[disabled] { opacity: 0.45; cursor: not-allowed; }
  @media (max-width: 720px) { .slp-pg-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 460px) { .slp-pg-grid { grid-template-columns: 1fr; } }
{%- endstyle -%}

{%- assign target_col = collections[section.settings.collection] | default: collections.all -%}

<section class="slp-pg" data-product-grid>
  <div class="slp-pg-inner">
    <h2 style="margin:0 0 18px">{{ section.settings.title }}</h2>
    <div class="slp-pg-grid">
      {% for item in target_col.products limit: section.settings.max_items %}
        <div class="slp-pg-card">
          <div class="slp-pg-thumb">
            <img src="{{ item.featured_image | image_url: width: 500 }}" alt="{{ item.title }}" />
          </div>
          <div style="font-weight:700;font-size:15px">{{ item.title }}</div>
          <div style="font-size:13px;color:#475569">
            {{ item.price | money_with_currency }}
          </div>
          <button
            type="button"
            class="slp-pg-add"
            data-add-btn
            {% unless item.available %}disabled{% endunless %}
          >
            {% if item.available %}Add to Bag{% else %}Sold Out{% endif %}
          </button>
        </div>
      {% endfor %}
    </div>
  </div>
</section>

{% javascript %}
  document.querySelectorAll('[data-add-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const original = btn.textContent;
      btn.textContent = 'Added!';
      setTimeout(() => { btn.textContent = original; }, 1000);
    });
  });
{% endjavascript %}

{% schema %}
{
  "name": "Product Grid",
  "settings": [
    {
      "type": "text",
      "id": "title",
      "label": "Heading",
      "default": "Shop All Essentials"
    },
    {
      "type": "collection",
      "id": "collection",
      "label": "Collection",
      "default": "all"
    },
    {
      "type": "range",
      "id": "grid_columns",
      "label": "Columns",
      "min": 2,
      "max": 4,
      "step": 1,
      "default": 3
    },
    {
      "type": "range",
      "id": "max_items",
      "label": "Max products",
      "min": 2,
      "max": 6,
      "step": 1,
      "default": 6
    },
    {
      "type": "color",
      "id": "btn_color",
      "label": "Button color",
      "default": "#33333b"
    }
  ],
  "presets": [
    {
      "name": "Product Grid"
    }
  ]
}
{% endschema %}`,
  },
  {
    id: 'testimonials',
    name: 'Testimonials',
    category: 'Social Proof',
    desc: 'Customer review blocks with star ratings, author metadata, and block reordering support.',
    code: `{%- style -%}
  .slp-rev { background: {{ section.settings.bg_color }}; padding: 48px 24px; color: #1f2328; }
  .slp-rev-inner { max-width: 1120px; margin: 0 auto; }
  .slp-rev-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 18px;
    margin-top: 24px;
  }
  .slp-rev-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .slp-stars { color: {{ section.settings.star_color }}; font-size: 16px; letter-spacing: 2px; }
  .slp-quote { margin: 0; font-size: 14.5px; line-height: 1.6; color: #334155; flex: 1; }
  .slp-author { font-weight: 700; font-size: 13.5px; }
  .slp-role { font-size: 12px; color: #64748b; }
  @media (max-width: 800px) { .slp-rev-grid { grid-template-columns: 1fr; } }
{%- endstyle -%}

<section class="slp-rev">
  <div class="slp-rev-inner">
    <h2 style="margin:0;text-align:center">{{ section.settings.heading }}</h2>
    <div class="slp-rev-grid">
      {% for block in section.blocks %}
        <article class="slp-rev-card" {{ block.shopify_attributes }}>
          <div class="slp-stars" aria-label="{{ block.settings.rating }} out of 5 stars">
            {% for i in (1..block.settings.rating) %}&#9733;{% endfor %}
          </div>
          <p class="slp-quote">&ldquo;{{ block.settings.quote }}&rdquo;</p>
          <div>
            <div class="slp-author">{{ block.settings.author }}</div>
            <div class="slp-role">{{ block.settings.badge }}</div>
          </div>
        </article>
      {% endfor %}
    </div>
  </div>
</section>

{% schema %}
{
  "name": "Testimonials",
  "max_blocks": 6,
  "settings": [
    {
      "type": "text",
      "id": "heading",
      "label": "Heading",
      "default": "Trusted by 4,000+ Customers"
    },
    {
      "type": "color",
      "id": "bg_color",
      "label": "Section background",
      "default": "#f5f5fa"
    },
    {
      "type": "color",
      "id": "star_color",
      "label": "Star color",
      "default": "#f59e0b"
    }
  ],
  "blocks": [
    {
      "type": "testimonial",
      "name": "Review",
      "settings": [
        {
          "type": "range",
          "id": "rating",
          "label": "Stars",
          "min": 1,
          "max": 5,
          "step": 1,
          "default": 5
        },
        {
          "type": "textarea",
          "id": "quote",
          "label": "Quote",
          "default": "The merino overshirt immediately became my daily uniform. Zero wrinkling on trips."
        },
        {
          "type": "text",
          "id": "author",
          "label": "Author",
          "default": "Maya Lin"
        },
        {
          "type": "text",
          "id": "badge",
          "label": "Badge / Location",
          "default": "Verified Buyer"
        }
      ]
    }
  ],
  "presets": [
    {
      "name": "Testimonials",
      "blocks": [
        {
          "type": "testimonial",
          "settings": {
            "rating": 5,
            "quote": "Exceptional build quality on the stoneware kettle. Heats quickly and pours smoothly.",
            "author": "Daniel K.",
            "badge": "Verified Buyer"
          }
        },
        {
          "type": "testimonial",
          "settings": {
            "rating": 5,
            "quote": "Fast delivery and packaging felt thoughtful without wasteful plastics.",
            "author": "Elena R.",
            "badge": "Verified Buyer"
          }
        },
        {
          "type": "testimonial",
          "settings": {
            "rating": 5,
            "quote": "Ordered two merino layers for travel — lightweight and warm.",
            "author": "Arjun P.",
            "badge": "Verified Buyer"
          }
        }
      ]
    }
  ]
}
{% endschema %}`,
  },
  {
    id: 'faq-accordion',
    name: 'FAQ Accordion',
    category: 'Support',
    desc: 'Expandable FAQ blocks powered by isolated section JavaScript inside the sandboxed iframe.',
    code: `{%- style -%}
  .slp-faq { padding: 48px 24px; background: {{ section.settings.bg_color }}; color: #1f2328; }
  .slp-faq-inner { max-width: 780px; margin: 0 auto; }
  .slp-faq-list { margin-top: 24px; display: flex; flex-direction: column; gap: 10px; }
  .slp-faq-item { border: 1px solid #e2e8f0; border-radius: 10px; background: #ffffff; overflow: hidden; }
  .slp-faq-btn {
    width: 100%;
    text-align: left;
    padding: 15px 18px;
    border: none;
    background: transparent;
    font-size: 15px;
    font-weight: 700;
    color: #1f2328;
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .slp-faq-answer {
    padding: 0 18px 16px;
    color: #475569;
    font-size: 14px;
    line-height: 1.6;
    display: none;
  }
  .slp-faq-item.is-open .slp-faq-answer { display: block; }
  .slp-faq-icon { color: #e5322d; font-size: 18px; font-weight: 700; }
{%- endstyle -%}

<section class="slp-faq" data-faq-root data-single="{{ section.settings.single_open }}">
  <div class="slp-faq-inner">
    <h2 style="margin:0;text-align:center">{{ section.settings.heading }}</h2>
    <div class="slp-faq-list">
      {% for block in section.blocks %}
        <div class="slp-faq-item {% if forloop.first and section.settings.open_first %}is-open{% endif %}" {{ block.shopify_attributes }}>
          <button type="button" class="slp-faq-btn" data-faq-trigger>
            <span>{{ block.settings.question }}</span>
            <span class="slp-faq-icon">{% if forloop.first and section.settings.open_first %}-{% else %}+{% endif %}</span>
          </button>
          <div class="slp-faq-answer">{{ block.settings.answer }}</div>
        </div>
      {% endfor %}
    </div>
  </div>
</section>

{% javascript %}
  const root = document.querySelector('[data-faq-root]');
  if (root) {
    const single = root.getAttribute('data-single') === 'true';
    const items = Array.from(root.querySelectorAll('.slp-faq-item'));
    items.forEach((item) => {
      const btn = item.querySelector('[data-faq-trigger]');
      btn?.addEventListener('click', () => {
        const willOpen = !item.classList.contains('is-open');
        if (single) {
          items.forEach((other) => {
            other.classList.remove('is-open');
            const ic = other.querySelector('.slp-faq-icon');
            if (ic) ic.textContent = '+';
          });
        }
        item.classList.toggle('is-open', willOpen);
        const icon = item.querySelector('.slp-faq-icon');
        if (icon) icon.textContent = willOpen ? '-' : '+';
      });
    });
  }
{% endjavascript %}

{% schema %}
{
  "name": "FAQ Accordion",
  "settings": [
    {
      "type": "text",
      "id": "heading",
      "label": "Heading",
      "default": "Frequently Asked Questions"
    },
    {
      "type": "checkbox",
      "id": "open_first",
      "label": "Expand first item by default",
      "default": true
    },
    {
      "type": "checkbox",
      "id": "single_open",
      "label": "Allow only one open at a time",
      "default": true
    },
    {
      "type": "color",
      "id": "bg_color",
      "label": "Background color",
      "default": "#ffffff"
    }
  ],
  "blocks": [
    {
      "type": "faq",
      "name": "Question",
      "settings": [
        {
          "type": "text",
          "id": "question",
          "label": "Question",
          "default": "How long does shipping take?"
        },
        {
          "type": "richtext",
          "id": "answer",
          "label": "Answer",
          "default": "<p>Orders ship within 1 business day and arrive in 2-5 business days domestically.</p>"
        }
      ]
    }
  ],
  "presets": [
    {
      "name": "FAQ Accordion",
      "blocks": [
        {
          "type": "faq",
          "settings": {
            "question": "How long does shipping take?",
            "answer": "<p>Orders dispatch within 24 hours with complimentary tracked delivery over $90.</p>"
          }
        },
        {
          "type": "faq",
          "settings": {
            "question": "What is your return policy?",
            "answer": "<p>Unused items can be returned or exchanged within 30 days using our prepaid portal.</p>"
          }
        },
        {
          "type": "faq",
          "settings": {
            "question": "Do your stoneware items include a warranty?",
            "answer": "<p>All ceramics and audio gear carry a 2-year manufacturing warranty.</p>"
          }
        }
      ]
    }
  ]
}
{% endschema %}`,
  },
  {
    id: 'slideshow',
    name: 'Slideshow',
    category: 'Hero',
    desc: 'Interactive multi-slide carousel with prev/next arrows and slide dots controlled by section JS.',
    code: `{%- style -%}
  .slp-slider { position: relative; overflow: hidden; background: #1f2328; color: #ffffff; }
  .slp-slide {
    min-height: {{ section.settings.height }}px;
    padding: 48px 28px;
    display: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 12px;
    position: relative;
  }
  .slp-slide.is-active { display: flex; }
  .slp-slide-bg { position: absolute; inset: 0; opacity: 0.45; }
  .slp-slide-bg img, .slp-slide-bg svg { width: 100%; height: 100%; object-fit: cover; display: block; }
  .slp-slide-content { position: relative; z-index: 2; max-width: 620px; }
  .slp-slide-controls {
    position: relative;
    z-index: 3;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 12px;
    background: rgba(0, 0, 0, 0.35);
  }
  .slp-dot {
    width: 10px; height: 10px; border-radius: 999px; border: none;
    background: rgba(255,255,255,0.4); cursor: pointer; padding: 0;
  }
  .slp-dot.is-active { background: #e5322d; width: 24px; }
  .slp-arrow {
    border: 1px solid rgba(255,255,255,0.4);
    background: transparent;
    color: #ffffff;
    border-radius: 6px;
    padding: 4px 10px;
    cursor: pointer;
    font-weight: 700;
  }
{%- endstyle -%}

<section class="slp-slider" data-slideshow>
  {% for block in section.blocks %}
    <div class="slp-slide {% if forloop.first %}is-active{% endif %}" data-slide-panel {{ block.shopify_attributes }}>
      <div class="slp-slide-bg">
        {% if block.settings.image != blank %}
          {{ block.settings.image | image_url: width: 1400 | image_tag }}
        {% else %}
          {{ 'lifestyle-2' | placeholder_svg_tag }}
        {% endif %}
      </div>
      <div class="slp-slide-content">
        <h2 style="margin:0 0 8px;font-size:clamp(26px,4vw,40px)">{{ block.settings.heading }}</h2>
        <p style="margin:0 0 16px;opacity:0.92">{{ block.settings.subheading }}</p>
        {% if block.settings.cta != blank %}
          <a href="{{ block.settings.link | default: '#' }}" style="display:inline-block;padding:10px 22px;border-radius:8px;background:#e5322d;color:#fff;text-decoration:none;font-weight:700">
            {{ block.settings.cta }}
          </a>
        {% endif %}
      </div>
    </div>
  {% endfor %}

  {% if section.blocks.size > 1 %}
    <div class="slp-slide-controls">
      <button type="button" class="slp-arrow" data-prev>&larr;</button>
      {% for block in section.blocks %}
        <button type="button" class="slp-dot {% if forloop.first %}is-active{% endif %}" data-dot="{{ forloop.index0 }}" aria-label="Slide {{ forloop.index }}"></button>
      {% endfor %}
      <button type="button" class="slp-arrow" data-next>&rarr;</button>
    </div>
  {% endif %}
</section>

{% javascript %}
  const slider = document.querySelector('[data-slideshow]');
  if (slider) {
    const panels = Array.from(slider.querySelectorAll('[data-slide-panel]'));
    const dots = Array.from(slider.querySelectorAll('[data-dot]'));
    let current = 0;
    const go = (idx) => {
      if (!panels.length) return;
      current = (idx + panels.length) % panels.length;
      panels.forEach((p, i) => p.classList.toggle('is-active', i === current));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === current));
    };
    slider.querySelector('[data-prev]')?.addEventListener('click', () => go(current - 1));
    slider.querySelector('[data-next]')?.addEventListener('click', () => go(current + 1));
    dots.forEach((d) => d.addEventListener('click', () => go(Number(d.dataset.dot))));
  }
{% endjavascript %}

{% schema %}
{
  "name": "Slideshow",
  "max_blocks": 5,
  "settings": [
    {
      "type": "range",
      "id": "height",
      "label": "Slide height",
      "min": 260,
      "max": 560,
      "step": 20,
      "unit": "px",
      "default": 360
    }
  ],
  "blocks": [
    {
      "type": "slide",
      "name": "Slide",
      "settings": [
        { "type": "image_picker", "id": "image", "label": "Slide image" },
        { "type": "text", "id": "heading", "label": "Heading", "default": "Studio Acoustics Series" },
        { "type": "text", "id": "subheading", "label": "Subheading", "default": "Warm planar clarity engineered for focus." },
        { "type": "text", "id": "cta", "label": "Button label", "default": "Explore Audio" },
        { "type": "url", "id": "link", "label": "Button URL", "default": "/collections/featured" }
      ]
    }
  ],
  "presets": [
    {
      "name": "Slideshow",
      "blocks": [
        {
          "type": "slide",
          "settings": {
            "heading": "Autumn Merino Drop",
            "subheading": "Lightweight thermal outerwear built for movement.",
            "cta": "Shop Outerwear"
          }
        },
        {
          "type": "slide",
          "settings": {
            "heading": "Pour-Over Morning Rituals",
            "subheading": "Hand-glazed stoneware crafted in small runs.",
            "cta": "Shop Homeware"
          }
        }
      ]
    }
  ]
}
{% endschema %}`,
  },
  {
    id: 'multicolumn',
    name: 'Multicolumn Section',
    category: 'Editorial',
    desc: 'Configurable multi-column feature cards with adjustable column count and optional links.',
    code: `{%- style -%}
  .slp-mc { padding: 48px 24px; background: {{ section.settings.bg_color }}; color: #1f2328; }
  .slp-mc-wrap { max-width: 1120px; margin: 0 auto; }
  .slp-mc-grid {
    display: grid;
    grid-template-columns: repeat({{ section.settings.columns }}, minmax(0, 1fr));
    gap: 20px;
    margin-top: 24px;
  }
  .slp-mc-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  @media (max-width: 780px) { .slp-mc-grid { grid-template-columns: 1fr; } }
{%- endstyle -%}

<section class="slp-mc">
  <div class="slp-mc-wrap">
    <h2 style="margin:0;text-align:center">{{ section.settings.title }}</h2>
    <div class="slp-mc-grid">
      {% for block in section.blocks %}
        <div class="slp-mc-card" {{ block.shopify_attributes }}>
          <h3 style="margin:0;font-size:17px">{{ block.settings.title }}</h3>
          <div style="font-size:14px;color:#475569;line-height:1.55">{{ block.settings.text }}</div>
          {% if block.settings.link_label != blank %}
            <a href="{{ block.settings.link | default: '#' }}" style="color:#e5322d;font-weight:700;font-size:13.5px;text-decoration:none;margin-top:auto">
              {{ block.settings.link_label }} &rarr;
            </a>
          {% endif %}
        </div>
      {% endfor %}
    </div>
  </div>
</section>

{% schema %}
{
  "name": "Multicolumn",
  "settings": [
    {
      "type": "text",
      "id": "title",
      "label": "Heading",
      "default": "Why Customers Choose Us"
    },
    {
      "type": "range",
      "id": "columns",
      "label": "Columns",
      "min": 2,
      "max": 4,
      "step": 1,
      "default": 3
    },
    {
      "type": "color",
      "id": "bg_color",
      "label": "Background color",
      "default": "#f5f5fa"
    }
  ],
  "blocks": [
    {
      "type": "column",
      "name": "Column",
      "settings": [
        { "type": "text", "id": "title", "label": "Title", "default": "Carbon Neutral Delivery" },
        { "type": "richtext", "id": "text", "label": "Description", "default": "<p>Every parcel is offset at zero extra cost to you.</p>" },
        { "type": "text", "id": "link_label", "label": "Link label", "default": "Learn more" },
        { "type": "url", "id": "link", "label": "Link", "default": "#" }
      ]
    }
  ],
  "presets": [
    {
      "name": "Multicolumn",
      "blocks": [
        { "type": "column", "settings": { "title": "2-Year Warranty", "text": "<p>Free replacement on hardware and craft defects.</p>" } },
        { "type": "column", "settings": { "title": "Express Dispatch", "text": "<p>Same-day fulfillment on orders before 2 PM.</p>" } },
        { "type": "column", "settings": { "title": "30-Day Trial", "text": "<p>Test at home with hassle-free return labels.</p>" } }
      ]
    }
  ]
}
{% endschema %}`,
  },
  {
    id: 'newsletter',
    name: 'Newsletter Section',
    category: 'Marketing',
    desc: 'Customer email signup form using Shopify {% form "customer" %} tag simulation.',
    code: `{%- style -%}
  .slp-nl {
    padding: 52px 24px;
    background: {{ section.settings.bg_color }};
    color: {{ section.settings.text_color }};
    text-align: center;
  }
  .slp-nl-box { max-width: 560px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
  .slp-nl-form { display: flex; gap: 8px; margin-top: 8px; }
  .slp-nl-input {
    flex: 1; height: 44px; padding: 0 14px; border-radius: 8px;
    border: 1px solid #cbd5e1; font-size: 14px;
  }
  .slp-nl-btn {
    height: 44px; padding: 0 22px; border: none; border-radius: 8px;
    background: {{ section.settings.btn_color }}; color: #ffffff;
    font-weight: 700; cursor: pointer; font-size: 14px;
  }
  @media (max-width: 520px) { .slp-nl-form { flex-direction: column; } }
{%- endstyle -%}

<section class="slp-nl">
  <div class="slp-nl-box">
    <h2 style="margin:0;font-size:28px">{{ section.settings.heading }}</h2>
    <div style="opacity:0.85;font-size:15px">{{ section.settings.subtext }}</div>

    {% form 'customer' %}
      <div class="slp-nl-form">
        <input
          type="email"
          name="contact[email]"
          class="slp-nl-input"
          placeholder="{{ section.settings.placeholder }}"
          required
        />
        <button type="submit" class="slp-nl-btn">{{ section.settings.button_label }}</button>
      </div>
    {% endform %}
  </div>
</section>

{% schema %}
{
  "name": "Newsletter",
  "settings": [
    { "type": "text", "id": "heading", "label": "Heading", "default": "Get Early Drop Access" },
    { "type": "richtext", "id": "subtext", "label": "Subheading", "default": "<p>Join subscribers for restock alerts and studio notes. Unsubscribe anytime.</p>" },
    { "type": "text", "id": "placeholder", "label": "Email placeholder", "default": "you@example.com" },
    { "type": "text", "id": "button_label", "label": "Button text", "default": "Subscribe" },
    { "type": "color", "id": "bg_color", "label": "Background color", "default": "#f5f5fa" },
    { "type": "color", "id": "text_color", "label": "Text color", "default": "#1f2328" },
    { "type": "color", "id": "btn_color", "label": "Button color", "default": "#e5322d" }
  ],
  "presets": [
    { "name": "Newsletter" }
  ]
}
{% endschema %}`,
  },
  {
    id: 'promo-banner',
    name: 'Custom Promotional Banner',
    category: 'Marketing',
    desc: 'Promotional campaign banner with interactive discount code copy button and color customization.',
    code: `{%- style -%}
  .slp-promo {
    padding: 36px 24px;
    background: linear-gradient(135deg, {{ section.settings.bg_start }}, {{ section.settings.bg_end }});
    color: #ffffff;
  }
  .slp-promo-inner {
    max-width: 1080px;
    margin: 0 auto;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
  }
  .slp-code-box {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 8px 14px;
    border: 1.5px dashed rgba(255,255,255,0.65);
    border-radius: 8px;
    background: rgba(255,255,255,0.1);
  }
  .slp-copy-code {
    border: none;
    background: #ffffff;
    color: #1f2328;
    border-radius: 6px;
    padding: 6px 12px;
    font-weight: 700;
    font-size: 12.5px;
    cursor: pointer;
  }
{%- endstyle -%}

<section class="slp-promo" data-promo>
  <div class="slp-promo-inner">
    <div style="max-width:560px">
      <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;opacity:0.85">
        {{ section.settings.tag }}
      </div>
      <h2 style="margin:6px 0 8px;font-size:28px">{{ section.settings.heading }}</h2>
      <p style="margin:0;opacity:0.9;font-size:15px">{{ section.settings.details }}</p>
    </div>

    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px">
      {% if section.settings.code != blank %}
        <div class="slp-code-box">
          <strong style="letter-spacing:0.08em">{{ section.settings.code }}</strong>
          <button type="button" class="slp-copy-code" data-copy-promo="{{ section.settings.code }}">
            Copy Code
          </button>
        </div>
      {% endif %}
      <a href="{{ section.settings.cta_link | default: '#' }}" style="padding:11px 20px;border-radius:8px;background:#ffffff;color:#1f2328;text-decoration:none;font-weight:700;font-size:14px">
        {{ section.settings.cta_label }}
      </a>
    </div>
  </div>
</section>

{% javascript %}
  const btn = document.querySelector('[data-copy-promo]');
  if (btn) {
    btn.addEventListener('click', async () => {
      const code = btn.getAttribute('data-copy-promo') || '';
      try {
        await navigator.clipboard.writeText(code);
        btn.textContent = 'Copied!';
      } catch {
        btn.textContent = code;
      }
      setTimeout(() => { btn.textContent = 'Copy Code'; }, 1400);
    });
  }
{% endjavascript %}

{% schema %}
{
  "name": "Promotional Banner",
  "settings": [
    { "type": "text", "id": "tag", "label": "Promo tag", "default": "Weekend Offer" },
    { "type": "text", "id": "heading", "label": "Heading", "default": "Take 20% Off Studio Bundles" },
    { "type": "textarea", "id": "details", "label": "Details", "default": "Applies automatically when pairing any outerwear item with homeware or accessories." },
    { "type": "text", "id": "code", "label": "Discount code", "default": "BUNDLE20" },
    { "type": "text", "id": "cta_label", "label": "Button label", "default": "Build Your Bundle" },
    { "type": "url", "id": "cta_link", "label": "Button link", "default": "/collections/featured" },
    { "type": "color", "id": "bg_start", "label": "Gradient start", "default": "#33333b" },
    { "type": "color", "id": "bg_end", "label": "Gradient end", "default": "#e5322d" }
  ],
  "presets": [
    { "name": "Promotional Banner" }
  ]
}
{% endschema %}`,
  },
];
