import CustomSelect from './CustomSelect.jsx';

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
  const countryOptions = [
    { value: '', label: 'All countries' },
    ...countries.map((c) => ({ value: c, label: c })),
  ];
  const museumOptions = [
    { value: '', label: 'All museums' },
    ...museums.map((m) => ({ value: m, label: m })),
  ];
  const categoryOptions = [
    { value: '', label: 'All categories' },
    ...categories.map((cat) => ({ value: cat, label: cat })),
  ];
  const periodOptions = [
    { value: '', label: 'All periods' },
    ...periods.map((p) => ({ value: p, label: p })),
  ];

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
        <CustomSelect
          ariaLabel="Filter by country"
          className="filter-select-wrap"
          value={country}
          onChange={onCountryChange}
          options={countryOptions}
          placeholder="All countries"
        />

        <CustomSelect
          ariaLabel="Filter by museum"
          className="filter-select-wrap"
          value={museum}
          onChange={onMuseumChange}
          options={museumOptions}
          placeholder="All museums"
        />

        <CustomSelect
          ariaLabel="Filter by category"
          className="filter-select-wrap"
          value={category}
          onChange={onCategoryChange}
          options={categoryOptions}
          placeholder="All categories"
        />

        <CustomSelect
          ariaLabel="Filter by period"
          className="filter-select-wrap"
          value={period}
          onChange={onPeriodChange}
          options={periodOptions}
          placeholder="All periods"
        />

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
