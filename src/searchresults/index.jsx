import { useParams } from "react-router-dom";
import ListingGrid, { ListingGridSkeleton } from "../listings/ListingGrid";
import LoadError from "../main-page/load-error";
import NotFound from "../main-page/not-found";
import { usePageTitle } from "../usePageTitle";

const SearchResults = ({ allHouses, status = "ready" }) => {
  const { country } = useParams();
  const filteredHouses = allHouses.filter((h) => h.country === country);
  const noResults = status === "ready" && filteredHouses.length === 0;
  // Parent effects run after child effects, so set the same title the
  // empty state would, or this one would win.
  usePageTitle(noResults ? `No homes in ${country}` : `Homes in ${country}`);

  if (noResults) {
    return (
      <NotFound
        title={`No homes in ${country}`}
        message="We don't have any listings there right now."
      />
    );
  }

  return (
    <div className="page stack-lg">
      <hgroup className="page-heading">
        <h1>Homes in {country}</h1>
        {status === "ready" && (
          <p>
            {filteredHouses.length} {filteredHouses.length === 1 ? "home" : "homes"}
          </p>
        )}
      </hgroup>
      {status === "error" && <LoadError />}
      {status === "loading" && <ListingGridSkeleton />}
      {status === "ready" && <ListingGrid houses={filteredHouses} priorityCount={2} />}
    </div>
  );
};

export default SearchResults;
