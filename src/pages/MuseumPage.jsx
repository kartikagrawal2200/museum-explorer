import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import ItemGrid from '../components/ItemGrid.jsx';
import ItemModal from '../components/ItemModal.jsx';
import CustomSelect from '../components/CustomSelect.jsx';
import { getAllItems } from '../utils/loadItems.js';
import { shortCategoryLabel } from '../utils/formatItem.js';

export default function MuseumPage() {
  const { name } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const museumName = name ? decodeURIComponent(name) : '';
  const originFilter = searchParams.get('country') || '';
  const [selectedItem, setSelectedItem] = useState(null);

  const allMuseumItems = useMemo(
    () => getAllItems().filter((item) => item.museum === museumName),
    [museumName]
  );

  const items = useMemo(
    () =>
      originFilter
        ? allMuseumItems.filter((item) => item.country === originFilter)
        : allMuseumItems,
    [allMuseumItems, originFilter]
  );

  const summary = useMemo(() => {
    const countries = new Map();
    const categories = new Map();
    const licences = new Set();
    let museumCountry = 'Not recorded';

    for (const item of allMuseumItems) {
      if (item.museumCountry && item.museumCountry !== 'Not recorded') {
        museumCountry = item.museumCountry;
      }
      if (item.licence && item.licence !== 'Not recorded') {
        licences.add(item.licence);
      }
      countries.set(item.country, (countries.get(item.country) || 0) + 1);
      const cat = shortCategoryLabel(item.type);
      categories.set(cat, (categories.get(cat) || 0) + 1);
    }

    return {
      museumCountry,
      licences: [...licences],
      countries: [...countries.entries()].sort((a, b) => a[0].localeCompare(b[0])),
      categories: [...categories.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [allMuseumItems]);

  if (items.length === 0) {
    return (
      <main className="page-container">
        <div className="step-placeholder">
          <h1>Museum not found</h1>
          <p>No catalogued objects are currently recorded for “{museumName}”.</p>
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
        <span className="card-label">
          MUSEUM PROFILE · {summary.museumCountry.toUpperCase()}
        </span>
        <h1 className="profile-title">{museumName}</h1>
        <p className="profile-intro">
          <strong>{items.length}</strong> catalogued open-access{' '}
          {items.length === 1 ? 'object' : 'objects'} from{' '}
          <strong>{summary.countries.length}</strong>{' '}
          {summary.countries.length === 1 ? 'country' : 'countries'} are currently included from{' '}
          {museumName}
          {summary.licences.length > 0 ? ` under ${summary.licences.join(', ')}` : ''}.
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
            <h2 className="profile-meta-heading">Countries represented</h2>
            <div className="chip-row">
              {summary.countries.map(([country, count]) => (
                <Link
                  key={country}
                  to={`/country/${encodeURIComponent(country)}`}
                  className="info-chip info-chip-link"
                >
                  {country} <span>{count}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="section-header museum-objects-header">
          <div>
            <h2 className="section-title">
              Objects kept in this museum, made in many countries
            </h2>
            <p className="section-meta">
              Showing {items.length} of {allMuseumItems.length}{' '}
              {allMuseumItems.length === 1 ? 'object' : 'objects'}
              {originFilter ? ` made in ${originFilter}` : ''}
            </p>
          </div>

          <div className="museum-made-in-control">
            <label htmlFor="museum-made-in-select" className="filter-field-label">
              Made in
            </label>
            <CustomSelect
              id="museum-made-in-select"
              ariaLabel="Filter by country where made"
              className="museums-origin-cselect"
              value={originFilter}
              onChange={(next) => {
                if (next) setSearchParams({ country: next });
                else setSearchParams({});
              }}
              placeholder={`All countries (${allMuseumItems.length})`}
              options={[
                { value: '', label: `All countries (${allMuseumItems.length})` },
                ...summary.countries.map(([country, count]) => ({
                  value: country,
                  label: `${country} (${count})`,
                })),
              ]}
            />
          </div>
        </div>
        <ItemGrid items={items} onSelect={setSelectedItem} />
      </section>

      <ItemModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </main>
  );
}
