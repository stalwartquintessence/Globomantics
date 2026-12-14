import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  activeFilterChips,
  applyFilters,
  bedsLabel,
  countActiveFilters,
  hasActiveFilters,
  priceLabel,
  typesLabel,
  typesOf,
} from "../filters";
import { useFilters } from "./filters/useFilters";
import PriceFilter from "./filters/PriceFilter";
import BedroomsFilter from "./filters/BedroomsFilter";
import TypeFilter from "./filters/TypeFilter";

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <circle cx="7" cy="7" r="4.75" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="m10.5 10.5 3.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const CloseIcon = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true" focusable="false">
    <path d="m2 2 8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

const SlidersIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path
      d="M2 4.5h7M13 4.5h1M2 11.5h1M7 11.5h7"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    <circle cx="11" cy="4.5" r="2" fill="none" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="5" cy="11.5" r="2" fill="none" stroke="currentColor" strokeWidth="1.75" />
  </svg>
);

const homes = (n) => `${n} ${n === 1 ? "home" : "homes"}`;

// Search and filters for a list of homes (all homes, or one country's).
//
// Wide screens: one search bar. The search box sits on the left; Price,
// Bedrooms and Type each open a panel underneath (a disclosure: button
// with aria-expanded, panel right after it). While a panel is open the bar
// turns grey and the active part lifts out in white, the one highlight.
//
// Phones: the search box plus a Filters button that opens every filter in
// a bottom sheet (a native modal <dialog>).
//
// Results update as you go; active filters show as removable chips.
const ListingFilters = ({ houses, resultCount, loading = false }) => {
  const { filters, update, clearAll } = useFilters();
  const [open, setOpen] = useState(null); // "price" | "beds" | "type"
  const [sheetOpen, setSheetOpen] = useState(false);
  const barRef = useRef(null);
  const searchRef = useRef(null);
  const sheetRef = useRef(null);

  // Close the open panel on Escape (returning focus to its button) or on a
  // click anywhere outside the search bar.
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (!barRef.current?.contains(e.target)) setOpen(null);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpen(null);
        document.getElementById(`filter-trigger-${open}`)?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Tabbing out of a segment closes its panel.
  //
  // Only when focus moves to another control, though. Clicking an option's
  // <label> (or any non-focusable part of the panel) makes the browser
  // focus the nearest focusable ancestor, here <main tabindex="-1">. That
  // isn't leaving the panel: closing then would remove the option before
  // the click lands. So ignore focus moving to an ancestor or to nowhere;
  // clicks outside the bar are handled by the pointerdown listener above.
  const closeIfFocusLeaves = (key) => (e) => {
    const segment = e.currentTarget;
    const to = e.relatedTarget;
    if (open === key && to && !segment.contains(to) && !to.contains(segment)) {
      setOpen(null);
    }
  };

  // Each control counts homes with every *other* filter applied, so its
  // numbers say what you'd get by changing just that control.
  const forPrice = applyFilters(houses, filters, { except: "price" });
  const forTypes = applyFilters(houses, filters, { except: "types" });
  const typeCounts = {};
  for (const h of forTypes) typeCounts[h.type] = (typeCounts[h.type] ?? 0) + 1;
  const allTypes = typesOf([...houses, ...filters.types.map((type) => ({ type }))]);

  const controls = {
    price: (prefix) => (
      <PriceFilter
        houses={forPrice}
        minPrice={filters.minPrice}
        maxPrice={filters.maxPrice}
        onChange={update}
        idPrefix={prefix}
      />
    ),
    beds: (prefix) => (
      <BedroomsFilter value={filters.beds} onChange={(beds) => update({ beds })} idPrefix={prefix} />
    ),
    type: (prefix) => (
      <TypeFilter
        types={allTypes}
        counts={typeCounts}
        value={filters.types}
        onChange={(types) => update({ types })}
        idPrefix={prefix}
      />
    ),
  };

  const segments = [
    { key: "price", label: "Price", value: priceLabel(filters), set: Boolean(filters.minPrice || filters.maxPrice), clear: { minPrice: null, maxPrice: null } },
    { key: "beds", label: "Bedrooms", value: bedsLabel(filters.beds), set: Boolean(filters.beds), clear: { beds: null } },
    { key: "type", label: "Type", value: typesLabel(filters.types), set: filters.types.length > 0, clear: { types: [] } },
  ];

  const chips = activeFilterChips(filters);
  const badge = countActiveFilters(filters);

  const openSheet = () => {
    // Render the sheet's content before showModal(), so the browser can
    // move focus to its first control.
    flushSync(() => {
      setOpen(null);
      setSheetOpen(true);
    });
    sheetRef.current?.showModal?.();
  };
  const closeSheet = () => sheetRef.current?.close?.();

  return (
    <search className="filters" aria-label="Search homes">
      <form
        ref={barRef}
        className={open ? "search-bar search-bar--open" : "search-bar"}
        onSubmit={(e) => {
          e.preventDefault();
          searchRef.current?.blur(); // closes the phone keyboard
        }}
      >
        <div className="search-bar__segment search-bar__segment--search">
          <label htmlFor="filter-q" className="search-bar__label">
            Search
          </label>
          <div className="search-field">
            <SearchIcon />
            <input
              ref={searchRef}
              id="filter-q"
              type="search"
              name="q"
              placeholder="Where to?"
              autoComplete="off"
              enterKeyHint="search"
              value={filters.q}
              onFocus={() => setOpen(null)}
              onChange={(e) => update({ q: e.target.value }, { replace: true })}
            />
            {filters.q && (
              <button
                type="button"
                className="search-field__clear"
                onClick={() => {
                  update({ q: "" });
                  searchRef.current?.focus();
                }}
              >
                <CloseIcon />
                <span className="visually-hidden">Clear search</span>
              </button>
            )}
          </div>
        </div>

        {segments.map((s) => (
          <div
            key={s.key}
            className={open === s.key ? "search-bar__segment is-open" : "search-bar__segment"}
            onBlur={closeIfFocusLeaves(s.key)}
          >
            <button
              type="button"
              id={`filter-trigger-${s.key}`}
              className="search-bar__trigger"
              aria-expanded={open === s.key}
              aria-controls={`filter-panel-${s.key}`}
              onClick={() => setOpen(open === s.key ? null : s.key)}
            >
              <span className="search-bar__label">{s.label}</span>{" "}
              <span className={s.set ? "search-bar__value is-set" : "search-bar__value"}>
                {s.value}
              </span>
            </button>
            {open === s.key && (
              <div
                id={`filter-panel-${s.key}`}
                className={`filter-panel filter-panel--${s.key}`}
                role="group"
                aria-labelledby={`filter-trigger-${s.key}`}
              >
                {controls[s.key]("panel")}
                <div className="filter-panel__footer">
                  <button
                    type="button"
                    className="button button--link"
                    disabled={!s.set}
                    onClick={() => update(s.clear)}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className="button button--dark"
                    onClick={() => {
                      setOpen(null);
                      document.getElementById(`filter-trigger-${s.key}`)?.focus();
                    }}
                  >
                    Show {homes(resultCount)}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        <button type="button" className="search-bar__filters-button" onClick={openSheet}>
          <SlidersIcon />
          Filters{" "}
          {badge > 0 && (
            <span className="search-bar__badge">
              {badge}{" "}
              <span className="visually-hidden">active</span>
            </span>
          )}
        </button>
      </form>

      <dialog
        ref={sheetRef}
        className="filter-sheet"
        aria-labelledby="filter-sheet-title"
        closedby="any"
        onClose={() => setSheetOpen(false)}
      >
        {sheetOpen && (
          <>
            <header className="filter-sheet__header">
              <button type="button" className="filter-sheet__close" onClick={closeSheet}>
                <CloseIcon size={14} />
                <span className="visually-hidden">Close filters</span>
              </button>
              <h1 id="filter-sheet-title">Filters</h1>
            </header>
            <div className="filter-sheet__body">
              <section className="filter-sheet__section">{controls.price("sheet")}</section>
              <section className="filter-sheet__section">{controls.beds("sheet")}</section>
              <section className="filter-sheet__section">{controls.type("sheet")}</section>
            </div>
            <footer className="filter-sheet__footer">
              <button
                type="button"
                className="button button--link"
                disabled={badge === 0}
                onClick={() => update({ minPrice: null, maxPrice: null, beds: null, types: [] })}
              >
                Clear all
              </button>
              <button type="button" className="button button--dark" onClick={closeSheet}>
                Show {homes(resultCount)}
              </button>
            </footer>
          </>
        )}
      </dialog>

      <div className="filters__summary">
        <p role="status" aria-live="polite" className="filters__count">
          {loading ? (
            "Loading homes…"
          ) : (
            <>
              <strong>{homes(resultCount)}</strong>
              {hasActiveFilters(filters) && " match"}
            </>
          )}
        </p>
        {chips.length > 0 && (
          <ul className="filter-chips" role="list" aria-label="Active filters">
            {chips.map((c) => (
              <li key={c.key}>
                <button type="button" className="filter-chip" onClick={() => update(c.clear)}>
                  <span>{c.label}</span>{" "}
                  <span className="visually-hidden">(remove filter)</span>
                  <CloseIcon size={10} />
                </button>
              </li>
            ))}
            {chips.length > 1 && (
              <li>
                <button type="button" className="button button--link" onClick={clearAll}>
                  Clear all
                </button>
              </li>
            )}
          </ul>
        )}
      </div>
    </search>
  );
};

export default ListingFilters;
