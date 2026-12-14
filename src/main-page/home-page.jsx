import { useSearchParams } from "react-router-dom";
import ListingCard from "../listings/ListingCard";
import ListingFilters from "../listings/ListingFilters";
import ListingGrid, { FeaturedSkeleton, ListingGridSkeleton } from "../listings/ListingGrid";
import { applyFilters, hasActiveFilters, readFilters } from "../filters";
import { countriesOf } from "../houses";
import { usePageTitle } from "../usePageTitle";
import LoadError from "./load-error";
import NoMatches from "../listings/NoMatches";

const HomePage = ({ allHouses, featuredHouse, status }) => {
  usePageTitle();
  const [searchParams] = useSearchParams();
  const filters = readFilters(searchParams);
  const filtering = hasActiveFilters(filters);
  const matches = applyFilters(allHouses, filters);
  const countryCount = countriesOf(allHouses).length;

  return (
    <div className="page stack-xl">
      <section className="hero">
        <h1>Find your dream home, anywhere in the world</h1>
        <p>
          {status === "ready"
            ? `${allHouses.length} hand-picked homes in ${countryCount} countries.`
            : "Hand-picked homes all over the world."}
        </p>
      </section>

      {status === "error" && <LoadError />}
      {status === "loading" && (
        // Same shapes as the loaded page, so nothing jumps when homes arrive.
        <>
          <ListingFilters houses={[]} resultCount={0} loading />
          <FeaturedSkeleton />
          <ListingGridSkeleton announce={false} />
        </>
      )}
      {status === "ready" && (
        <>
          <ListingFilters houses={allHouses} resultCount={matches.length} />
          {filtering ? (
            <section aria-labelledby="search-results" className="stack">
              <h2 id="search-results" className="visually-hidden">
                Search results
              </h2>
              {matches.length ? <ListingGrid houses={matches} priorityCount={2} /> : <NoMatches />}
            </section>
          ) : (
            <>
              {featuredHouse && (
                <div className="featured-slot">
                  <ListingCard house={featuredHouse} featured priority />
                </div>
              )}
              <section aria-labelledby="all-homes" className="stack">
                <h2 id="all-homes">More homes</h2>
                <ListingGrid houses={matches.filter((h) => h !== featuredHouse)} />
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default HomePage;
