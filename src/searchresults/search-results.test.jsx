import { screen, fireEvent } from "@testing-library/react";
import SearchResults from ".";
import { houses } from "../test/fixtures";
import { renderWithRouter } from "../test/renderWithRouter";

test("lists only houses in the country from the URL and opens one", () => {
  renderWithRouter(<SearchResults allHouses={houses} />, {
    path: "/searchresults/:country",
    url: "/searchresults/Switzerland",
  });
  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(2);
  fireEvent.click(screen.getByText("89 Road of Forks, Bern"));
  expect(screen.getByTestId("location")).toHaveTextContent("/house/2");
});
