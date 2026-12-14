import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from ".";
import { houses } from "../test/fixtures";

vi.mock("@emailjs/browser", () => ({ default: { sendForm: vi.fn() } }));

// The whole app, with houses.json served by a fake fetch.
beforeEach(() => {
  window.history.pushState({}, "", "/");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, json: async () => houses }))
  );
  window.scrollTo = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("loads the homes, then browses from a country to a house", async () => {
  const user = userEvent.setup();
  render(<App />);

  // Country chips appear once houses.json has loaded.
  await user.click(await screen.findByRole("link", { name: "The Netherlands" }));
  expect(
    await screen.findByRole("heading", { level: 1, name: "Homes in The Netherlands" })
  ).toBeInTheDocument();

  await user.click(screen.getByRole("link", { name: "Grote Hof 12, Amsterdam" }));
  expect(
    await screen.findByRole("heading", { level: 1, name: "Grote Hof 12, Amsterdam" })
  ).toBeInTheDocument();
});

test("after navigating, scrolls to the top and moves focus to the content", async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(await screen.findByRole("link", { name: "Switzerland" }));
  await screen.findByRole("heading", { level: 1, name: "Homes in Switzerland" });

  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  expect(screen.getByRole("main")).toHaveFocus();
});

test("offers a skip link to the main content", async () => {
  render(<App />);
  expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute(
    "href",
    "#main"
  );
  await screen.findAllByRole("article");
});

test("shows an error if houses.json can't be loaded", async () => {
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  fetch.mockResolvedValueOnce({ ok: false, status: 500 });
  render(<App />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    /couldn't load the homes/i
  );
  consoleError.mockRestore();
});

test("unknown URLs show a not-found page inside the normal layout", async () => {
  window.history.pushState({}, "", "/no-such-page");
  render(<App />);
  expect(
    screen.getByRole("heading", { level: 1, name: "Page not found" })
  ).toBeInTheDocument();
  expect(within(screen.getByRole("banner")).getByRole("link", { name: "Globomantics home" })).toBeInTheDocument();
  await screen.findByRole("link", { name: "Switzerland" });
});
