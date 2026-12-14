import { Link } from "react-router-dom";
import Inquiry from "./Inquiry";
import { formatPrice } from "../format";
import {
  cityOf,
  countryUrl,
  locationOf,
  photoSrcSet,
  photoUrl,
  PHOTO_HEIGHT,
  PHOTO_WIDTH,
} from "../houses";
import PhotoCredit from "./PhotoCredit";
import { usePageTitle } from "../usePageTitle";

const House = ({ house }) => {
  usePageTitle(house.address);

  // The phone layout has a bottom bar whose button jumps to the form;
  // focusing the first field also scrolls it into view.
  const goToInquiry = () => document.getElementById("name")?.focus();

  return (
    <article className="page house-page">
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link to={countryUrl(house.country)}>
          <span aria-hidden="true">←</span> Homes in {house.country}
        </Link>
      </nav>

      <hgroup className="page-heading">
        <h1>{house.address}</h1>
        <p>{locationOf(house)}</p>
      </hgroup>

      <div className="house-layout">
        <div className="house-main stack-lg">
          <figure className="house-figure">
            <img
              className="house-photo"
              src={photoUrl(house)}
              srcSet={photoSrcSet(house)}
              sizes="(min-width: 56rem) 760px, 100vw"
              alt={`${house.type ?? "House"} at ${house.address}`}
              width={PHOTO_WIDTH}
              height={PHOTO_HEIGHT}
              fetchPriority="high"
            />
            {house.credit && <PhotoCredit credit={house.credit} />}
          </figure>
          <section aria-labelledby="about-home" className="stack">
            <h2 id="about-home">About this home</h2>
            <p className="house-description">{house.description}</p>
          </section>
          <dl className="house-facts">
            <div>
              <dt>Asking price</dt>
              <dd>{formatPrice(house.price)}</dd>
            </div>
            {house.type && (
              <div>
                <dt>Type</dt>
                <dd>{house.type}</dd>
              </div>
            )}
            {house.bedrooms && (
              <div>
                <dt>Bedrooms</dt>
                <dd>{house.bedrooms}</dd>
              </div>
            )}
            <div>
              <dt>City</dt>
              <dd>{cityOf(house)}</dd>
            </div>
            <div>
              <dt>Country</dt>
              <dd>{house.country}</dd>
            </div>
          </dl>
        </div>

        <aside className="contact-card" aria-labelledby="contact-heading">
          <p className="contact-price">{formatPrice(house.price)}</p>
          <h2 id="contact-heading">Ask about this home</h2>
          <p className="contact-hint">
            Send a message and we'll get back to you by email.
          </p>
          <Inquiry house={house} labelledBy="contact-heading" />
        </aside>
      </div>

      <div className="mobile-contact-bar">
        <p>
          <strong>{formatPrice(house.price)}</strong>
          <span>{cityOf(house)}</span>
        </p>
        <button type="button" className="button" onClick={goToInquiry}>
          Contact agent
        </button>
      </div>
    </article>
  );
};

export default House;
