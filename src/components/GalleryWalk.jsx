import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getCardDescription,
  getCardImageUrl,
  getLargeImageUrl,
  handleImageFallback,
  shortCategoryLabel,
} from '../utils/formatItem.js';

const ORDER = [
  'Sculpture',
  'Vessels',
  'Jewellery & Coins',
  'Weapons',
  'Textiles',
  'Other',
];

export default function GalleryWalk({ items, onSelectItem }) {
  const sectionRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const slides = useMemo(() => {
    const picked = new Map();
    for (const item of items) {
      if (!item.image) continue;
      const cat = shortCategoryLabel(item.type);
      if (!picked.has(cat)) {
        picked.set(cat, item);
      } else {
        const cur = picked.get(cat);
        const curHas = cur.history && cur.history !== 'Not recorded';
        const nxtHas = item.history && item.history !== 'Not recorded';
        if (!curHas && nxtHas) picked.set(cat, item);
      }
    }
    return ORDER.filter((cat) => picked.has(cat)).map((cat) => ({
      category: cat,
      item: picked.get(cat),
    }));
  }, [items]);

  useEffect(() => {
    if (slides.length <= 1 || !sectionRef.current || window.innerWidth < 901) return undefined;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return undefined;

    let mm;
    let cancelled = false;

    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (cancelled || !sectionRef.current) return;
        gsap.registerPlugin(ScrollTrigger);
        mm = gsap.matchMedia();

        mm.add('(min-width: 901px)', () => {
          const slideNodes = gsap.utils.toArray('.gw-image-slide', sectionRef.current);
          const totalSteps = slides.length - 1;

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top top',
              end: () => `+=${totalSteps * window.innerHeight * 0.85}`,
              pin: true,
              scrub: 0.75,
              anticipatePin: 1,
              onUpdate: (self) => {
                const idx = Math.round(self.progress * totalSteps);
                setActiveIndex(Math.min(totalSteps, Math.max(0, idx)));
              },
            },
          });

          slideNodes.forEach((node, i) => {
            if (i === 0) return;
            const img = node.querySelector('img');
            tl.fromTo(
              node,
              { clipPath: 'inset(100% 0% 0% 0%)', opacity: 1 },
              { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: 1, ease: 'power2.inOut' },
              i - 1
            );
            if (img) {
              tl.fromTo(
                img,
                { scale: 1.09 },
                { scale: 1, duration: 1, ease: 'power2.out' },
                i - 1
              );
            }
          });
        });
      }
    );

    return () => {
      cancelled = true;
      mm?.revert();
    };
  }, [slides.length]);

  if (slides.length === 0) return null;

  const active = slides[activeIndex % slides.length];

  return (
    <section
      id="chapter-gallery-walk"
      ref={sectionRef}
      className="gallery-walk-section"
      aria-label="Gallery walk through six categories"
    >
      <div className="gw-spotlight" aria-hidden="true" />

      <div className="gw-desktop-grid">
        {/* Left pinned spotlight frame with curtain-reveal slides */}
        <div className="gw-stage">
          {slides.map(({ category, item }, idx) => (
            <div
              key={item.id}
              className="gw-image-slide"
              style={{
                zIndex: idx + 1,
                clipPath: idx === 0 ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)',
              }}
            >
              <img
                src={getLargeImageUrl(item)}
                alt={`${item.name} (${category})`}
                className="gw-image"
                loading="lazy"
                decoding="async"
                onError={(e) => handleImageFallback(e, item.image)}
              />
            </div>
          ))}
        </div>

        {/* Right synchronized editorial caption */}
        <div className="gw-details" key={active.item.id}>
          <span className="story-eyebrow gw-eyebrow">
            GALLERY WALK · {String(activeIndex + 1).padStart(2, '0')} /{' '}
            {String(slides.length).padStart(2, '0')}
          </span>
          <p className="gw-category">{active.category.toUpperCase()}</p>
          <h2 className="gw-title">{active.item.name}</h2>
          <p className="gw-meta">
            {active.item.country} · {active.item.period} · {active.item.museum}
          </p>
          <p className="gw-description">{getCardDescription(active.item)}</p>

          <div className="gw-actions">
            <button
              type="button"
              className="story-btn-gold"
              onClick={() => onSelectItem(active.item)}
            >
              Quick view ↗
            </button>
            <Link
              to={`/item/${encodeURIComponent(active.item.id)}`}
              className="story-btn-outline"
            >
              Open full page
            </Link>
          </div>

          <div className="gw-progress-dots" aria-hidden="true">
            {slides.map((s, idx) => (
              <span
                key={s.category}
                className={`gw-dot ${idx === activeIndex ? 'is-active' : ''}`}
              />
            ))}
          </div>
          <p className="gw-scroll-hint">Scroll to walk the gallery ↓</p>
        </div>
      </div>

      {/* Mobile / reduced-motion stacked fallback */}
      <div className="gw-mobile-stack">
        <p className="story-eyebrow">GALLERY WALK · SIX CATEGORIES</p>
        {slides.map(({ category, item }, idx) => (
          <article key={item.id} className="gw-mobile-card">
            <div className="gw-mobile-img-wrap">
              <img
                src={getCardImageUrl(item)}
                alt={item.name}
                className="gw-image"
                loading="lazy"
                decoding="async"
                onError={(e) => handleImageFallback(e, item.image)}
              />
            </div>
            <span className="story-eyebrow">
              {String(idx + 1).padStart(2, '0')} · {category.toUpperCase()}
            </span>
            <h3 className="gw-mobile-title">{item.name}</h3>
            <p className="gw-meta">
              {item.country} · {item.period}
            </p>
            <p className="gw-description">{getCardDescription(item)}</p>
            <div className="gw-actions">
              <button
                type="button"
                className="story-btn-gold"
                onClick={() => onSelectItem(item)}
              >
                Quick view ↗
              </button>
              <Link
                to={`/item/${encodeURIComponent(item.id)}`}
                className="story-btn-outline"
              >
                Open full page
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
