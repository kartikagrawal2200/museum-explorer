import { shortCategoryLabel, getCardDescription } from '../utils/formatItem.js';

export default function ItemCard({ item, onSelect }) {
  const label = `${shortCategoryLabel(item.type).toUpperCase()} · ${item.country.toUpperCase()}`;
  const description = getCardDescription(item);

  return (
    <button
      type="button"
      className="object-card"
      onClick={() => onSelect?.(item)}
      aria-label={`View quick facts for ${item.name}`}
    >
      <div className="card-image-wrap">
        <img
          src={item.image}
          alt={item.name}
          className="card-image"
          loading="lazy"
        />
      </div>
      <div className="card-body">
        <div className="card-meta">
          <span className="card-label">{label}</span>
          <span className="card-period">{item.period}</span>
        </div>

        <h3 className="card-title">{item.name}</h3>

        <p className="card-description">{description}</p>

        <p className="card-museum">{item.museum}</p>

        <span className="card-link">
          Explore this object <span aria-hidden="true">↗</span>
        </span>
      </div>
    </button>
  );
}
