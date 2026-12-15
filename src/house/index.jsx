import { Link } from "react-router-dom";
import { formatPrice } from "../format";
import {
  cityOf,
  countryUrl,
  locationOf,
  photoSrcSet,
  photoUrl,
  HOUSE_SIZES,
  PHOTO_HEIGHT,
  PHOTO_WIDTH,
} from "../houses";
import PhotoCredit from "./PhotoCredit";
import { usePageTitle } from "../usePageTitle";

const House = ({ house }) => {
  usePageTitle(house.address);

  return (
    <article className="page house-page">
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link to={countryUrl(house.country)}>
          <span aria-hidden="true">←</span> Homes in {house.country}
        </Link>
      </nav>

      <header className="house-header">
        <hgroup className="page-heading">
          <h1>{house.address}</h1>
          <p>{locationOf(house)}</p>
        </hgroup>
        <p className="house-price">{formatPrice(house.price)}</p>
      </header>

      <figure className="house-figure">
        <img
          className="house-photo"
          src={photoUrl(house)}
          srcSet={photoSrcSet(house)}
          sizes={HOUSE_SIZES}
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
    </article>
  );
};

export default House;
