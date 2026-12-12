import React from "react";
import { useNavigate } from "react-router-dom";
import "./search-results.css";
import { formatPrice } from "../format";

const SearchResultsRow = ({ house }) => {
  const navigate = useNavigate();
  const setActive = () => {
    navigate(`/house/${house.id}`);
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
