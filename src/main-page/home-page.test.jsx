import { screen, within } from "@testing-library/react";
import HomePage from "./home-page";
import { houses } from "../test/fixtures";
import { renderWithRouter } from "../test/renderWithRouter";

const [featured, ...others] = houses;

test("shows the featured home first, then the other homes as cards", () => {
  renderWithRouter(
    <HomePage allHouses={houses} featuredHouse={featured} status="ready" />
  );

  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/dream home/i);
  expect(screen.getByText("Featured home")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: featured.address })).toHaveAttribute(
    "href",
    `/house/${featured.id}`
  );

  const more = screen.getByRole("region", { name: "More homes" });
  const cards = within(more).getAllByRole("article");
  expect(cards).toHaveLength(others.length);
  // The featured home isn't repeated in the grid.
  expect(within(more).queryByText(featured.address)).not.toBeInTheDocument();
  expect(within(cards[0]).getByText("$500,000")).toBeInTheDocument();
  expect(within(cards[0]).getByText("Bern, Switzerland")).toBeInTheDocument();
});

test("shows placeholders and announces loading", () => {
  renderWithRouter(<HomePage allHouses={[]} status="loading" />);
  expect(screen.getByRole("status")).toHaveTextContent(/loading homes/i);
  expect(screen.queryByRole("article")).not.toBeInTheDocument();
});

test("explains when the homes couldn't be loaded", () => {
  renderWithRouter(<HomePage allHouses={[]} status="error" />);
  expect(screen.getByRole("alert")).toHaveTextContent(/couldn't load the homes/i);
});

test("sets the tab title", () => {
  renderWithRouter(
    <HomePage allHouses={houses} featuredHouse={featured} status="ready" />
  );
  expect(document.title).toBe("Globomantics · Homes all over the world");
});
