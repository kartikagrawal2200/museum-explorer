import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ItemGrid from '../components/ItemGrid.jsx';
import ItemModal from '../components/ItemModal.jsx';
import { getAllItems } from '../utils/loadItems.js';
import { shortCategoryLabel } from '../utils/formatItem.js';

export default function CountryPage() {
  const { name } = useParams();
  const countryName = name ? decodeURIComponent(name) : '';
  const [selectedItem, setSelectedItem] = useState(null);

  const items = useMemo(
    () => getAllItems().filter((item) => item.country === countryName),
    [countryName]
  );

  const summary = useMemo(() => {
    const categories = new Map();
    const museums = new Map();

    for (const item of items) {
      const cat = shortCategoryLabel(item.type);
      categories.set(cat, (categories.get(cat) || 0) + 1);
      museums.set(item.museum, (museums.get(item.museum) || 0) + 1);
    }

    return {
      categories: [...categories.entries()].sort((a, b) => b[1] - a[1]),
      museums: [...museums.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [items]);

  if (items.length === 0) {
    return (
      <main className="page-container">
        <div className="step-placeholder">
          <h1>Country not found</h1>
          <p>No catalogued objects are currently recorded for “{countryName}”.</p>
          <Link to="/" className="card-link">
            ← Back to Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page-container">
      <div className="breadcrumb-row">
        <Link to="/" className="back-link">
          ← Back to all objects
        </Link>
      </div>

      <section className="profile-header">
        <span className="card-label">COUNTRY PROFILE</span>
        <h1 className="profile-title">{countryName}</h1>
        <p className="profile-intro">
          This collection includes <strong>{items.length}</strong> catalogued open-access{' '}
          {items.length === 1 ? 'object' : 'objects'} attributed to {countryName}, held across{' '}
          <strong>{summary.museums.length}</strong>{' '}
          {summary.museums.length === 1 ? 'museum' : 'museums'}. All details shown come directly
          from official museum records.
        </p>

        <div className="profile-meta-groups">
          <div>
            <h2 className="profile-meta-heading">Categories</h2>
            <div className="chip-row">
              {summary.categories.map(([cat, count]) => (
                <span key={cat} className="info-chip">
                  {cat} <span>{count}</span>
                </span>
              ))}
            </div>
          </div>

          <div>
            <h2 className="profile-meta-heading">Held by museums</h2>
            <div className="chip-row">
              {summary.museums.map(([museum, count]) => (
                <Link
                  key={museum}
                  to={`/museum/${encodeURIComponent(museum)}`}
                  className="info-chip info-chip-link"
                >
                  {museum} <span>{count}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="section-header">
          <h2 className="section-title">Objects from {countryName}</h2>
          <span className="section-meta">
            {items.length} {items.length === 1 ? 'object' : 'objects'}
          </span>
        </div>
        <ItemGrid items={items} onSelect={setSelectedItem} />
      </section>

      <ItemModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </main>
  );
}
