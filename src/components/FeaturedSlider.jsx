import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCardDescription, shortCategoryLabel } from '../utils/formatItem.js';

const CATEGORY_ACCENTS = {
  Sculpture: 'var(--accent)',
  Vessels: 'var(--accent)',
  'Jewellery & Coins': 'var(--accent)',
  Weapons: 'var(--accent)',
  Textiles: 'var(--accent)',
  Other: 'var(--accent)',
};

const ORDER = [
  'Sculpture',
  'Vessels',
  'Jewellery & Coins',
  'Weapons',
  'Textiles',
  'Other',
];

export default function FeaturedSlider({ items, onSelectItem }) {
  const slides = useMemo(() => {
    const byCat = new Map();
    for (const item of items) {
      const cat = shortCategoryLabel(item.type);
      if (!byCat.has(cat) && item.image) {
        byCat.set(cat, item);
      }
    }
    return ORDER.filter((cat) => byCat.has(cat)).map((cat) => ({
      category: cat,
      accent: CATEGORY_ACCENTS[cat] || 'var(--accent)',
      item: byCat.get(cat),
    }));
  }, [items]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || paused) return undefined;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return undefined;

    const timer = setInterval(() => {
      setActiveIndex((idx) => (idx + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  if (slides.length === 0) return null;

  const current = slides[activeIndex % slides.length];
  const { item, accent, category } = current;

  const goPrev = () => setActiveIndex((idx) => (idx - 1 + slides.length) % slides.length);
  const goNext = () => setActiveIndex((idx) => (idx + 1) % slides.length);

  return (
    <section
      className="featured-section"
      aria-label="Featured objects by category"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="section-header">
        <h2 className="section-title">Featured Objects</h2>
        <span className="section-meta">
          One highlight from each category · {activeIndex + 1} of {slides.length}
        </span>
      </div>

      <div
        className="featured-banner"
        style={{ '--banner-accent': accent }}
      >
        <div className="featured-media">
          <img
            src={item.image}
            alt={item.name}
            className="featured-image"
          />
        </div>

        <div className="featured-content">
          <div className="featured-meta">
            <span className="featured-pill">
              {category.toUpperCase()} · {item.country.toUpperCase()}
            </span>
            <span className="featured-period">{item.period}</span>
          </div>

          <h3 className="featured-title">{item.name}</h3>

          <p className="featured-description">{getCardDescription(item)}</p>

          <p className="featured-museum">{item.museum}</p>

          <div className="featured-actions">
            <button
              type="button"
              className="featured-btn-primary"
              onClick={() => onSelectItem(item)}
            >
              Quick view <span aria-hidden="true">↗</span>
            </button>
            <Link
              to={`/item/${encodeURIComponent(item.id)}`}
              className="featured-btn-secondary"
            >
              Open full page
            </Link>
          </div>
        </div>

        <button
          type="button"
          className="featured-arrow featured-arrow-prev"
          onClick={goPrev}
          aria-label="Previous featured object"
        >
          ‹
        </button>
        <button
          type="button"
          className="featured-arrow featured-arrow-next"
          onClick={goNext}
          aria-label="Next featured object"
        >
          ›
        </button>
      </div>

      <div className="featured-dots" role="tablist" aria-label="Choose featured category">
        {slides.map((slide, idx) => (
          <button
            key={slide.category}
            type="button"
            role="tab"
            aria-selected={idx === activeIndex}
            className={`featured-dot ${idx === activeIndex ? 'is-active' : ''}`}
            style={{ '--dot-accent': slide.accent }}
            onClick={() => setActiveIndex(idx)}
            aria-label={`Show ${slide.category}`}
            title={slide.category}
          />
        ))}
      </div>
    </section>
  );
}
