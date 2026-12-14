import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SearchResults from ".";
import { houses } from "../test/fixtures";
import { renderWithRouter } from "../test/renderWithRouter";

const renderAt = (url, props = {}) =>
  renderWithRouter(<SearchResults allHouses={houses} {...props} />, {
    path: "/searchresults/:country",
    url,
  });

test("lists only the homes in the country from the URL", () => {
  renderAt("/searchresults/Switzerland");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Homes in Switzerland"
  );
  expect(screen.getByRole("status")).toHaveTextContent("2 homes");
  const cards = screen.getAllByRole("article");
  expect(cards.map((c) => within(c).getByRole("heading").textContent)).toEqual([
    "12 Valley of Kings, Geneva",
    "89 Road of Forks, Bern",
  ]);
  expect(document.title).toBe("Homes in Switzerland · Globomantics");
});

test("each card links to its house", async () => {
  const user = userEvent.setup();
  renderAt("/searchresults/Switzerland");
  await user.click(screen.getByRole("link", { name: "89 Road of Forks, Bern" }));
  expect(screen.getByTestId("location")).toHaveTextContent("/house/2");
});

test("handles a country name with spaces", () => {
  renderAt("/searchresults/The%20Netherlands");
  expect(screen.getByRole("status")).toHaveTextContent("1 home");
});

test("shows an empty state for a country with no homes", () => {
  renderAt("/searchresults/Narnia");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "No homes in Narnia"
  );
  expect(screen.getByRole("link", { name: /browse all homes/i })).toHaveAttribute(
    "href",
    "/"
  );
  expect(document.title).toBe("No homes in Narnia · Globomantics");
});

test("shows placeholders while loading", () => {
  renderAt("/searchresults/Switzerland", { allHouses: [], status: "loading" });
  expect(screen.getByRole("status")).toHaveTextContent(/loading homes/i);
  expect(screen.queryByText(/no homes/i)).not.toBeInTheDocument();
});

test("filters within the country from the URL query", () => {
  renderAt("/searchresults/Switzerland?q=bern");
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByRole("status")).toHaveTextContent("1 home match");
  expect(screen.getByLabelText("Search")).toHaveValue("bern");
});

test("explains when nothing in the country matches", async () => {
  const user = userEvent.setup();
  renderAt("/searchresults/Switzerland?q=atlantis");
  expect(screen.getByRole("heading", { name: "No homes match" })).toBeInTheDocument();
  await user.click(screen.getAllByRole("button", { name: "Clear filters" })[0]);
  expect(screen.getAllByRole("article")).toHaveLength(2);
});
