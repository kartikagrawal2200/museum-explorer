export default function SearchFilter({
  search,
  onSearchChange,
  country,
  onCountryChange,
  museum,
  onMuseumChange,
  category,
  onCategoryChange,
  period,
  onPeriodChange,
  countries,
  museums,
  categories,
  periods,
  onClear,
  hasActiveFilters,
  resultCount,
  totalCount,
}) {
  return (
    <div className="filter-bar" role="search" aria-label="Search and filter historical objects">
      <div className="filter-search-wrap">
        <label htmlFor="object-search" className="sr-only">
          Search by object name
        </label>
        <input
          id="object-search"
          type="search"
          className="filter-input"
          placeholder="Search objects by name…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="filter-selects">
        <select
          aria-label="Filter by country"
          className="filter-select"
          value={country}
          onChange={(e) => onCountryChange(e.target.value)}
        >
          <option value="">All countries</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by museum"
          className="filter-select"
          value={museum}
          onChange={(e) => onMuseumChange(e.target.value)}
        >
          <option value="">All museums</option>
          {museums.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by category"
          className="filter-select"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by period"
          className="filter-select"
          value={period}
          onChange={(e) => onPeriodChange(e.target.value)}
        >
          <option value="">All periods</option>
          {periods.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="filter-clear-btn"
          onClick={onClear}
          disabled={!hasActiveFilters}
        >
          Clear filters
        </button>
      </div>

      <div className="search-count-footer" aria-live="polite">
        {resultCount === 0 ? (
          <div className="search-empty-inline">
            <span className="count-pill">No objects found</span>
            <button
              type="button"
              className="filter-clear-btn inline-reset-btn"
              onClick={onClear}
            >
              Clear filters
            </button>
          </div>
        ) : hasActiveFilters ? (
          <span className="count-pill">
            Showing <strong>{resultCount}</strong> of <strong>{totalCount}</strong>{' '}
            {totalCount === 1 ? 'object' : 'objects'}
          </span>
        ) : (
          <span className="count-pill">
            <strong>{totalCount}</strong> {totalCount === 1 ? 'object' : 'objects'}
          </span>
        )}
      </div>
    </div>
  );
}
