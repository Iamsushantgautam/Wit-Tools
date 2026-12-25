import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Play } from 'lucide-react';
import { buildSectionMediaSlides } from '../../utils/sectionMedia';

/**
 * Displays section preview images and demo video in a unified carousel.
 * Slide order is always: primary image (1st), video demo (2nd if present), extra images (3rd+).
 */
export default function SectionMediaCarousel({ section }) {
  const slides = useMemo(() => buildSectionMediaSlides(section), [section]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedSrcs, setFailedSrcs] = useState({});
  const videoRef = useRef(null);
  const touchStartX = useRef(null);

  const safeIndex = slides.length > 0 ? Math.min(activeIndex, slides.length - 1) : 0;
  const activeSlide = slides[safeIndex];
  const hasMultiple = slides.length > 1;

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    videoEl.muted = true;
    if (activeSlide?.type === 'video') {
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    } else {
      videoEl.pause();
    }
  }, [activeSlide, safeIndex]);

  if (slides.length === 0) return null;

  const goTo = (nextIndex) => {
    if (!hasMultiple) return;
    setActiveIndex((nextIndex + slides.length) % slides.length);
  };

  const handleKeyDown = (e) => {
    if (!hasMultiple) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(safeIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(safeIndex + 1);
    }
  };

  const handleTouchStart = (e) => {
    if (!hasMultiple || e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (!hasMultiple || touchStartX.current === null || e.changedTouches.length === 0) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) < 36) return;
    goTo(deltaX < 0 ? safeIndex + 1 : safeIndex - 1);
  };

  const handleImageError = (src) => {
    setFailedSrcs((prev) => ({ ...prev, [src]: true }));
  };

  return (
    <div
      className="ss-carousel is-details"
      role={hasMultiple ? 'region' : undefined}
      aria-roledescription={hasMultiple ? 'carousel' : undefined}
      aria-label={`${section.title} media preview`}
      tabIndex={hasMultiple ? 0 : undefined}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="ss-dp-pill-top">
        {hasMultiple
          ? `${activeSlide?.type === 'video' ? 'Video Demo' : 'Preview'} · ${safeIndex + 1} of ${slides.length}`
          : 'Preview · What you\u2019ll build'}
      </div>

      <div className="ss-dp-frame ss-carousel-viewport">
        <div
          className="ss-carousel-track"
          style={{ transform: `translate3d(-${safeIndex * 100}%, 0, 0)` }}
        >
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              className={`ss-carousel-slide ${idx === safeIndex ? 'is-active' : ''} ${
                slide.type === 'video' ? 'is-video' : ''
              }`}
              aria-hidden={idx !== safeIndex}
            >
              {slide.type === 'video' ? (
                <video
                  ref={videoRef}
                  src={slide.src}
                  poster={slide.poster}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  disablePictureInPicture
                  aria-label={slide.alt}
                />
              ) : failedSrcs[slide.src] ? (
                <div className="ss-card-img-fallback" aria-hidden="true">
                  <ImageOff size={32} />
                  <span>{section.title}</span>
                </div>
              ) : (
                <img
                  src={slide.src}
                  alt={slide.alt}
                  loading="eager"
                  decoding="async"
                  width={1280}
                  height={720}
                  onError={() => handleImageError(slide.src)}
                />
              )}
            </div>
          ))}
        </div>

        {hasMultiple && (
          <>
            <button
              type="button"
              className="ss-carousel-arrow is-prev"
              onClick={() => goTo(safeIndex - 1)}
              aria-label="Previous slide"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="ss-carousel-arrow is-next"
              onClick={() => goTo(safeIndex + 1)}
              aria-label="Next slide"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {hasMultiple && (
        <div className="ss-carousel-dots" role="tablist" aria-label="Slide navigation">
          {slides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={idx === safeIndex}
              aria-label={`Go to ${slide.label} (slide ${idx + 1})`}
              className={`ss-carousel-dot ${idx === safeIndex ? 'is-active' : ''} ${
                slide.type === 'video' ? 'is-video-dot' : ''
              }`}
              onClick={() => goTo(idx)}
            >
              {slide.type === 'video' && <Play size={9} fill="currentColor" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
