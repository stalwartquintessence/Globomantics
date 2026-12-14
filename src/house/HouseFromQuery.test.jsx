import { screen } from "@testing-library/react";
import HouseFromQuery from "./HouseFromQuery";
import { houses } from "../test/fixtures";
import { renderWithRouter } from "../test/renderWithRouter";

vi.mock("@emailjs/browser", () => ({ default: { sendForm: vi.fn() } }));

const renderAt = (url, props = {}) =>
  renderWithRouter(<HouseFromQuery allHouses={houses} {...props} />, {
    path: "/house/:id",
    url,
  });

test("shows the house matching the id in the URL", () => {
  renderAt("/house/2");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "89 Road of Forks, Bern"
  );
});

test("shows a not-found page for an unknown id", () => {
  renderAt("/house/99");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Home not found"
  );
  expect(screen.getByRole("link", { name: /browse all homes/i })).toBeInTheDocument();
});

test("doesn't claim the house is missing while houses are still loading", () => {
  renderAt("/house/2", { allHouses: [], status: "loading" });
  expect(screen.getByRole("status")).toHaveTextContent(/loading/i);
  expect(screen.queryByText(/not found/i)).not.toBeInTheDocument();
});
