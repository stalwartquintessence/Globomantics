import { screen, fireEvent } from "@testing-library/react";
import HouseFilter from "./house-filter";
import { houses } from "../test/fixtures";
import { renderWithRouter } from "../test/renderWithRouter";

const renderFilter = () => renderWithRouter(<HouseFilter allHouses={houses} />);

test("lists each country once, after a disabled placeholder", () => {
  renderFilter();
  const options = screen.getAllByRole("option");
  expect(options.map((o) => o.textContent)).toEqual([
    "Select country",
    "Switzerland",
    "The Netherlands",
  ]);
  expect(options[0]).toBeDisabled();
});

test("navigates to the results for the chosen country", () => {
  renderFilter();
  fireEvent.change(screen.getByLabelText(/dream house/i), {
    target: { value: "The Netherlands" },
  });
  expect(screen.getByTestId("location")).toHaveTextContent(
    "/searchresults/The%20Netherlands"
  );
});
