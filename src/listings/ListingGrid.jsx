import ListingCard from "./ListingCard";

const ListingGrid = ({ houses, priorityCount = 0 }) => (
  <ul className="listing-grid" role="list">
    {houses.map((house, i) => (
      <li key={house.id}>
        <ListingCard house={house} priority={i < priorityCount} />
      </li>
    ))}
  </ul>
);

// Placeholder cards shown while houses.json loads.
export const ListingGridSkeleton = ({ count = 4 }) => (
  <>
    <p className="visually-hidden" role="status">
      Loading homes…
    </p>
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

export default ListingGrid;
