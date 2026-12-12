import { render } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";

const LocationDisplay = () => (
  <div data-testid="location">{useLocation().pathname}</div>
);

// Renders `element` at `path` (a route pattern), starting from `url`,
// with a test id showing the current location.
export const renderWithRouter = (element, { path = "*", url = "/" } = {}) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path={path} element={element} />
        <Route path="*" element={null} />
      </Routes>
      <LocationDisplay />
    </MemoryRouter>
  );
