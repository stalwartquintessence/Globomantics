import { act, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ListingFilters from "./ListingFilters";
import { renderWithRouter } from "../test/renderWithRouter";

const homes = [
  { id: 1, address: "1 Fern Row, Bergen", city: "Bergen", country: "Norway", type: "Cabin", bedrooms: 1, price: 180_000 },
  { id: 2, address: "2 Lark Hill, Bergen", city: "Bergen", country: "Norway", type: "Villa", bedrooms: 5, price: 2_400_000 },
  { id: 3, address: "3 Wren Close, Kyoto", city: "Kyoto", country: "Japan", type: "House", bedrooms: 3, price: 640_000 },
  { id: 4, address: "4 Alder Walk, Zürich", city: "Zürich", country: "Switzerland", type: "Villa", bedrooms: 4, price: 1_900_000 },
];

const renderFilters = (url = "/") =>
  renderWithRouter(<ListingFilters houses={homes} resultCount={homes.length} />, { url });

const trigger = (name) => screen.getByRole("button", { name: new RegExp(`^${name}`) });
describe("search bar segments", () => {
  test("each segment shows its value in words", () => {
    renderFilters("/?minPrice=500000&maxPrice=1000000&beds=3&type=Villa,House");
    expect(trigger("Price")).toHaveAccessibleName("Price $500k – $1M");
    expect(trigger("Bedrooms")).toHaveAccessibleName("Bedrooms 3+ bedrooms");
    expect(trigger("Type")).toHaveAccessibleName("Type Villa +1");
  });

  test("old ?price= links still work", () => {
    renderFilters("/?price=250000-500000");
    expect(trigger("Price")).toHaveTextContent("$250k – $500k");
  });

  test("a segment opens its panel and says so", async () => {
    const user = userEvent.setup();
    renderFilters();
    expect(trigger("Bedrooms")).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger("Bedrooms"));
    expect(trigger("Bedrooms")).toHaveAttribute("aria-expanded", "true");
    // The panel is labelled by its button.
    expect(screen.getByRole("group", { name: "Bedrooms Any" })).toBeInTheDocument();
  });

  test("only one panel is open at a time", async () => {
    const user = userEvent.setup();
    renderFilters();
    await user.click(trigger("Bedrooms"));
    await user.click(trigger("Type"));
    expect(trigger("Bedrooms")).toHaveAttribute("aria-expanded", "false");
    expect(trigger("Type")).toHaveAttribute("aria-expanded", "true");
  });

  test("Escape closes the panel and returns focus to its button", async () => {
    const user = userEvent.setup();
    renderFilters();
    await user.click(trigger("Type"));
    await user.click(screen.getByRole("checkbox", { name: /^Villa/ }));
    await user.keyboard("{Escape}");
    expect(trigger("Type")).toHaveAttribute("aria-expanded", "false");
    expect(trigger("Type")).toHaveFocus();
  });

  test("clicking outside the bar closes the panel", async () => {
    const user = userEvent.setup();
    renderFilters();
    await user.click(trigger("Price"));
    await user.click(document.body);
    expect(trigger("Price")).toHaveAttribute("aria-expanded", "false");
  });

  test("the panel's Show button reports the result count and closes it", async () => {
    const user = userEvent.setup();
    renderFilters();
    await user.click(trigger("Bedrooms"));
    const show = screen.getByRole("button", { name: "Show 4 homes" });
    await user.click(show);
    expect(trigger("Bedrooms")).toHaveAttribute("aria-expanded", "false");
    expect(trigger("Bedrooms")).toHaveFocus();
  });
});

describe("filter controls", () => {
  test("bedrooms is a radio group; picking one updates the segment and adds a chip", async () => {
    const user = userEvent.setup();
    renderFilters();
    await user.click(trigger("Bedrooms"));
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.labels[0].textContent.trim())).toEqual([
      "Any", "1+ bedrooms", "2+ bedrooms", "3+ bedrooms", "4+ bedrooms", "5+ bedrooms",
    ]);
    await user.click(screen.getByRole("radio", { name: "3+ bedrooms" }));
    expect(trigger("Bedrooms")).toHaveTextContent("3+ bedrooms");
    const chips = screen.getByRole("list", { name: "Active filters" });
    expect(within(chips).getByRole("button", { name: "3+ bedrooms (remove filter)" })).toBeInTheDocument();
  });

  test("types allow several picks, show counts, and disable types with no homes", async () => {
    const user = userEvent.setup();
    renderFilters("/?beds=4");
    await user.click(trigger("Type"));
    // With 4+ bedrooms only the two villas are left.
    expect(screen.getByRole("checkbox", { name: "Villa 2 homes" })).toBeEnabled();
    expect(screen.getByRole("checkbox", { name: "Cabin 0 homes" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "House 0 homes" })).toBeDisabled();

    await user.click(screen.getByRole("checkbox", { name: "Villa 2 homes" }));
    expect(trigger("Type")).toHaveTextContent("Villa");
    expect(screen.getByRole("checkbox", { name: "Villa 2 homes" })).toBeChecked();
  });

  test("a picked type stays enabled even if other filters leave it with none", async () => {
    const user = userEvent.setup();
    renderFilters("/?type=Cabin&beds=4");
    await user.click(trigger("Type"));
    const cabin = screen.getByRole("checkbox", { name: "Cabin 0 homes" });
    expect(cabin).toBeChecked();
    expect(cabin).toBeEnabled();
  });

  test("the price sliders set a range, announced in words", async () => {
    const user = userEvent.setup();
    renderFilters();
    await user.click(trigger("Price"));
    const min = screen.getByRole("slider", { name: "Minimum price" });
    const max = screen.getByRole("slider", { name: "Maximum price" });
    expect(min).toHaveAttribute("aria-valuetext", "No minimum");
    expect(max).toHaveAttribute("aria-valuetext", "No maximum");

    fireEvent.change(min, { target: { value: "7" } }); // $500k stop
    fireEvent.change(max, { target: { value: "13" } }); // $2M stop
    expect(trigger("Price")).toHaveTextContent("$500k – $2M");
    expect(min).toHaveAttribute("aria-valuetext", "Minimum $500k");
    expect(screen.getByLabelText("Minimum")).toHaveValue("$500,000");
  });

  test("the handles can't cross", async () => {
    const user = userEvent.setup();
    renderFilters("/?minPrice=1000000&maxPrice=2000000");
    await user.click(trigger("Price"));
    fireEvent.change(screen.getByRole("slider", { name: "Minimum price" }), { target: { value: "16" } });
    // The minimum stops one step below the $2M maximum.
    expect(trigger("Price")).toHaveTextContent("$1.5M – $2M");
  });

  test("typing an exact price commits on Enter and keeps focus", async () => {
    const user = userEvent.setup();
    renderFilters();
    await user.click(trigger("Price"));
    const minField = screen.getByLabelText("Minimum");
    await user.type(minField, "650000{Enter}");
    expect(trigger("Price")).toHaveTextContent("$650k+");
    expect(minField).toHaveValue("$650,000");
    expect(minField).toHaveFocus();
  });
});

describe("chips and clearing", () => {
  test("removing a chip removes just that filter", async () => {
    const user = userEvent.setup();
    renderFilters("/?q=bergen&type=Villa,Cabin");
    const chips = screen.getByRole("list", { name: "Active filters" });
    await user.click(within(chips).getByRole("button", { name: "Cabin (remove filter)" }));
    expect(trigger("Type")).toHaveTextContent("Villa");
    expect(screen.getByLabelText("Search")).toHaveValue("bergen");
  });

  test("Clear all removes every filter", async () => {
    const user = userEvent.setup();
    renderFilters("/?q=bergen&beds=2&type=Villa");
    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.queryByRole("list", { name: "Active filters" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Search")).toHaveValue("");
    expect(trigger("Bedrooms")).toHaveTextContent("Any");
  });

  test("the search box has its own clear button", async () => {
    const user = userEvent.setup();
    renderFilters("/?q=kyoto");
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByLabelText("Search")).toHaveValue("");
    expect(screen.getByLabelText("Search")).toHaveFocus();
  });

  test("a panel's Clear resets only that filter", async () => {
    const user = userEvent.setup();
    renderFilters("/?beds=2&type=Villa");
    await user.click(trigger("Bedrooms"));
    const panel = screen.getByRole("group", { name: "Bedrooms 2+ bedrooms" });
    await user.click(within(panel).getByRole("button", { name: "Clear" }));
    expect(trigger("Bedrooms")).toHaveTextContent("Any");
    expect(trigger("Type")).toHaveTextContent("Villa");
  });
});

describe("phone filter sheet", () => {
  beforeAll(() => {
    // jsdom doesn't implement modal dialogs; enough of one for these tests.
    HTMLDialogElement.prototype.showModal ??= function showModal() {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close ??= function close() {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  });

  test("the Filters button shows how many filters are on", () => {
    renderFilters("/?beds=2&type=Villa,Cabin&q=bergen");
    expect(screen.getByRole("button", { name: "Filters 3 active" })).toBeInTheDocument();
  });

  test("opens a labelled sheet with every filter, and closes again", async () => {
    const user = userEvent.setup();
    renderFilters();
    await user.click(screen.getByRole("button", { name: "Filters" }));
    const sheet = screen.getByRole("dialog", { name: "Filters" });
    expect(within(sheet).getByRole("slider", { name: "Minimum price" })).toBeInTheDocument();
    expect(within(sheet).getByRole("radio", { name: "3+ bedrooms" })).toBeInTheDocument();
    expect(within(sheet).getByRole("checkbox", { name: /^Villa/ })).toBeInTheDocument();

    await user.click(within(sheet).getByRole("radio", { name: "3+ bedrooms" }));
    expect(screen.getByRole("button", { name: "Filters 1 active" })).toBeInTheDocument();

    await user.click(within(sheet).getByRole("button", { name: "Close filters" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("Clear all in the sheet keeps the search text", async () => {
    const user = userEvent.setup();
    renderFilters("/?q=bergen&beds=2");
    await user.click(screen.getByRole("button", { name: /^Filters/ }));
    const sheet = screen.getByRole("dialog", { name: "Filters" });
    await user.click(within(sheet).getByRole("button", { name: "Clear all" }));
    expect(screen.getByLabelText("Search")).toHaveValue("bergen");
    expect(screen.getByRole("button", { name: "Filters" })).toBeInTheDocument();
  });
});

test("two changes before a re-render both survive", async () => {
  const user = userEvent.setup();
  renderFilters();
  await user.click(trigger("Bedrooms"));
  act(() => {
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "kyoto" } });
    fireEvent.click(screen.getByRole("radio", { name: "2+ bedrooms" }));
  });
  expect(screen.getByLabelText("Search")).toHaveValue("kyoto");
  expect(trigger("Bedrooms")).toHaveTextContent("2+ bedrooms");
});

// Regression: on the real page the filters sit inside <main tabindex="-1">.
// Clicking an option's <label> (not focusable) moves focus to <main>, and
// the panel used to treat that as "focus left" and close before the click
// landed, so Bedrooms and Type options did nothing. Click the visible
// labels, as a person does.
describe("clicking options inside the real page layout", () => {
  const renderInMain = (url = "/") =>
    renderWithRouter(
      <main tabIndex={-1}>
        <ListingFilters houses={homes} resultCount={homes.length} />
      </main>,
      { url }
    );

  test("clicking a bedrooms option selects it", async () => {
    const user = userEvent.setup();
    const { container } = renderInMain();
    await user.click(trigger("Bedrooms"));
    await user.click(container.querySelector('label[for="panel-beds-3"]'));
    expect(trigger("Bedrooms")).toHaveAccessibleName("Bedrooms 3+ bedrooms");
    expect(trigger("Bedrooms")).toHaveAttribute("aria-expanded", "true");
  });

  test("clicking type cards selects several", async () => {
    const user = userEvent.setup();
    const { container } = renderInMain();
    await user.click(trigger("Type"));
    await user.click(container.querySelector('label[for="panel-type-Villa"]'));
    await user.click(container.querySelector('label[for="panel-type-Cabin"]'));
    expect(trigger("Type")).toHaveAccessibleName("Type Villa +1");
    expect(screen.getByRole("checkbox", { name: /^Cabin/ })).toBeChecked();
  });

  test("clicking an empty part of the panel keeps it open", async () => {
    const user = userEvent.setup();
    const { container } = renderInMain();
    await user.click(trigger("Type"));
    await user.click(container.querySelector(".filter-section__title"));
    expect(trigger("Type")).toHaveAttribute("aria-expanded", "true");
  });

  test("tabbing out of the panel still closes it", async () => {
    const user = userEvent.setup();
    renderWithRouter(
      <main tabIndex={-1}>
        <ListingFilters houses={homes} resultCount={homes.length} />
        <a href="#after">After the filters</a>
      </main>
    );
    await user.click(trigger("Bedrooms"));
    // Tab through the panel's controls and out the other side.
    for (let i = 0; i < 12 && document.activeElement?.textContent !== "After the filters"; i++) {
      await user.tab();
    }
    expect(trigger("Bedrooms")).toHaveAttribute("aria-expanded", "false");
  });
});
