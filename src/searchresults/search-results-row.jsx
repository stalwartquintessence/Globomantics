import React from "react";
import { useHistory } from "react-router-dom";
import "./search-results.css";
import { formatPrice } from "../format";

const SearchResultsRow = ({ house }) => {
  const history = useHistory();
  const setActive = () => {
    history.push(`/house/${house.id}`);
  };

  return (
    <tr onClick={setActive}>
      <td> {house.address}</td>
      <td>{formatPrice(house.price)}</td>
      <td> {house.likes}</td>
    </tr>
  );
};

export default SearchResultsRow;
