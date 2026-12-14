import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { BEDROOM_OPTIONS, PRICE_RANGES, hasActiveFilters, readFilters } from "../filters";

// Search box and filters. Results update as you type or choose; nothing
// navigates away, and the count is announced politely.
const ListingFilters = ({ types, resultCount }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);

  // The parameters as of the last render can be stale if two changes land
  // before React re-renders, so keep the newest ones in a ref and build
  // each update from that. Otherwise the second change would drop the first.
  const latest = useRef(searchParams);
  useEffect(() => {
    latest.current = searchParams;
  }, [searchParams]);

  const update = (name, value) => {
    const next = new URLSearchParams(latest.current);
    if (value) next.set(name, value);
    else next.delete(name);
    latest.current = next;
    // Typing shouldn't add a history entry per keystroke.
    setSearchParams(next, { replace: name === "q" });
  };

  const clearAll = () => {
    latest.current = new URLSearchParams();
    setSearchParams({});
  };

  return (
    <search className="filters" aria-label="Search homes">
      <form
        className="filters__form"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="filters__field filters__field--search">
          <label htmlFor="filter-q">Search</label>
          <input
            id="filter-q"
            type="search"
            name="q"
            placeholder="City, address or country"
            autoComplete="off"
            enterKeyHint="search"
            value={filters.q}
            onChange={(e) => update("q", e.target.value)}
          />
        </div>
        <div className="filters__field">
          <label htmlFor="filter-price">Price</label>
          <select
            id="filter-price"
            name="price"
            value={filters.price?.value ?? ""}
            onChange={(e) => update("price", e.target.value)}
          >
            <option value="">Any price</option>
            {PRICE_RANGES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div className="filters__field">
          <label htmlFor="filter-beds">Bedrooms</label>
          <select
            id="filter-beds"
            name="beds"
            value={filters.beds ?? ""}
            onChange={(e) => update("beds", e.target.value)}
          >
            <option value="">Any</option>
            {BEDROOM_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}+
              </option>
            ))}
          </select>
        </div>
        <div className="filters__field">
          <label htmlFor="filter-type">Type</label>
          <select
            id="filter-type"
            name="type"
            value={filters.type ?? ""}
            onChange={(e) => update("type", e.target.value)}
          >
            <option value="">Any type</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </form>
      <div className="filters__summary">
        <p role="status" aria-live="polite">
          {resultCount} {resultCount === 1 ? "home" : "homes"}
          {hasActiveFilters(filters) && " match"}
        </p>
        {hasActiveFilters(filters) && (
          <button type="button" className="button button--link" onClick={clearAll}>
            Clear filters
          </button>
        )}
      </div>
    </search>
  );
};

export default ListingFilters;
