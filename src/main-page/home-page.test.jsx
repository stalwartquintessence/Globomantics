import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

test("an active search hides the featured home and shows only matches", () => {
  renderWithRouter(
    <HomePage allHouses={houses} featuredHouse={featured} status="ready" />,
    { url: "/?q=netherlands" }
  );
  expect(screen.queryByText("Featured home")).not.toBeInTheDocument();
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByRole("status")).toHaveTextContent("1 home match");
});

test("typing a search updates the results", async () => {
  const user = userEvent.setup();
  renderWithRouter(
    <HomePage allHouses={houses} featuredHouse={featured} status="ready" />
  );
  await user.type(screen.getByLabelText("Search"), "bern");
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByRole("link", { name: "89 Road of Forks, Bern" })).toBeInTheDocument();
});

test("filters that rule everything out show the no-matches state", async () => {
  const user = userEvent.setup();
  renderWithRouter(
    <HomePage allHouses={houses} featuredHouse={featured} status="ready" />
  );
  await user.click(screen.getByRole("button", { name: /^Bedrooms/ }));
  await user.click(screen.getByRole("radio", { name: "5+ bedrooms" }));
  expect(screen.getByRole("heading", { name: "No homes match" })).toBeInTheDocument();
});

test("changing two filters in quick succession keeps both", async () => {
  const { act, fireEvent } = await import("@testing-library/react");
  const user = userEvent.setup();
  renderWithRouter(
    <HomePage allHouses={houses} featuredHouse={featured} status="ready" />
  );
  await user.click(screen.getByRole("button", { name: /^Bedrooms/ }));
  // Both changes inside one act(), so React can't re-render in between:
  // the second update must not overwrite the first.
  act(() => {
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "switzerland" } });
    fireEvent.click(screen.getByRole("radio", { name: "2+ bedrooms" }));
  });
  expect(screen.getByLabelText("Search")).toHaveValue("switzerland");
  expect(screen.getByRole("radio", { name: "2+ bedrooms" })).toBeChecked();
});
