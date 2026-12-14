// Small helpers shared by the pages that show houses.

const base = import.meta.env.BASE_URL;

export const photoUrl = (house) => `${base}images/${house.photo}.jpeg`;

// Addresses end with the city, e.g. "12 Valley of Kings, Geneva".
export const cityOf = (house) => house.address.split(",").at(-1).trim();

export const locationOf = (house) => `${cityOf(house)}, ${house.country}`;

export const houseUrl = (house) => `/house/${house.id}`;

export const countryUrl = (country) =>
  `/searchresults/${encodeURIComponent(country)}`;

export const countriesOf = (houses) =>
  Array.from(new Set(houses.map((h) => h.country))).sort();

// The source photos are all about 3:2; these are passed as width/height
// so the browser reserves the right space before they load.
export const PHOTO_WIDTH = 600;
export const PHOTO_HEIGHT = 400;
