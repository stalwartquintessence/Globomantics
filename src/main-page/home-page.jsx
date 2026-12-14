import ListingCard from "../listings/ListingCard";
import ListingGrid, { ListingGridSkeleton } from "../listings/ListingGrid";
import { usePageTitle } from "../usePageTitle";
import LoadError from "./load-error";

const HomePage = ({ allHouses, featuredHouse, status }) => {
  usePageTitle();
  const others = allHouses.filter((h) => h !== featuredHouse);

  return (
    <div className="page stack-xl">
      <section className="hero">
        <h1>Find your dream home, anywhere in the world</h1>
        <p>Hand-picked houses for sale across Europe.</p>
      </section>

      {status === "error" && <LoadError />}
      {status === "loading" && <ListingGridSkeleton />}
      {status === "ready" && (
        <>
          {featuredHouse && (
            <div className="featured-slot">
              <ListingCard house={featuredHouse} featured priority />
            </div>
          )}
          <section aria-labelledby="all-homes" className="stack">
            <h2 id="all-homes">More homes</h2>
            <ListingGrid houses={others} />
          </section>
        </>
      )}
    </div>
  );
};

export default HomePage;
