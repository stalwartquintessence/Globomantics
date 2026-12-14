import { screen } from "@testing-library/react";
import Header from "./header";
import { houses } from "../test/fixtures";
import { renderWithRouter } from "../test/renderWithRouter";

test("the logo links back to the home page", () => {
  renderWithRouter(<Header allHouses={houses} />);
  expect(screen.getByRole("link", { name: "Globomantics home" })).toHaveAttribute(
    "href",
    "/"
  );
});

test("includes the country navigation", () => {
  renderWithRouter(<Header allHouses={houses} />);
  expect(screen.getByRole("navigation", { name: /browse by country/i })).toBeInTheDocument();
});
