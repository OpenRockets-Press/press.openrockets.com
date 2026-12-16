import { useEffect, useState } from "react";
import { ImageWithShimmer } from "@/components/ui/ImageWithShimmer";

const SLIDE_INTERVAL_MS = 20_000;

const SLIDES = [
  {
    src: "/brand/static/wp-content/slide0.png",
    alt: "Open Rockets Press feature banner new",
  },
  {
    src: "/brand/static/wp-content/slide1.png?v=3",
    alt: "Open Rockets Press feature banner 0",
  },
  {
    src: "/brand/static/wp-content/New Project (3).png",
    alt: "Open Rockets Press feature banner 1",
  },
  {
    src: "/brand/static/wp-content/paperforwater.png",
    alt: "Paper for Water feature banner",
  },
  {
    src: "/brand/static/wp-content/New Project (10).png",
    alt: "Open Rockets Press feature banner 2",
  },
  {
    src: "/brand/static/wp-content/New Project (5).png",
    alt: "Open Rockets Press feature banner 2",
  },
  {
    src: "/brand/static/wp-content/New Project (6).png",
    alt: "Open Rockets Press feature banner 3",
  },
  {
    src: "/brand/static/wp-content/New Project (7).png",
    alt: "Open Rockets Press feature banner 4",
  },
  {
    src: "/brand/static/wp-content/New Project (8).png",
    alt: "Open Rockets Press feature banner 5",
  },
  {
    src: "/brand/static/wp-content/New Project (9).png",
    alt: "Open Rockets Press feature banner 6",
  },
] as const;

export function HomeBanner() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!isPlaying || SLIDES.length < 2) return;

    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % SLIDES.length);
    }, SLIDE_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying]);

  const trackClassName = `home-banner-track home-banner-track-${activeSlide}`;

  return (
    <section className="home-banner" data-testid="home-banner" aria-label="Featured stories carousel">
      <div className="home-banner-shell">
        <div className="home-banner-frame">
          <div className={trackClassName}>
            {SLIDES.map((slide, slideIndex) => (
              <article
                key={slide.src}
                className={`home-banner-slide${slideIndex === activeSlide ? " is-active" : ""}`}
              >
                <ImageWithShimmer
                  className="home-banner-image"
                  src={slide.src}
                  alt={slide.alt}
                  loading={slideIndex === activeSlide ? "eager" : "lazy"}
                  decoding="async"
                />
              </article>
            ))}
          </div>

          <div className="home-banner-indicators">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`home-banner-indicator ${i === activeSlide ? 'active' : ''}`}
                onClick={() => {
                  setActiveSlide(i);
                  setIsPlaying(false);
                }}
                aria-label={`Go to slide ${i + 1} of ${SLIDES.length}`}
              />
            ))}
          </div>

          <button
            type="button"
            className="home-banner-toggle"
            aria-label={isPlaying ? "Pause banner carousel" : "Play banner carousel"}
            onClick={() => setIsPlaying((value) => !value)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
              {isPlaying ? <><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></> : <path d="M7 4.5v15l13-7.5z"/>}
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}