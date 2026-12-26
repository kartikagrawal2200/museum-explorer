import { useMemo } from 'react';
import { shortCategoryLabel } from '../utils/formatItem.js';

const CATEGORY_META = [
  { key: 'Sculpture', accent: '#e08a78', tint: 'rgba(224, 138, 120, 0.14)' },
  { key: 'Vessels', accent: '#4fa39b', tint: 'rgba(79, 163, 155, 0.14)' },
  { key: 'Jewellery & Coins', accent: '#e3a94b', tint: 'rgba(227, 169, 75, 0.14)' },
  { key: 'Weapons', accent: '#7b88d8', tint: 'rgba(123, 136, 216, 0.15)' },
  { key: 'Textiles', accent: '#c97b84', tint: 'rgba(201, 123, 132, 0.14)' },
  { key: 'Other', accent: '#8ca196', tint: 'rgba(140, 161, 150, 0.14)' },
];

export default function CategoryTiles({ items, activeCategory, onSelectCategory }) {
  const tiles = useMemo(() => {
    const counts = new Map();
    const samples = new Map();

    for (const item of items) {
      const cat = shortCategoryLabel(item.type);
      counts.set(cat, (counts.get(cat) || 0) + 1);
      if (!samples.has(cat) && item.image) {
        samples.set(cat, item.image);
      }
    }

    return CATEGORY_META.map((meta) => ({
      ...meta,
      count: counts.get(meta.key) || 0,
      image: samples.get(meta.key) || '',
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
                {tile.image && (
                  <img
                    src={tile.image}
                    alt={tile.key}
                    className="category-tile-img"
                    loading="lazy"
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
