// Small helpers shared by the pages that show houses.

const base = import.meta.env.BASE_URL;

// Every photo exists at two widths: images/<photo>-512.webp for cards and
// images/<photo>-1024.webp for the house page.
export const photoUrl = (house, size = 1024) =>
  `${base}images/${house.photo}-${size}.webp`;

export const photoSrcSet = (house) =>
  `${photoUrl(house, 512)} 512w, ${photoUrl(house, 1024)} 1024w`;

export const cityOf = (house) =>
  house.city ?? house.address.split(",").at(-1).trim();

export const locationOf = (house) => `${cityOf(house)}, ${house.country}`;

export const summaryOf = (house) =>
  [house.type, house.bedrooms && `${house.bedrooms} ${house.bedrooms === 1 ? "bedroom" : "bedrooms"}`]
    .filter(Boolean)
    .join(" · ");

export const houseUrl = (house) => `/house/${house.id}`;

export const countryUrl = (country) =>
  `/searchresults/${encodeURIComponent(country)}`;

export const countriesOf = (houses) =>
  Array.from(new Set(houses.map((h) => h.country))).sort((a, b) =>
    a.localeCompare(b)
  );

// Photos are cropped to 3:2; these are passed as width/height so the
// browser reserves the right space before they load.
export const PHOTO_WIDTH = 1024;
export const PHOTO_HEIGHT = 683;
