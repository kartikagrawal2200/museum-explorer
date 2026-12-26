import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { RevealOnScroll } from './RevealOnScroll.jsx';
import { getCardDescription, shortCategoryLabel } from '../utils/formatItem.js';

const ORDER = [
  'Sculpture',
  'Vessels',
  'Jewellery & Coins',
  'Weapons',
  'Textiles',
  'Other',
];

export default function StoryFeaturedChapters({ items, onSelectItem }) {
  const featured = useMemo(() => {
    const picked = new Map();
    for (const item of items) {
      if (!item.image) continue;
      const cat = shortCategoryLabel(item.type);
      if (!picked.has(cat)) {
        picked.set(cat, item);
      } else {
        // Prefer an object that has a real museum/Wikipedia description
        const current = picked.get(cat);
        const curHasDesc = current.history && current.history !== 'Not recorded';
        const nextHasDesc = item.history && item.history !== 'Not recorded';
        if (!curHasDesc && nextHasDesc) {
          picked.set(cat, item);
        }
      }
    }
    return ORDER.filter((cat) => picked.has(cat)).map((cat) => ({
      category: cat,
      item: picked.get(cat),
    }));
  }, [items]);

  return (
    <section id="chapter-featured" className="story-featured-wrap" aria-labelledby="featured-story-heading">
      <div className="story-inner story-featured-intro">
        <RevealOnScroll>
          <p className="story-eyebrow">CHAPTER 04 · ONE FROM EACH CATEGORY</p>
          <h2 id="featured-story-heading" className="story-display-heading">
            Six ways humans shaped the material world
          </h2>
        </RevealOnScroll>
      </div>

      {featured.map(({ category, item }, idx) => (
        <article
          key={category}
          className={`story-fullscreen-feature ${idx % 2 === 1 ? 'is-alt' : ''}`}
        >
          <div className="story-feature-media">
            <div className="story-feature-frame">
              <img
                src={item.image}
                alt={item.name}
                className="story-feature-img"
                loading="lazy"
              />
            </div>
          </div>

          <RevealOnScroll className="story-feature-content">
            <span className="story-eyebrow">
              {String(idx + 1).padStart(2, '0')} / {String(featured.length).padStart(2, '0')} ·{' '}
              {category.toUpperCase()}
            </span>
            <h3 className="story-feature-title">{item.name}</h3>
            <p className="story-feature-meta">
              {item.country} · {item.period} · {item.museum}
            </p>
            <p className="story-feature-desc">{getCardDescription(item)}</p>
            <div className="story-feature-actions">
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
          </RevealOnScroll>
        </article>
      ))}
    </section>
  );
}
