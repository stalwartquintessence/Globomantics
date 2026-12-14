import { applyFilters, hasActiveFilters, readFilters, typesOf } from "./filters";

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
  const f = readFilters(new URLSearchParams("price=cheap&beds=lots"));
  expect(f.price).toBeNull();
  expect(f.beds).toBeNull();
  expect(hasActiveFilters(f)).toBe(false);
});

test("lists the property types present, sorted", () => {
  expect(typesOf(homes)).toEqual(["Cabin", "House", "Townhouse", "Villa"]);
});
