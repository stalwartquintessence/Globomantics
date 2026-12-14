// Search and filter state lives in the URL, so a filtered view can be
// bookmarked, shared and restored with Back:
//   ?q=bergen&minPrice=500000&maxPrice=1000000&beds=3&type=Villa,Chalet
// Old links that used ?price=<min>-<max> still work.

// Slider stops for the price filter. Prices cluster at the low end, so
// the stops get wider as prices rise. The last stop means "and up".
export const PRICE_STEPS = [
  0, 100_000, 150_000, 200_000, 250_000, 300_000, 400_000, 500_000, 600_000,
  750_000, 1_000_000, 1_250_000, 1_500_000, 2_000_000, 2_500_000, 3_000_000,
  4_000_000, 5_000_000,
];

export const BEDROOM_OPTIONS = [1, 2, 3, 4, 5];

const toCount = (value) => {
  const n = parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};

export const readFilters = (searchParams) => {
  let minPrice = toCount(searchParams.get("minPrice"));
  let maxPrice = toCount(searchParams.get("maxPrice"));

  const legacy = /^(\d+)-(\d*)$/.exec(searchParams.get("price") ?? "");
  if (legacy && minPrice === null && maxPrice === null) {
    minPrice = toCount(legacy[1]);
    maxPrice = toCount(legacy[2]);
  }
  if (minPrice !== null && maxPrice !== null && maxPrice <= minPrice) {
    maxPrice = null;
  }

  const beds = toCount(searchParams.get("beds"));
  const types = (searchParams.get("type") ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    q: searchParams.get("q") ?? "",
    minPrice,
    maxPrice,
    beds: BEDROOM_OPTIONS.includes(beds) ? beds : null,
    types: Array.from(new Set(types)),
  };
};

// Returns new URL parameters with `changes` applied. A null, empty string
// or empty list removes that parameter.
export const writeFilters = (searchParams, changes) => {
  const next = new URLSearchParams(searchParams);
  next.delete("price"); // the old format is rewritten on the first change
  const current = readFilters(searchParams);
  const merged = { ...current, ...changes };
  const set = (key, value) => {
    if (value === null || value === undefined || value === "") next.delete(key);
    else next.set(key, String(value));
  };
  set("q", merged.q);
  set("minPrice", merged.minPrice);
  set("maxPrice", merged.maxPrice);
  set("beds", merged.beds);
  set("type", merged.types.length ? merged.types.join(",") : null);
  return next;
};

export const EMPTY_FILTERS = { q: "", minPrice: null, maxPrice: null, beds: null, types: [] };

export const hasActiveFilters = (f) =>
  Boolean(f.q.trim() || f.minPrice || f.maxPrice || f.beds || f.types.length);

// How many filters (not counting the search text) are on, for the badge on
// the phone "Filters" button.
export const countActiveFilters = (f) =>
  (f.minPrice || f.maxPrice ? 1 : 0) + (f.beds ? 1 : 0) + f.types.length;

// Case- and accent-insensitive, so "zurich" finds "Zürich".
const normalize = (s) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

// `except` leaves one filter out. Option counts use it, so each option
// shows how many homes you'd get if you picked it.
export const applyFilters = (houses, f, { except } = {}) => {
  const words = normalize(f.q).split(/\s+/).filter(Boolean);
  return houses.filter((h) => {
    if (except !== "price") {
      if (f.minPrice && h.price < f.minPrice) return false;
      if (f.maxPrice && h.price >= f.maxPrice) return false;
    }
    if (except !== "beds" && f.beds && !(h.bedrooms >= f.beds)) return false;
    if (except !== "types" && f.types.length && !f.types.includes(h.type)) return false;
    if (words.length) {
      const haystack = normalize([h.address, h.city, h.country, h.type].join(" "));
      if (!words.every((w) => haystack.includes(w))) return false;
    }
    return true;
  });
};

export const typesOf = (houses) =>
  Array.from(new Set(houses.map((h) => h.type).filter(Boolean))).sort();

// "$450k", "$1.25M", "$5M"
export const formatShortPrice = (n) => {
  if (n >= 1_000_000) {
    return `$${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
  }
  return `$${Math.round(n / 1000)}k`;
};

export const priceLabel = ({ minPrice, maxPrice }) => {
  if (minPrice && maxPrice) return `${formatShortPrice(minPrice)} – ${formatShortPrice(maxPrice)}`;
  if (minPrice) return `${formatShortPrice(minPrice)}+`;
  if (maxPrice) return `Up to ${formatShortPrice(maxPrice)}`;
  return "Any price";
};

export const bedsLabel = (beds) =>
  beds ? `${beds}+ ${beds === 1 ? "bedroom" : "bedrooms"}` : "Any";

export const typesLabel = (types) => {
  if (!types.length) return "Any type";
  if (types.length === 1) return types[0];
  return `${types[0]} +${types.length - 1}`;
};

// The removable chips under the search bar.
export const activeFilterChips = (f) => {
  const chips = [];
  if (f.q.trim()) chips.push({ key: "q", label: `“${f.q.trim()}”`, clear: { q: "" } });
  if (f.minPrice || f.maxPrice) {
    chips.push({ key: "price", label: priceLabel(f), clear: { minPrice: null, maxPrice: null } });
  }
  if (f.beds) chips.push({ key: "beds", label: bedsLabel(f.beds), clear: { beds: null } });
  for (const t of f.types) {
    chips.push({ key: `type-${t}`, label: t, clear: { types: f.types.filter((x) => x !== t) } });
  }
  return chips;
};
