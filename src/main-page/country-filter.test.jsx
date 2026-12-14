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

describe("when the chips don't all fit", () => {
  // jsdom has no layout, so fake an IntersectionObserver that reports the
  // chips at the given edges as cut off.
  const fakeObserver = (cutOff) => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback) {
          this.callback = callback;
        }
        observe(target) {
          const list = target.parentElement;
          const edge = target === list.firstElementChild ? "start" : "end";
          this.callback([{ target, intersectionRatio: cutOff.includes(edge) ? 0.4 : 1 }]);
        }
        disconnect() {}
      }
    );
  };

  afterEach(() => vi.unstubAllGlobals());

  const arrows = (container) => ({
    start: container.querySelector(".country-filter__arrow--start"),
    end: container.querySelector(".country-filter__arrow--end"),
  });

  test("shows only the arrow towards hidden chips, and marks that edge", () => {
    fakeObserver(["end"]);
    const { container } = renderWithRouter(<CountryFilter allHouses={houses} />);
    const { start, end } = arrows(container);
    expect(start).not.toBeVisible();
    expect(end).toBeVisible();
    expect(container.querySelector("nav")).toHaveClass("country-filter--more-end");
    expect(container.querySelector("nav")).not.toHaveClass("country-filter--more-start");
  });

  test("the arrows scroll the row by most of its width", async () => {
    fakeObserver(["start", "end"]);
    const scrollBy = vi.fn();
    window.HTMLElement.prototype.scrollBy = scrollBy;
    const user = userEvent.setup();
    const { container } = renderWithRouter(<CountryFilter allHouses={houses} />);
    const list = container.querySelector("ul");
    Object.defineProperty(list, "clientWidth", { value: 500 });

    await user.click(arrows(container).end);
    expect(scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ left: 400 }));
    await user.click(arrows(container).start);
    expect(scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ left: -400 }));
    delete window.HTMLElement.prototype.scrollBy;
  });

  test("the arrows stay out of the tab order and the accessibility tree", () => {
    fakeObserver(["start", "end"]);
    const { container } = renderWithRouter(<CountryFilter allHouses={houses} />);
    for (const arrow of Object.values(arrows(container))) {
      expect(arrow).toHaveAttribute("tabindex", "-1");
      expect(arrow).toHaveAttribute("aria-hidden", "true");
    }
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
