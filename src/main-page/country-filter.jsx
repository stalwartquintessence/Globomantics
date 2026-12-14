import { NavLink, useLocation } from "react-router-dom";
import { countriesOf, countryUrl } from "../houses";

// Country chips. Each one is a link, so it can be bookmarked and opened in
// a new tab; NavLink marks the current one with aria-current="page".
const CountryFilter = ({ allHouses }) => {
  const countries = countriesOf(allHouses ?? []);
  // Keep the current search and filters when switching country.
  const { search } = useLocation();

  return (
    <nav className="country-filter" aria-label="Browse by country">
      <ul role="list">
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
    </nav>
  );
};

export default CountryFilter;
