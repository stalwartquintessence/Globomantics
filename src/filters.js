// Search and filter state lives in the URL (?q=&price=&beds=&type=), so a
// filtered view can be bookmarked, shared and restored with Back.

export const PRICE_RANGES = [
  { value: "0-250000", label: "Under $250k", min: 0, max: 250000 },
  { value: "250000-500000", label: "$250k – $500k", min: 250000, max: 500000 },
  { value: "500000-1000000", label: "$500k – $1M", min: 500000, max: 1000000 },
  { value: "1000000-2000000", label: "$1M – $2M", min: 1000000, max: 2000000 },
  { value: "2000000-", label: "$2M and up", min: 2000000, max: Infinity },
];

export const BEDROOM_OPTIONS = [1, 2, 3, 4, 5];

// Case- and accent-insensitive, so "zurich" finds "Zürich".
const normalize = (s) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export const readFilters = (searchParams) => {
  const beds = parseInt(searchParams.get("beds") ?? "", 10);
  return {
    q: searchParams.get("q") ?? "",
    price: PRICE_RANGES.find((r) => r.value === searchParams.get("price")) ?? null,
    beds: BEDROOM_OPTIONS.includes(beds) ? beds : null,
    type: searchParams.get("type") || null,
  };
};

export const hasActiveFilters = (f) =>
  Boolean(f.q.trim() || f.price || f.beds || f.type);

export const applyFilters = (houses, f) => {
  const words = normalize(f.q).split(/\s+/).filter(Boolean);
  return houses.filter((h) => {
    if (f.price && !(h.price >= f.price.min && h.price < f.price.max)) return false;
    if (f.beds && !(h.bedrooms >= f.beds)) return false;
    if (f.type && h.type !== f.type) return false;
    if (words.length) {
      const haystack = normalize([h.address, h.city, h.country, h.type].join(" "));
      if (!words.every((w) => haystack.includes(w))) return false;
    }
    return true;
  });
};

export const typesOf = (houses) =>
  Array.from(new Set(houses.map((h) => h.type).filter(Boolean))).sort();
