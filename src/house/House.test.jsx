import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import House from ".";
import { houses } from "../test/fixtures";
import { renderWithRouter } from "../test/renderWithRouter";

vi.mock("@emailjs/browser", () => ({ default: { sendForm: vi.fn() } }));

const house = houses[0];
const renderHouse = () => renderWithRouter(<House house={house} />);

test("shows the address, location, photo and description", () => {
  renderHouse();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(house.address);
  expect(screen.getByText("Geneva, Switzerland")).toBeInTheDocument();
  expect(screen.getByAltText(`House at ${house.address}`)).toBeInTheDocument();
  expect(screen.getByText(house.description)).toBeInTheDocument();
  expect(document.title).toBe(`${house.address} · Globomantics`);
});

test("lists the key facts", () => {
  renderHouse();
  const facts = Object.fromEntries(
    screen
      .getAllByRole("term")
      .map((dt) => [dt.textContent, dt.nextElementSibling.textContent])
  );
  expect(facts).toEqual({
    "Asking price": "$900,000",
    City: "Geneva",
    Country: "Switzerland",
  });
});

test("links back to the homes in the same country", () => {
  renderHouse();
  const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
  expect(within(breadcrumb).getByRole("link")).toHaveAttribute(
    "href",
    "/searchresults/Switzerland"
  );
});

test("the contact card shows the price and a labelled inquiry form", () => {
  renderHouse();
  const card = screen.getByRole("complementary", { name: "Ask about this home" });
  expect(within(card).getByText("$900,000")).toBeInTheDocument();
  expect(
    within(card).getByRole("form", { name: "Ask about this home" })
  ).toBeInTheDocument();
});

test("the Contact agent button takes the visitor to the form", async () => {
  const user = userEvent.setup();
  renderHouse();
  await user.click(screen.getByRole("button", { name: "Contact agent" }));
  expect(screen.getByLabelText("Name")).toHaveFocus();
});
