import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route } from "react-router-dom";
import HouseFromQuery from "./HouseFromQuery";
import { houses } from "../test/fixtures";

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Route path="/house/:id">
        <HouseFromQuery allHouses={houses} />
      </Route>
    </MemoryRouter>
  );

test("shows the house matching the id in the URL", () => {
  renderAt("/house/2");
  expect(screen.getByText("89 Road of Forks, Bern")).toBeInTheDocument();
  expect(screen.getByText("$500,000")).toBeInTheDocument();
});

test("shows a message for an unknown id", () => {
  renderAt("/house/99");
  expect(screen.getByText(/house not found/i)).toBeInTheDocument();
});
