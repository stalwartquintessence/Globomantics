import React from "react";
import { useHistory } from "react-router-dom";

const HouseFilter = ({ allHouses }) => {
  const history = useHistory();

  const countries = allHouses
    ? Array.from(new Set(allHouses.map((h) => h.country)))
    : [];

  const onSearchChange = (e) => {
    const country = e.target.value;
    if (!country) return;
    history.push(`/searchresults/${encodeURIComponent(country)}`);
  };

  return (
    <div className="row mt-3">
      <div className="offset-md-2 col-md-4">
        <label htmlFor="country-filter">
          Look for your dream house in this country
        </label>
      </div>
      <div className="col-md-4 mb-3">
        <select
          id="country-filter"
          className="form-select"
          defaultValue=""
          onChange={onSearchChange}
        >
          <option value="" disabled>
            Select country
          </option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default HouseFilter;
