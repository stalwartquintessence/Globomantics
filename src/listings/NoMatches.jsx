import { useSearchParams } from "react-router-dom";

const NoMatches = () => {
  const [, setSearchParams] = useSearchParams();
  return (
    <div className="empty-state">
      <h2>No homes match</h2>
      <p>Try a different search, or widen the price or bedroom filters.</p>
      <button
        type="button"
        className="button button--secondary"
        onClick={() => setSearchParams({})}
      >
        Clear filters
      </button>
    </div>
  );
};

export default NoMatches;
