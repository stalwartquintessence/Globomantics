// Small helpers shared by the pages that show houses.

const base = import.meta.env.BASE_URL;

// Every photo exists at three widths (512, 768 and 1024px), so each
// screen can download the smallest one that still looks sharp.
export const photoUrl = (house, size = 1024) =>
  `${base}images/${house.photo}-${size}.webp`;

export const photoSrcSet = (house) =>
  [512, 768, 1024].map((w) => `${photoUrl(house, w)} ${w}w`).join(", ");

// How wide each kind of photo is drawn, for the browser's pick from
// srcset. Cards: 3-4 per row on wide screens, 2 on tablets, 1 on phones.
export const CARD_SIZES = "(min-width: 64rem) 300px, (min-width: 40rem) 45vw, 100vw";
export const FEATURED_SIZES = "(min-width: 64rem) 640px, 100vw";
export const HOUSE_SIZES = "(min-width: 56rem) 760px, 100vw";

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
