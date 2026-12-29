import { avatarColor, groupByDate, initials, listTime, matches, replyLink, timeAgo } from "./inboxUtils";

const now = new Date(2026, 11, 28, 18, 0); // Mon 28 Dec 2026, 6 PM, local time
const at = (...args) => new Date(...args).toISOString();

test("list times read like Gmail's: time today, date this year, short date before", () => {
  expect(listTime(at(2026, 11, 28, 9, 5), now)).toBe("9:05 AM");
  expect(listTime(at(2026, 11, 27, 23, 0), now)).toBe("Dec 27");
  expect(listTime(at(2025, 5, 3), now)).toBe("6/3/25");
});

test("how long ago, up to a month", () => {
  expect(timeAgo(at(2026, 11, 28, 17, 59, 30), now)).toBe("just now");
  expect(timeAgo(at(2026, 11, 28, 16, 0), now)).toBe("2 hours ago");
  expect(timeAgo(at(2026, 11, 27, 18, 0), now)).toBe("yesterday");
  expect(timeAgo(at(2026, 9, 1), now)).toBeNull();
});

test("groups a newest-first list by date, like Outlook", () => {
  const items = [
    at(2026, 11, 28, 10),
    at(2026, 11, 28, 8),
    at(2026, 11, 27, 12),
    at(2026, 11, 24),
    at(2026, 5, 1),
    at(2025, 1, 1),
  ].map((created_at, id) => ({ id, created_at }));
  expect(groupByDate(items, now).map((g) => [g.label, g.items.length])).toEqual([
    ["Today", 2],
    ["Yesterday", 1],
    ["This week", 1],
    ["Earlier this year", 1],
    ["Older", 1],
  ]);
});

test("initials from a name", () => {
  expect(initials("Ada Lovelace")).toBe("AL");
  expect(initials("  grace  brewster murray hopper ")).toBe("GH");
  expect(initials("Cher")).toBe("C");
  expect(initials("")).toBe("?");
});

// WCAG relative luminance and contrast ratio.
const luminance = (hex) => {
  const [r, g, b] = hex.match(/\w\w/g).map((c) => {
    const v = parseInt(c, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrastWithWhite = (hex) => 1.05 / (luminance(hex) + 0.05);

test("avatar colours are stable per person and keep white initials readable", () => {
  expect(avatarColor("ada@example.test")).toBe(avatarColor("ADA@example.test"));
  const colours = new Set(Array.from({ length: 200 }, (_, i) => avatarColor(`person${i}@example.test`)));
  expect(colours.size).toBeGreaterThan(4);
  colours.forEach((c) => expect(contrastWithWhite(c)).toBeGreaterThanOrEqual(4.5));
});

test("search looks at name, email, home and message, ignoring case", () => {
  const item = { name: "Ada", email: "ada@example.test", house_address: "6 Amber Hollow, Bergen", message: "Garden?" };
  expect(matches(item, "BERGEN")).toBe(true);
  expect(matches(item, "garden")).toBe(true);
  expect(matches(item, "  ")).toBe(true);
  expect(matches(item, "oslo")).toBe(false);
});

test("reply opens an email with a Re: subject", () => {
  expect(replyLink({ email: "a@b.test", house_address: "1 Elm St" })).toBe(
    "mailto:a%40b.test?subject=Re%3A%20Your%20inquiry%20about%201%20Elm%20St"
  );
  expect(replyLink({ email: "a@b.test" })).toBe("mailto:a%40b.test?subject=Re%3A%20Your%20inquiry");
});
