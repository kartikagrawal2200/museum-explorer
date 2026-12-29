import { useMemo, useState } from 'react';
import HeroSection from '../components/HeroSection.jsx';
import StoryChrome from '../components/StoryChrome.jsx';
import StoryIntro from '../components/StoryIntro.jsx';
import GalleryWalk from '../components/GalleryWalk.jsx';
import StoryTimeline from '../components/StoryTimeline.jsx';
import CategoryTiles from '../components/CategoryTiles.jsx';
import ItemGrid, { CountryCard } from '../components/ItemGrid.jsx';
import ItemModal from '../components/ItemModal.jsx';
import SilkSection from '../components/SilkSection.jsx';
import SearchFilter from '../components/SearchFilter.jsx';
import { RevealOnScroll } from '../components/RevealOnScroll.jsx';
import GlassShatterReveal from '../components/GlassShatterReveal.jsx';
import { getAllItems, getCountryProfiles } from '../utils/loadItems.js';
import { getPeriodBucket, shortCategoryLabel } from '../utils/formatItem.js';

const PAGE_SIZE_DESKTOP = 24;
const PAGE_SIZE_MOBILE = 8;

function getInitialPageSize() {
  if (typeof window !== 'undefined' && window.innerWidth < 900) {
    return PAGE_SIZE_MOBILE;
  }
  return PAGE_SIZE_DESKTOP;
}

const PERIOD_ORDER = [
  'BCE (Ancient)',
  '1st – 10th century CE',
  '11th – 15th century CE',
  '16th – 18th century CE',
  '19th century & later',
  'Other / Unspecified',
  'Not recorded',
];

export default function Home() {
  const allItems = useMemo(() => getAllItems(), []);
  const countryProfiles = useMemo(
    () => getCountryProfiles(allItems, allItems.length),
    [allItems]
  );

  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('');
  const [museum, setMuseum] = useState('');
  const [category, setCategory] = useState('');
  const [period, setPeriod] = useState('');
  const [visibleCount, setVisibleCount] = useState(getInitialPageSize);
  const [selectedItem, setSelectedItem] = useState(null);

  const filterOptions = useMemo(() => {
    const countries = new Set();
    const museums = new Set();
    const categories = new Set();
    const periods = new Set();

    for (const item of allItems) {
      if (item.country) countries.add(item.country);
      if (item.museum) museums.add(item.museum);
      categories.add(shortCategoryLabel(item.type));
      periods.add(getPeriodBucket(item.period));
    }

    return {
      countries: [...countries].sort((a, b) => a.localeCompare(b)),
      museums: [...museums].sort((a, b) => a.localeCompare(b)),
      categories: [...categories].sort((a, b) => a.localeCompare(b)),
      periods: [...periods].sort(
        (a, b) => PERIOD_ORDER.indexOf(a) - PERIOD_ORDER.indexOf(b)
      ),
    };
  }, [allItems]);

  const hasActiveFilters = Boolean(search.trim() || country || museum || category || period);

  // Filters ALWAYS search all objects, never just the first 24 loaded.
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (q && !item.name.toLowerCase().includes(q)) return false;
      if (country && item.country !== country) return false;
      if (museum && item.museum !== museum) return false;
      if (category && shortCategoryLabel(item.type) !== category) return false;
      if (period && getPeriodBucket(item.period) !== period) return false;
      return true;
    });
  }, [allItems, search, country, museum, category, period]);

  const visibleItems = filteredItems.slice(0, visibleCount);
  const remaining = Math.max(0, filteredItems.length - visibleCount);

  const resetPaginationAnd = (setter) => (value) => {
    setter(value);
    setVisibleCount(getInitialPageSize());
  };

  const clearFilters = () => {
    setSearch('');
    setCountry('');
    setMuseum('');
    setCategory('');
    setPeriod('');
    setVisibleCount(getInitialPageSize());
  };

  const scrollToObjects = () => {
    document.getElementById('objects-section')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleCategoryTileClick = (selectedCat) => {
    setCategory(selectedCat);
    setVisibleCount(getInitialPageSize());
    setTimeout(scrollToObjects, 40);
  };

  return (
    <>
      <StoryChrome />

      {/* Chapter 1: 3D Card Fan Hero (untouched) */}
      <HeroSection
        items={allItems}
        onSelectItem={setSelectedItem}
        onExploreClick={scrollToObjects}
      />

      <div className="below-hero">
        {/* Chapter 2: Short introduction with live GSAP count-up numbers */}
        <StoryIntro items={allItems} />

      {/* Chapter 3: Pinned GSAP ScrollTrigger Gallery Walk */}
      <GalleryWalk items={allItems} onSelectItem={setSelectedItem} />

      {/* Chapter 4: Journey through time — oldest to newest */}
      <StoryTimeline items={allItems} onSelectItem={setSelectedItem} />

      <main className="page-container landing-main">
        {/* Category tiles + working collection grid (Chapters 5–7 coming next!) */}
        <RevealOnScroll>
          <div className="landing-section">
            <CategoryTiles
              items={allItems}
              activeCategory={category}
              onSelectCategory={handleCategoryTileClick}
            />
          </div>
        </RevealOnScroll>

        {/* 4. Historical Objects heading, then search & filters, then object cards */}
        <RevealOnScroll>
          <section
            id="objects-section"
            className="landing-section scroll-anchor"
            aria-labelledby="objects-heading"
          >
            <GlassShatterReveal>
              <div className="section-header">
                <h2 id="objects-heading" className="section-title">
                  Historical Objects
                </h2>
                <span className="section-meta">
                  Showing {visibleItems.length} of {filteredItems.length}
                  {hasActiveFilters
                    ? ` matching (from ${allItems.length} total)`
                    : ' verified open-access objects'}
                </span>
              </div>
            </GlassShatterReveal>

            <SearchFilter
              search={search}
              onSearchChange={resetPaginationAnd(setSearch)}
              country={country}
              onCountryChange={resetPaginationAnd(setCountry)}
              museum={museum}
              onMuseumChange={resetPaginationAnd(setMuseum)}
              category={category}
              onCategoryChange={resetPaginationAnd(setCategory)}
              period={period}
              onPeriodChange={resetPaginationAnd(setPeriod)}
              countries={filterOptions.countries}
              museums={filterOptions.museums}
              categories={filterOptions.categories}
              periods={filterOptions.periods}
              onClear={clearFilters}
              hasActiveFilters={hasActiveFilters}
              resultCount={filteredItems.length}
              totalCount={allItems.length}
            />

            {visibleItems.length > 0 ? (
              <ItemGrid items={visibleItems} onSelect={setSelectedItem} />
            ) : (
              <div className="empty-state">
                <h3>No objects match your filters</h3>
                <p>Try clearing one or more filters or searching with a shorter word.</p>
                <button type="button" className="btn-secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            )}

            {remaining > 0 && (
              <div className="load-more-wrap">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setVisibleCount((c) => c + getInitialPageSize())}
                >
                  Load {Math.min(remaining, getInitialPageSize())} more objects
                </button>
                <span className="load-status">
                  {visibleItems.length} of {filteredItems.length} loaded
                </span>
              </div>
            )}
          </section>
        </RevealOnScroll>

        {/* 5. Country profiles */}
        <RevealOnScroll>
          <section
            id="countries-section"
            className="landing-section scroll-anchor"
            aria-labelledby="countries-heading"
          >
            <GlassShatterReveal>
              <div className="section-header">
                <h2 id="countries-heading" className="section-title">
                  Country Profiles
                </h2>
                <span className="section-meta">
                  All {countryProfiles.length} countries by catalogued objects
                </span>
              </div>
            </GlassShatterReveal>

            <div className="card-grid">
              {countryProfiles.map((profile) => (
                <CountryCard key={profile.country} profile={profile} />
              ))}
            </div>
          </section>
        </RevealOnScroll>

        <ItemModal item={selectedItem} onClose={() => setSelectedItem(null)} />
      </main>

        {/* Interactive Silk Panel above footer */}
        <SilkSection />
      </div>
    </>
  );
}
