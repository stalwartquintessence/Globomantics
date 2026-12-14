import { Link } from "react-router-dom";
import { formatPrice } from "../format";
import {
  houseUrl,
  locationOf,
  photoUrl,
  PHOTO_HEIGHT,
  PHOTO_WIDTH,
} from "../houses";

// One house in a grid. The whole card is clickable through the heading
// link (stretched with ::after), so there is a single link per card for
// keyboard and screen-reader users.
const ListingCard = ({ house, featured = false, priority = false }) => (
  <article className={featured ? "listing-card listing-card--featured" : "listing-card"}>
    <img
      src={photoUrl(house)}
      alt=""
      width={PHOTO_WIDTH}
      height={PHOTO_HEIGHT}
      loading={priority ? undefined : "lazy"}
      fetchPriority={priority ? "high" : undefined}
    />
    {featured ? (
      <hgroup>
        <p className="listing-badge">Featured home</p>
        <h2>
          <Link className="card-link" to={houseUrl(house)}>
            {house.address}
          </Link>
        </h2>
      </hgroup>
    ) : (
      <h3>
        <Link className="card-link" to={houseUrl(house)}>
          {house.address}
        </Link>
      </h3>
    )}
    <div>
      <p className="listing-location">{locationOf(house)}</p>
      {featured && <p className="listing-description">{house.description}</p>}
      <p className="listing-price">{formatPrice(house.price)}</p>
    </div>
  </article>
);

export default ListingCard;
