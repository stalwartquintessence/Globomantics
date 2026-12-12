import "./house.css";
import { useState } from "react";
import emailIcon from "./mail.png";
import Inquiry from "./Inquiry";
import { formatPrice } from "../format";

const House = ({ house }) => {
  const [inquiryShown, setInquiryShown] = useState(false);
  const inquiryClick = () => {
    setInquiryShown(!inquiryShown);
  };

  return (
    <div>
      <div className="row mt-2">
        <h5 className="col-md-12"> {house.country} </h5>
      </div>
      <div className="row">
        <h3 className="col-md-12"> {house.address} </h3>
      </div>
      <div className="row">
        <div className="col-md-7">
          <img
            src={`${import.meta.env.BASE_URL}images/${house.photo}.jpeg`}
            alt={`House at ${house.address}`}
            className="img-fluid"
          />
        </div>
        <div className="col-md-5">
          <p className="price">{formatPrice(house.price)}</p>
          <p> {house.description}</p>
          <button
            type="button"
            className="btn btn-link p-0"
            onClick={inquiryClick}
            aria-expanded={inquiryShown}
            aria-label={inquiryShown ? "Hide inquiry form" : "Ask about this house"}
          >
            <img src={emailIcon} height="50" alt="" />
          </button>

          {inquiryShown && <Inquiry house={house} />}
        </div>
      </div>
    </div>
  );
};

export default House;
