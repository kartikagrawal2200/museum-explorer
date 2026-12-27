import {
  formatKeptIn,
  getCardDescription,
  getCardImageUrl,
  handleImageFallback,
  shortCategoryLabel,
} from '../utils/formatItem.js';

function handleCardTilt(event) {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
  const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  el.style.transform = `perspective(900px) rotateX(${(-ny * 4.5).toFixed(2)}deg) rotateY(${(nx * 4.5).toFixed(2)}deg) translateY(-3px)`;
}

function resetCardTilt(event) {
  event.currentTarget.style.transform = '';
}

export default function ItemCard({ item, onSelect }) {
  const label = `${shortCategoryLabel(item.type).toUpperCase()} · ${item.country.toUpperCase()}`;
  const description = getCardDescription(item);

  return (
    <button
      type="button"
      className="object-card tilt-card"
      onClick={() => onSelect?.(item)}
      onPointerMove={handleCardTilt}
      onPointerLeave={resetCardTilt}
      aria-label={`View quick facts for ${item.name}`}
    >
      <div className="card-image-wrap">
        <img
          src={getCardImageUrl(item)}
          alt={item.name}
          className="card-image"
          width="320"
          height="200"
          loading="lazy"
          decoding="async"
          onError={(e) => handleImageFallback(e, item.image)}
        />
      </div>
      <div className="card-body">
        <div className="card-meta">
          <span className="card-label">{label}</span>
          <span className="card-period">{item.period}</span>
        </div>

        <h3 className="card-title">{item.name}</h3>

        <p className="card-description">{description}</p>

        <div className="card-origin-lines">
          <p className="card-origin-line">
            <strong>Made in:</strong> {item.country}
          </p>
          <p className="card-origin-line">
            <strong>Now kept in:</strong> {formatKeptIn(item)}
          </p>
        </div>

        <span className="card-link">
          Explore this object <span aria-hidden="true">↗</span>
        </span>
      </div>
    </button>
  );
}
