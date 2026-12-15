import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { houses } from "../test/fixtures";

const INQUIRY_URL = "https://script.google.com/macros/s/test-deployment/exec";

// The endpoint is read when the module loads, so set it before importing.
vi.hoisted(() => {
  vi.stubEnv("VITE_INQUIRY_URL", "https://script.google.com/macros/s/test-deployment/exec");
});
const { default: Inquiry } = await import("./Inquiry");

const house = houses[0];

// Never send real email from tests: fetch is a fake that answers like the
// Apps Script web app does.
const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const replyWith = (body) => fetchMock.mockResolvedValue({ ok: true, json: async () => body });

const fillIn = async (user, { name, email, message } = {}) => {
  if (name) await user.type(screen.getByLabelText(/name/i), name);
  if (email) await user.type(screen.getByLabelText(/^email/i), email);
  if (message) await user.type(screen.getByLabelText(/message/i), message);
};

const submitButton = () => screen.getByRole("button", { name: /send inquiry|sending/i });

const deferred = () => {
  let resolve;
  const promise = new Promise((res) => (resolve = res));
  return { promise, resolve };
};

test("name and email are required; message is optional", () => {
  render(<Inquiry house={house} />);
  expect(screen.getByLabelText(/name/i)).toBeRequired();
  expect(screen.getByLabelText(/^email/i)).toBeRequired();
  expect(screen.getByLabelText(/message/i)).not.toBeRequired();
  expect(submitButton()).toBeEnabled();
});

test("doesn't send while a required field is empty", async () => {
  const user = userEvent.setup();
  render(<Inquiry house={house} />);
  await fillIn(user, { name: "Ada Lovelace" });
  await user.click(submitButton());
  expect(fetchMock).not.toHaveBeenCalled();
  expect(screen.getByLabelText(/^email/i)).toBeInvalid();
});

test("fields help browsers autofill and pick the right keyboard", () => {
  render(<Inquiry house={house} />);
  expect(screen.getByLabelText(/name/i)).toHaveAttribute("autocomplete", "name");
  expect(screen.getByLabelText(/^email/i)).toHaveAttribute("autocomplete", "email");
  expect(screen.getByLabelText(/^email/i)).toHaveAttribute("type", "email");
});

test("posts the inquiry to the Apps Script endpoint as simple form data", async () => {
  const user = userEvent.setup();
  replyWith({ ok: true });
  render(<Inquiry house={house} />);

  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test", message: "Is there a garden?" });
  await user.click(submitButton());

  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, options] = fetchMock.mock.calls[0];
  expect(url).toBe(INQUIRY_URL);
  expect(options.method).toBe("POST");
  // URLSearchParams = application/x-www-form-urlencoded: no CORS preflight.
  expect(options.body).toBeInstanceOf(URLSearchParams);
  expect(Object.fromEntries(options.body)).toEqual({
    house: house.address,
    website: "",
    name: "Ada Lovelace",
    email: "ada@example.test",
    message: "Is there a garden?",
    page: window.location.href,
  });
});

test("shows progress, then a thank-you message, and clears the form", async () => {
  const user = userEvent.setup();
  const reply = deferred();
  fetchMock.mockReturnValue(reply.promise);
  render(<Inquiry house={house} />);

  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test" });
  await user.click(submitButton());
  expect(submitButton()).toHaveTextContent("Sending…");
  expect(submitButton()).toBeDisabled();

  reply.resolve({ ok: true, json: async () => ({ ok: true }) });
  expect(await screen.findByText(/thanks! we'll be in touch/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/name/i)).toHaveValue("");
  expect(screen.getByLabelText(/^email/i)).toHaveValue("");
});

test("explains what to fix when the endpoint rejects the details", async () => {
  const user = userEvent.setup();
  replyWith({ ok: false, error: "invalid" });
  render(<Inquiry house={house} />);
  await fillIn(user, { name: "Ada", email: "ada@example.test" });
  await user.click(submitButton());
  expect(await screen.findByText(/check your name and email/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/name/i)).toHaveValue("Ada");
});

test("asks to retry later when the endpoint is busy", async () => {
  const user = userEvent.setup();
  replyWith({ ok: false, error: "busy" });
  render(<Inquiry house={house} />);
  await fillIn(user, { name: "Ada", email: "ada@example.test" });
  await user.click(submitButton());
  expect(await screen.findByText(/try again in a minute/i)).toBeInTheDocument();
});

test("keeps what the visitor typed when the network fails", async () => {
  const user = userEvent.setup();
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  render(<Inquiry house={house} />);
  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test" });
  await user.click(submitButton());
  expect(await screen.findByText(/could not be sent/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/name/i)).toHaveValue("Ada Lovelace");
  expect(submitButton()).toBeEnabled();
  consoleError.mockRestore();
});

test("the honeypot field is hidden from people and screen readers", () => {
  const { container } = render(<Inquiry house={house} />);
  const honeypot = container.querySelector('input[name="website"]');
  expect(honeypot).toHaveAttribute("tabindex", "-1");
  expect(honeypot.closest("[aria-hidden=true]")).not.toBeNull();
  expect(screen.queryByRole("textbox", { name: /leave this field empty/i })).not.toBeInTheDocument();
});

test("announces the result to screen readers", async () => {
  const user = userEvent.setup();
  replyWith({ ok: true });
  render(<Inquiry house={house} />);
  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test" });
  await user.click(submitButton());
  const status = screen.getByRole("status");
  expect(status).toHaveAttribute("aria-live", "polite");
  expect(await screen.findByText(/thanks!/i)).toBeInTheDocument();
});
