import { formatPrice } from "./format";

test("formats prices as whole US dollars", () => {
  expect(formatPrice(900000)).toBe("$900,000");
  expect(formatPrice(200500)).toBe("$200,500");
});
