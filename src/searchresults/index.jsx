import { useParams, useSearchParams } from "react-router-dom";
import ListingFilters from "../listings/ListingFilters";
import ListingGrid, { ListingGridSkeleton } from "../listings/ListingGrid";
import NoMatches from "../listings/NoMatches";
import LoadError from "../main-page/load-error";
import NotFound from "../main-page/not-found";
import { applyFilters, readFilters, typesOf } from "../filters";
import { usePageTitle } from "../usePageTitle";

const SearchResults = ({ allHouses, status = "ready" }) => {
  const { country } = useParams();
  const [searchParams] = useSearchParams();
  const inCountry = allHouses.filter((h) => h.country === country);
  const matches = applyFilters(inCountry, readFilters(searchParams));
  const noResults = status === "ready" && inCountry.length === 0;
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
      <h1>Homes in {country}</h1>
      {status === "error" && <LoadError />}
      {status === "loading" && <ListingGridSkeleton />}
      {status === "ready" && (
        <>
          <ListingFilters types={typesOf(inCountry)} resultCount={matches.length} />
          {matches.length ? (
            <ListingGrid houses={matches} priorityCount={2} />
          ) : (
            <NoMatches />
          )}
        </>
      )}
    </div>
  );
};

export default SearchResults;
