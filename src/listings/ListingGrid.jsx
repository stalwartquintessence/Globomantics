import ListingCard from "./ListingCard";

// `headingLevel` keeps the page outline in order: cards are h3 under a
// section's h2, or h2 when they sit straight under the page's h1.
const ListingGrid = ({ houses, priorityCount = 0, headingLevel = 3 }) => (
  <ul className="listing-grid" role="list">
    {houses.map((house, i) => (
      <li key={house.id}>
        <ListingCard house={house} priority={i < priorityCount} headingLevel={headingLevel} />
      </li>
    ))}
  </ul>
);

// Placeholder cards shown while houses.json loads, laid out like the real
// grid so nothing moves when the homes arrive.
export const ListingGridSkeleton = ({ count = 8, announce = true }) => (
  <>
    {announce && (
      <p className="visually-hidden" role="status">
        Loading homes…
      </p>
    )}
    <ul className="listing-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="listing-skeleton">
          <div className="skeleton skeleton--photo" />
          <div className="skeleton skeleton--line" />
          <div className="skeleton skeleton--line skeleton--short" />
        </li>
      ))}
    </ul>
  </>
);

// Placeholder for the featured card, same size and layout as the real one.
export const FeaturedSkeleton = () => (
  <div className="featured-slot" aria-hidden="true">
    <div className="listing-card listing-card--featured">
      <div className="skeleton skeleton--photo" />
      <div className="skeleton-lines">
        <div className="skeleton skeleton--line skeleton--short" />
        <div className="skeleton skeleton--title" />
        <div className="skeleton skeleton--line" />
        <div className="skeleton skeleton--line" />
        <div className="skeleton skeleton--line skeleton--short" />
      </div>
    </div>
  </div>
);

export default ListingGrid;
