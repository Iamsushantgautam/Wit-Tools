/**
 * Builds an ordered list of media slides for a Shopify section.
 * Order: primary image (1st), video demo if present (2nd), remaining images (3rd+).
 */
export function buildSectionMediaSlides(section) {
  if (!section) return [];

  const rawImages = [
    section.thumbnail,
    ...(Array.isArray(section.images) ? section.images : []),
  ].filter(Boolean);

  const uniqueImages = Array.from(new Set(rawImages));
  const slides = [];

  if (uniqueImages[0]) {
    slides.push({
      id: 'img-0',
      type: 'image',
      src: uniqueImages[0],
      alt: `${section.title} preview`,
      label: 'Preview',
    });
  }

  if (section.video) {
    slides.push({
      id: 'video-1',
      type: 'video',
      src: section.video,
      poster: uniqueImages[0] || undefined,
      alt: `${section.title} video demo`,
      label: 'Video Demo',
    });
  }

  uniqueImages.slice(1).forEach((src, index) => {
    slides.push({
      id: `img-${index + 2}`,
      type: 'image',
      src,
      alt: `${section.title} preview ${index + 2}`,
      label: `Preview ${index + 2}`,
    });
  });

  return slides;
}
