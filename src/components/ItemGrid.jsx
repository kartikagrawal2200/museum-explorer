import { Link } from 'react-router-dom';
import ItemCard from './ItemCard.jsx';

export function CountryCard({ profile }) {
  return (
    <Link
      to={`/country/${encodeURIComponent(profile.country)}`}
      className="object-card"
    >
      <div className="card-image-wrap">
        <img
          src={profile.image}
          alt={`${profile.sampleTitle} (${profile.country})`}
          className="card-image"
          loading="lazy"
        />
      </div>
      <div className="card-body">
        <div className="card-meta">
          <span className="card-label">COUNTRY PROFILE</span>
          <span className="card-period">
            {profile.count} {profile.count === 1 ? 'object' : 'objects'}
          </span>
        </div>

        <h3 className="card-title">{profile.country}</h3>

        <p className="card-description">{profile.description}</p>

        <p className="card-museum">{profile.museumSummary}</p>

        <span className="card-link">
          Explore this country <span aria-hidden="true">↗</span>
        </span>
      </div>
    </Link>
  );
}

export default function ItemGrid({ items, onSelect }) {
  const uniqueItems = [];
  const seenIds = new Set();

  for (const item of Array.isArray(items) ? items : []) {
    if (!item || !item.id || seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    uniqueItems.push(item);
  }

  return (
    <div className="card-grid">
      {uniqueItems.map((item) => (
        <ItemCard key={item.id} item={item} onSelect={onSelect} />
      ))}
    </div>
  );
}
