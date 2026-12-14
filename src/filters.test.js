import {
  EMPTY_FILTERS,
  activeFilterChips,
  applyFilters,
  bedsLabel,
  countActiveFilters,
  hasActiveFilters,
  priceLabel,
  readFilters,
  typesLabel,
  typesOf,
  writeFilters,
} from "./filters";

const homes = [
  { id: 1, address: "3 Lantern Row, Zürich", city: "Zürich", country: "Switzerland", type: "Townhouse", bedrooms: 2, price: 1_200_000 },
  { id: 2, address: "9 Fern Hollow, Bergen", city: "Bergen", country: "Norway", type: "Cabin", bedrooms: 1, price: 180_000 },
  { id: 3, address: "40 Wren Close, Kyoto", city: "Kyoto", country: "Japan", type: "House", bedrooms: 4, price: 640_000 },
  { id: 4, address: "2 Alder Walk, Bergen", city: "Bergen", country: "Norway", type: "Villa", bedrooms: 6, price: 2_400_000 },
];

const filtered = (query) =>
  applyFilters(homes, readFilters(new URLSearchParams(query))).map((h) => h.id);

test("no filters returns everything", () => {
  expect(filtered("")).toEqual([1, 2, 3, 4]);
  expect(hasActiveFilters(readFilters(new URLSearchParams("")))).toBe(false);
});

test("search matches city, address, country and type, ignoring case and accents", () => {
  expect(filtered("q=zurich")).toEqual([1]);
  expect(filtered("q=BERGEN")).toEqual([2, 4]);
  expect(filtered("q=norway villa")).toEqual([4]);
  expect(filtered("q=wren")).toEqual([3]);
  expect(filtered("q=atlantis")).toEqual([]);
});

test("price ranges include the lower bound and exclude the upper", () => {
  expect(filtered("price=0-250000")).toEqual([2]);
  expect(filtered("price=500000-1000000")).toEqual([3]);
  expect(filtered("price=1000000-2000000")).toEqual([1]);
  expect(filtered("price=2000000-")).toEqual([4]);
});

test("bedrooms is a minimum", () => {
  expect(filtered("beds=2")).toEqual([1, 3, 4]);
  expect(filtered("beds=5")).toEqual([4]);
});

test("type matches exactly, and filters combine", () => {
  expect(filtered("type=Cabin")).toEqual([2]);
  expect(filtered("q=bergen&beds=3")).toEqual([4]);
  expect(filtered("q=bergen&type=Cabin&price=0-250000")).toEqual([2]);
});

test("ignores values it doesn't recognise", () => {
  const f = readFilters(new URLSearchParams("price=cheap&beds=lots&minPrice=-5"));
  expect(f.minPrice).toBeNull();
  expect(f.maxPrice).toBeNull();
  expect(f.beds).toBeNull();
  expect(hasActiveFilters(f)).toBe(false);
});

test("reads min/max price and several types", () => {
  const f = readFilters(new URLSearchParams("minPrice=500000&maxPrice=2500000&type=Villa,Cabin"));
  expect(f).toMatchObject({ minPrice: 500000, maxPrice: 2500000, types: ["Villa", "Cabin"] });
  expect(applyFilters(homes, f).map((h) => h.id)).toEqual([4]);
  expect(filtered("type=Villa,Cabin")).toEqual([2, 4]);
});

test("a maximum at or below the minimum is ignored", () => {
  const f = readFilters(new URLSearchParams("minPrice=900000&maxPrice=500000"));
  expect(f.maxPrice).toBeNull();
});

test("writes changes back to the URL and drops the old price format", () => {
  const next = writeFilters(new URLSearchParams("price=0-250000&q=bergen"), {
    beds: 2,
    types: ["Cabin", "Villa"],
  });
  expect(Object.fromEntries(next)).toEqual({
    q: "bergen",
    maxPrice: "250000",
    beds: "2",
    type: "Cabin,Villa",
  });
  expect(Object.fromEntries(writeFilters(next, EMPTY_FILTERS))).toEqual({});
});

test("except leaves one filter out, for option counts", () => {
  const f = readFilters(new URLSearchParams("type=Cabin&beds=4"));
  expect(applyFilters(homes, f).map((h) => h.id)).toEqual([]);
  expect(applyFilters(homes, f, { except: "types" }).map((h) => h.id)).toEqual([3, 4]);
  expect(applyFilters(homes, f, { except: "beds" }).map((h) => h.id)).toEqual([2]);
});

test("labels read like words", () => {
  expect(priceLabel({ minPrice: null, maxPrice: null })).toBe("Any price");
  expect(priceLabel({ minPrice: 450000, maxPrice: 1250000 })).toBe("$450k – $1.25M");
  expect(priceLabel({ minPrice: 2000000, maxPrice: null })).toBe("$2M+");
  expect(priceLabel({ minPrice: null, maxPrice: 300000 })).toBe("Up to $300k");
  expect(bedsLabel(null)).toBe("Any");
  expect(bedsLabel(1)).toBe("1+ bedroom");
  expect(bedsLabel(3)).toBe("3+ bedrooms");
  expect(typesLabel([])).toBe("Any type");
  expect(typesLabel(["Villa", "Chalet", "Cabin"])).toBe("Villa +2");
});

test("one removable chip per active filter, and a count for the badge", () => {
  const f = readFilters(new URLSearchParams("q=oslo&minPrice=500000&beds=2&type=Villa,Cabin"));
  expect(activeFilterChips(f).map((c) => c.label)).toEqual([
    "“oslo”",
    "$500k+",
    "2+ bedrooms",
    "Villa",
    "Cabin",
  ]);
  expect(activeFilterChips(f).find((c) => c.label === "Villa").clear).toEqual({ types: ["Cabin"] });
  expect(countActiveFilters(f)).toBe(4);
});

test("lists the property types present, sorted", () => {
  expect(typesOf(homes)).toEqual(["Cabin", "House", "Townhouse", "Villa"]);
});
