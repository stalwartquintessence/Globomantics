import { screen, within } from "@testing-library/react";
import House from ".";
import { houses } from "../test/fixtures";
import { renderWithRouter } from "../test/renderWithRouter";

const house = houses[0];
const renderHouse = () => renderWithRouter(<House house={house} />);

test("shows the address, location, photo and description", () => {
  renderHouse();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(house.address);
  expect(screen.getByText("Geneva, Switzerland")).toBeInTheDocument();
  expect(screen.getByAltText(`House at ${house.address}`)).toBeInTheDocument();
  expect(screen.getByText(house.description)).toBeInTheDocument();
  expect(document.title).toBe(`${house.address} · Globomantics`);
});

test("lists the key facts", () => {
  renderHouse();
  const facts = Object.fromEntries(
    screen
      .getAllByRole("term")
      .map((dt) => [dt.textContent, dt.nextElementSibling.textContent])
  );
  expect(facts).toEqual({
    City: "Geneva",
    Country: "Switzerland",
  });
});

test("links back to the homes in the same country", () => {
  renderHouse();
  const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
  expect(within(breadcrumb).getByRole("link")).toHaveAttribute(
    "href",
    "/searchresults/Switzerland"
  );
});

test("shows the asking price next to the address", () => {
  renderHouse();
  const header = screen.getByRole("heading", { level: 1 }).closest("header");
  expect(within(header).getByText("$900,000")).toBeInTheDocument();
});

test("has no inquiry form or contact controls", () => {
  renderHouse();
  expect(screen.queryByRole("form")).not.toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(screen.queryByText(/contact agent|ask about this home/i)).not.toBeInTheDocument();
});
