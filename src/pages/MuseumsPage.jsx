import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RevealOnScroll } from '../components/RevealOnScroll.jsx';
import { getAllItems } from '../utils/loadItems.js';

export default function MuseumsPage() {
  const allItems = useMemo(() => getAllItems(), []);
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('');

  const museums = useMemo(() => {
    const map = new Map();
    for (const item of allItems) {
      const name = item.museum || 'Not recorded';
      if (!map.has(name)) {
        map.set(name, {
          name,
          country: item.museumCountry || 'Not recorded',
          count: 0,
          image: item.image || '',
          sampleTitle: item.name,
        });
      }
      const entry = map.get(name);
      entry.count += 1;
      if (!entry.image && item.image) {
        entry.image = item.image;
        entry.sampleTitle = item.name;
      }
      if (entry.country === 'Not recorded' && item.museumCountry !== 'Not recorded') {
        entry.country = item.museumCountry;
      }
    }
    return [...map.values()].sort((a, b) => a.country.localeCompare(b.country) || b.count - a.count || a.name.localeCompare(b.name));
  }, [allItems]);

  const countries = useMemo(() => {
    const map = new Map();
    for (const m of museums) {
      map.set(m.country, (map.get(m.country) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [museums]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return museums.filter((m) => {
      if (country && m.country !== country) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.country.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [museums, search, country]);

  const groupedByCountry = useMemo(() => {
    const groups = new Map();
    for (const m of filtered) {
      if (!groups.has(m.country)) groups.set(m.country, []);
      groups.get(m.country).push(m);
    }
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  const hasFilters = Boolean(search.trim() || country);

  const jumpToCountry = (name) => {
    setCountry('');
    setTimeout(() => {
      document.getElementById(`country-group-${encodeURIComponent(name)}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 30);
  };

  let runningRowIndex = 0;

  return (
    <main className="ed-page">
      <header className="ed-terms-header">
        <div className="ed-inner">
          <Link to="/" className="back-link ed-back">
            ← Back to Home
          </Link>
          <p className="story-eyebrow">EXHIBITION DIRECTORY</p>
          <h1 className="ed-display-title">Museums</h1>
          <p className="ed-lead">
            Explore <strong>{museums.length}</strong>{' '}
            {museums.length === 1 ? 'museum' : 'museums'} across{' '}
            <strong>{countries.length}</strong>{' '}
            {countries.length === 1 ? 'country' : 'countries'} represented in Museum Explorer.
          </p>
        </div>
      </header>

      <div className="ed-inner ed-museums-layout">
        {/* Sticky country list on the left */}
        <aside className="ed-country-sidebar" aria-label="Jump to country">
          <p className="ed-toc-heading">Countries</p>
          <ul className="ed-toc-list">
            <li>
              <button
                type="button"
                className={`ed-toc-link ${!country ? 'is-active' : ''}`}
                onClick={() => setCountry('')}
              >
                <span>All countries</span>
                <span className="ed-toc-num">{museums.length}</span>
              </button>
            </li>
            {countries.map(([c, count]) => (
              <li key={c}>
                <button
                  type="button"
                  className={`ed-toc-link ${country === c ? 'is-active' : ''}`}
                  onClick={() => {
                    if (window.innerWidth < 900) {
                      setCountry((prev) => (prev === c ? '' : c));
                    } else {
                      jumpToCountry(c);
                    }
                  }}
                >
                  <span>{c}</span>
                  <span className="ed-toc-num">{count}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Right directory with search, filter, and alternating horizontal exhibition rows */}
        <div className="ed-museums-main">
          <div className="museums-filter-card" role="search" aria-label="Search and filter museums">
            <div className="museums-filter-controls">
              <input
                type="search"
                className="museums-search-input"
                placeholder="Search museums by name or country…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                aria-label="Filter museums by country"
                className="museums-country-select"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              >
                <option value="">All countries</option>
                {countries.map(([c]) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="filter-clear-btn museums-clear-btn"
                disabled={!hasFilters}
                onClick={() => {
                  setSearch('');
                  setCountry('');
                }}
              >
                Clear filters
              </button>
            </div>

            <div className="search-count-footer" aria-live="polite">
              {filtered.length === 0 ? (
                <div className="search-empty-inline">
                  <span className="count-pill">No museums found</span>
                  <button
                    type="button"
                    className="filter-clear-btn inline-reset-btn"
                    onClick={() => {
                      setSearch('');
                      setCountry('');
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              ) : hasFilters ? (
                <span className="count-pill">
                  Showing <strong>{filtered.length}</strong> of <strong>{museums.length}</strong>{' '}
                  {museums.length === 1 ? 'museum' : 'museums'}
                </span>
              ) : (
                <span className="count-pill">
                  <strong>{museums.length}</strong> {museums.length === 1 ? 'museum' : 'museums'}
                </span>
              )}
            </div>
          </div>

          {groupedByCountry.length > 0 ? (
            groupedByCountry.map(([countryName, list]) => (
              <section
                key={countryName}
                id={`country-group-${encodeURIComponent(countryName)}`}
                className="ed-country-group scroll-anchor"
              >
                <div className="ed-group-header">
                  <h2 className="ed-group-title">{countryName}</h2>
                  <span className="ed-group-count">
                    {list.length} {list.length === 1 ? 'museum' : 'museums'}
                  </span>
                </div>

                <div className="ed-exhibition-list">
                  {list.map((museum) => {
                    const isAlt = runningRowIndex % 2 === 1;
                    runningRowIndex += 1;
                    return (
                      <RevealOnScroll key={museum.name}>
                        <Link
                          to={`/museum/${encodeURIComponent(museum.name)}`}
                          className={`ed-exhibition-row ${isAlt ? 'is-alt' : ''}`}
                        >
                          <div className="ed-ex-img-wrap">
                            {museum.image && (
                              <img
                                src={museum.image}
                                alt={`${museum.sampleTitle} at ${museum.name}`}
                                className="ed-ex-img"
                                loading="lazy"
                              />
                            )}
                          </div>
                          <div className="ed-ex-body">
                            <span className="story-eyebrow">{museum.country}</span>
                            <h3 className="ed-ex-title">{museum.name}</h3>
                            <p className="ed-ex-count">
                              {museum.count} {museum.count === 1 ? 'object' : 'objects'} in collection
                            </p>
                            <span className="ed-ex-cta">
                              Explore museum <span aria-hidden="true">→</span>
                            </span>
                          </div>
                        </Link>
                      </RevealOnScroll>
                    );
                  })}
                </div>
              </section>
            ))
          ) : (
            <div className="empty-state">
              <h3>No museums match your filters</h3>
              <p>Try a different search word or clear the country filter.</p>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSearch('');
                  setCountry('');
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
