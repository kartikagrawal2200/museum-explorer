import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RevealOnScroll } from '../components/RevealOnScroll.jsx';
import CustomSelect from '../components/CustomSelect.jsx';
import { getAllItems } from '../utils/loadItems.js';
import { getCardImageUrl, handleImageFallback } from '../utils/formatItem.js';

export default function MuseumsPage() {
  const allItems = useMemo(() => getAllItems(), []);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [originFilter, setOriginFilter] = useState('');

  // All object origin countries from the data, A to Z, with total object counts
  const originCountries = useMemo(() => {
    const counts = new Map();
    for (const item of allItems) {
      if (!item.country || item.country === 'Not recorded') continue;
      counts.set(item.country, (counts.get(item.country) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [allItems]);

  // Build museum list (with matching counts when originFilter is active)
  const { allMuseums, museumLocations } = useMemo(() => {
    const locCounts = new Map();
    const museumMap = new Map();

    for (const item of allItems) {
      const name = item.museum || 'Not recorded';
      const loc = item.museumCountry || 'Not recorded';
      if (!museumMap.has(name)) {
        museumMap.set(name, {
          name,
          country: loc,
          totalCount: 0,
          count: 0,
          image: item.image || '',
          sampleItem: item,
          originCounts: new Map(),
        });
      }
      const entry = museumMap.get(name);
      entry.totalCount += 1;
      if (item.country && item.country !== 'Not recorded') {
        entry.originCounts.set(
          item.country,
          (entry.originCounts.get(item.country) || 0) + 1
        );
      }
      if (!entry.image && item.image) {
        entry.image = item.image;
        entry.sampleItem = item;
      }
      if (entry.country === 'Not recorded' && loc !== 'Not recorded') {
        entry.country = loc;
      }
    }

    const list = [...museumMap.values()].sort(
      (a, b) =>
        a.country.localeCompare(b.country) ||
        b.totalCount - a.totalCount ||
        a.name.localeCompare(b.name)
    );

    for (const m of list) {
      locCounts.set(m.country, (locCounts.get(m.country) || 0) + 1);
    }

    return {
      allMuseums: list,
      museumLocations: [...locCounts.entries()].sort((a, b) => a[0].localeCompare(b[0])),
    };
  }, [allItems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allMuseums
      .map((m) => {
        const matchingCount = originFilter
          ? m.originCounts.get(originFilter) || 0
          : m.totalCount;
        return { ...m, count: matchingCount };
      })
      .filter((m) => {
        if (originFilter && m.count === 0) return false;
        if (locationFilter && m.country !== locationFilter) return false;
        if (
          q &&
          !m.name.toLowerCase().includes(q) &&
          !m.country.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [allMuseums, search, locationFilter, originFilter]);

  const groupedByCountry = useMemo(() => {
    const groups = new Map();
    for (const m of filtered) {
      if (!groups.has(m.country)) groups.set(m.country, []);
      groups.get(m.country).push(m);
    }
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  const hasFilters = Boolean(search.trim() || locationFilter || originFilter);

  const clearAll = () => {
    setSearch('');
    setLocationFilter('');
    setOriginFilter('');
  };

  const jumpToCountry = (name) => {
    setLocationFilter('');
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
            Explore <strong>{allMuseums.length}</strong>{' '}
            {allMuseums.length === 1 ? 'museum' : 'museums'} across{' '}
            <strong>{museumLocations.length}</strong>{' '}
            {museumLocations.length === 1 ? 'country' : 'countries'} represented in Museum
            Explorer.
          </p>
        </div>
      </header>

      <div className="ed-inner ed-museums-layout">
        {/* Sticky Museum location sidebar (horizontal swipeable chips on mobile) */}
        <aside className="ed-country-sidebar" aria-label="Museum location">
          <p className="ed-toc-heading">Museum location</p>
          <ul className="ed-toc-list">
            <li>
              <button
                type="button"
                className={`ed-toc-link ${!locationFilter ? 'is-active' : ''}`}
                onClick={() => setLocationFilter('')}
              >
                <span>All</span>
                <span className="ed-toc-num">{allMuseums.length}</span>
              </button>
            </li>
            {museumLocations.map(([loc, count]) => (
              <li key={loc}>
                <button
                  type="button"
                  className={`ed-toc-link ${locationFilter === loc ? 'is-active' : ''}`}
                  onClick={() => {
                    if (window.innerWidth < 900) {
                      setLocationFilter((prev) => (prev === loc ? '' : loc));
                    } else {
                      jumpToCountry(loc);
                    }
                  }}
                >
                  <span>{loc}</span>
                  <span className="ed-toc-num">{count}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Main directory */}
        <div className="ed-museums-main">
          <div className="museums-filter-card" role="search" aria-label="Search and filter museums">
            <div className="museums-filter-controls museums-filter-controls-v2">
              <div className="filter-field filter-field-location">
                <label htmlFor="museum-location-select" className="filter-field-label">
                  Museum location
                </label>
                <CustomSelect
                  id="museum-location-select"
                  ariaLabel="Filter by museum location"
                  className="museums-country-cselect"
                  value={locationFilter}
                  onChange={setLocationFilter}
                  placeholder="All locations"
                  options={[
                    { value: '', label: 'All locations' },
                    ...museumLocations.map(([loc]) => ({ value: loc, label: loc })),
                  ]}
                />
              </div>

              <div className="filter-field filter-field-search">
                <label htmlFor="museum-search-input" className="filter-field-label">
                  Search museums
                </label>
                <input
                  id="museum-search-input"
                  type="search"
                  className="museums-search-input"
                  placeholder="Search by museum name or location…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="filter-field filter-field-origin">
                <label htmlFor="museum-origin-select" className="filter-field-label">
                  Objects from
                </label>
                <CustomSelect
                  id="museum-origin-select"
                  ariaLabel="Filter by origin country"
                  className="museums-origin-cselect"
                  value={originFilter}
                  onChange={setOriginFilter}
                  placeholder="All countries"
                  options={[
                    { value: '', label: 'All countries' },
                    ...originCountries.map(([countryName, count]) => ({
                      value: countryName,
                      label: `${countryName} (${count})`,
                    })),
                  ]}
                />
              </div>

              <button
                type="button"
                className="filter-clear-btn museums-clear-btn"
                disabled={!hasFilters}
                onClick={clearAll}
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
                    onClick={clearAll}
                  >
                    Clear filters
                  </button>
                </div>
              ) : hasFilters ? (
                <span className="count-pill">
                  Showing <strong>{filtered.length}</strong> of{' '}
                  <strong>{allMuseums.length}</strong>{' '}
                  {allMuseums.length === 1 ? 'museum' : 'museums'}
                  {originFilter ? ` with objects from ${originFilter}` : ''}
                </span>
              ) : (
                <span className="count-pill">
                  <strong>{allMuseums.length}</strong>{' '}
                  {allMuseums.length === 1 ? 'museum' : 'museums'}
                </span>
              )}
            </div>
          </div>

          {groupedByCountry.length > 0 &&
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
                    const museumHref = originFilter
                      ? `/museum/${encodeURIComponent(museum.name)}?country=${encodeURIComponent(originFilter)}`
                      : `/museum/${encodeURIComponent(museum.name)}`;

                    return (
                      <RevealOnScroll key={museum.name}>
                        <Link
                          to={museumHref}
                          className={`ed-exhibition-row ${isAlt ? 'is-alt' : ''}`}
                        >
                          <div className="ed-ex-img-wrap">
                            {museum.sampleItem && (
                              <img
                                src={getCardImageUrl(museum.sampleItem)}
                                alt={`${museum.sampleItem.name} at ${museum.name}`}
                                className="ed-ex-img"
                                loading="lazy"
                                decoding="async"
                                onError={(e) => handleImageFallback(e, museum.sampleItem.image)}
                              />
                            )}
                          </div>
                          <div className="ed-ex-body">
                            <span className="story-eyebrow">{museum.country}</span>
                            <h3 className="ed-ex-title">{museum.name}</h3>
                            <p className="ed-ex-count">
                              {museum.count} {museum.count === 1 ? 'object' : 'objects'}
                              {originFilter ? ` from ${originFilter}` : ' in collection'}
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
            ))}
        </div>
      </div>
    </main>
  );
}
