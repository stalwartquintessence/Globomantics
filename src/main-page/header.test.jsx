import { screen } from "@testing-library/react";
import Header from "./header";
import { renderWithRouter } from "../test/renderWithRouter";

test("shows the subtitle it is given", () => {
  renderWithRouter(<Header subtitle="Providing houses all over the world" />);
  expect(
    screen.getByText("Providing houses all over the world")
  ).toBeInTheDocument();
});

test("the logo links back to the home page", () => {
  renderWithRouter(<Header />);
  expect(screen.getByRole("link", { name: "Globomantics home" })).toHaveAttribute(
    "href",
    "/"
  );
});
