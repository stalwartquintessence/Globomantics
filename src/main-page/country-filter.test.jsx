import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CountryFilter from "./country-filter";
import { houses } from "../test/fixtures";
import { renderWithRouter } from "../test/renderWithRouter";

const chips = () =>
  screen
    .getAllByRole("link")
    .map((a) => [a.textContent, a.getAttribute("aria-current") === "page"]);

test("offers All homes plus each country once, as links", () => {
  renderWithRouter(<CountryFilter allHouses={houses} />);
  expect(screen.getByRole("navigation", { name: /browse by country/i })).toBeInTheDocument();
  expect(chips().map(([name]) => name)).toEqual([
    "All homes",
    "Switzerland",
    "The Netherlands",
  ]);
});

test("marks All homes as current on the home page", () => {
  renderWithRouter(<CountryFilter allHouses={houses} />);
  expect(chips()).toContainEqual(["All homes", true]);
  expect(chips().filter(([, current]) => current)).toHaveLength(1);
});

test("marks the country being browsed as current", () => {
  renderWithRouter(<CountryFilter allHouses={houses} />, {
    url: "/searchresults/The%20Netherlands",
  });
  expect(chips()).toEqual([
    ["All homes", false],
    ["Switzerland", false],
    ["The Netherlands", true],
  ]);
});

test("choosing a country navigates to its results", async () => {
  const user = userEvent.setup();
  renderWithRouter(<CountryFilter allHouses={houses} />);
  await user.click(screen.getByRole("link", { name: "The Netherlands" }));
  expect(screen.getByTestId("location")).toHaveTextContent(
    "/searchresults/The%20Netherlands"
  );
});

test("shows only All homes while houses are loading", () => {
  renderWithRouter(<CountryFilter allHouses={[]} />);
  expect(chips().map(([name]) => name)).toEqual(["All homes"]);
});
