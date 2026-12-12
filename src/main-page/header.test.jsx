import { render, screen } from "@testing-library/react";
import Header from "./header";

test("shows the subtitle it is given", () => {
  render(<Header subtitle="Providing houses all over the world" />);
  expect(
    screen.getByText("Providing houses all over the world")
  ).toBeInTheDocument();
});
