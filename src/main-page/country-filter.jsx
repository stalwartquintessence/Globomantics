import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { countriesOf, countryUrl } from "../houses";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const Chevron = ({ direction }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path
      d={direction === "start" ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5"}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// Country chips. Each one is a link, so it can be bookmarked and opened in
// a new tab; NavLink marks the current one with aria-current="page".
//
// The row scrolls sideways without a visible scrollbar. Edge fades and,
// for mouse users, arrow buttons show which way there is more to see.
// Keyboard users don't need the arrows: focusing a chip scrolls it into
// view. Touch users swipe.
const CountryFilter = ({ allHouses }) => {
  const countries = countriesOf(allHouses ?? []);
  // Keep the current search and filters when switching country.
  const { pathname, search } = useLocation();
  const listRef = useRef(null);
  const [more, setMore] = useState({ start: false, end: false });

  // Watch the first and last chip: if either isn't fully visible, there is
  // more to scroll to on that side.
  useEffect(() => {
    const list = listRef.current;
    if (!list || !("IntersectionObserver" in window)) return undefined;
    const first = list.firstElementChild;
    const last = list.lastElementChild;
    const observer = new IntersectionObserver(
      (entries) => {
        setMore((prev) => {
          const next = { ...prev };
          for (const { target, intersectionRatio } of entries) {
            if (target === first) next.start = intersectionRatio < 1;
            if (target === last) next.end = intersectionRatio < 1;
          }
          return next;
        });
      },
      // The 1px margin stops sub-pixel widths from counting as cut off.
      { root: list, threshold: 1, rootMargin: "1px" }
    );
    observer.observe(first);
    if (last !== first) observer.observe(last);
    return () => observer.disconnect();
  }, [countries.length]);

  // Bring the current country's chip into view, e.g. after following a
  // link to a country near the end of the list.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector('[aria-current="page"]');
    if (!list || !current) return;
    const chip = current.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    if (chip.left < box.left || chip.right > box.right) {
      list.scrollTo({
        left: list.scrollLeft + chip.left - box.left - (box.width - chip.width) / 2,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
  }, [pathname, countries.length]);

  const scrollByPage = (direction) => {
    const list = listRef.current;
    list.scrollBy({
      left: (direction === "start" ? -1 : 1) * list.clientWidth * 0.8,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const classes = ["country-filter"];
  if (more.start) classes.push("country-filter--more-start");
  if (more.end) classes.push("country-filter--more-end");

  return (
    <nav className={classes.join(" ")} aria-label="Browse by country">
      {/* Mouse helpers only: out of the tab order and hidden from screen
          readers, which reach every chip directly. */}
      <button
        type="button"
        className="country-filter__arrow country-filter__arrow--start"
        onClick={() => scrollByPage("start")}
        tabIndex={-1}
        aria-hidden="true"
        hidden={!more.start}
      >
        <Chevron direction="start" />
      </button>
      <ul role="list" ref={listRef}>
        <li>
          <NavLink to={{ pathname: "/", search }} end className="chip">
            All homes
          </NavLink>
        </li>
        {countries.map((country) => (
          <li key={country}>
            <NavLink to={{ pathname: countryUrl(country), search }} className="chip">
              {country}
            </NavLink>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="country-filter__arrow country-filter__arrow--end"
        onClick={() => scrollByPage("end")}
        tabIndex={-1}
        aria-hidden="true"
        hidden={!more.end}
      >
        <Chevron direction="end" />
      </button>
    </nav>
  );
};

export default CountryFilter;
