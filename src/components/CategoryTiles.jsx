import { useMemo } from 'react';
import { getCardImageUrl, handleImageFallback, shortCategoryLabel } from '../utils/formatItem.js';

const CATEGORY_META = [
  { key: 'Sculpture', accent: 'var(--accent)', tint: 'rgba(36, 64, 142, 0.06)' },
  { key: 'Vessels', accent: 'var(--accent)', tint: 'rgba(36, 64, 142, 0.06)' },
  { key: 'Jewellery & Coins', accent: 'var(--accent)', tint: 'rgba(36, 64, 142, 0.06)' },
  { key: 'Weapons', accent: 'var(--accent)', tint: 'rgba(36, 64, 142, 0.06)' },
  { key: 'Textiles', accent: 'var(--accent)', tint: 'rgba(36, 64, 142, 0.06)' },
  { key: 'Other', accent: 'var(--accent)', tint: 'rgba(36, 64, 142, 0.06)' },
];

export default function CategoryTiles({ items, activeCategory, onSelectCategory }) {
  const tiles = useMemo(() => {
    const counts = new Map();
    const samples = new Map();

    for (const item of items) {
      const cat = shortCategoryLabel(item.type);
      counts.set(cat, (counts.get(cat) || 0) + 1);
      if (!samples.has(cat) && item.image) {
        samples.set(cat, item);
      }
    }

    return CATEGORY_META.map((meta) => ({
      ...meta,
      count: counts.get(meta.key) || 0,
      sample: samples.get(meta.key) || null,
    }));
  }, [items]);

  return (
    <section className="category-section" aria-labelledby="categories-heading">
      <div className="section-header">
        <h2 id="categories-heading" className="section-title">
          Browse by Category
        </h2>
        <span className="section-meta">
          Choose a category to filter the collection below
        </span>
      </div>

      <div className="category-tiles-grid">
        {tiles.map((tile) => {
          const isActive = activeCategory === tile.key;
          return (
            <button
              key={tile.key}
              type="button"
              className={`category-tile ${isActive ? 'is-active' : ''}`}
              style={{
                '--tile-accent': tile.accent,
                '--tile-tint': tile.tint,
              }}
              onClick={() => onSelectCategory(tile.key)}
            >
              <div className="category-tile-img-wrap">
                {tile.sample && (
                  <img
                    src={getCardImageUrl(tile.sample)}
                    alt={tile.key}
                    className="category-tile-img"
                    width="120"
                    height="90"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => handleImageFallback(e, tile.sample.image)}
                  />
                )}
              </div>
              <div className="category-tile-body">
                <span className="category-tile-title">{tile.key}</span>
                <span className="category-tile-count">
                  {tile.count} {tile.count === 1 ? 'object' : 'objects'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
