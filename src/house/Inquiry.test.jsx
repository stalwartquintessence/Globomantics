import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { houses } from "../test/fixtures";

// The Supabase settings are read when the module loads, so set them first.
vi.hoisted(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://project.supabase.test/");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
});
const { default: Inquiry } = await import("./Inquiry");

const house = houses[0];

// Never touch a real database from tests: fetch is a fake that answers
// like Supabase's submit_inquiry() does.
const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const replyWith = (body) => fetchMock.mockResolvedValue({ ok: true, json: async () => body });

test("a server error from Supabase shows the general error", async () => {
  const user = userEvent.setup();
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });
  render(<Inquiry house={house} />);
  await fillIn(user, { name: "Ada", email: "ada@example.test" });
  await user.click(submitButton());
  expect(await screen.findByText(/could not be sent/i)).toBeInTheDocument();
  consoleError.mockRestore();
});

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

test("sends the inquiry to the database's submit_inquiry function", async () => {
  const user = userEvent.setup();
  replyWith({ ok: true });
  render(<Inquiry house={house} />);

  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test", message: "Is there a garden?" });
  await user.click(submitButton());

  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, options] = fetchMock.mock.calls[0];
  expect(url).toBe("https://project.supabase.test/rest/v1/rpc/submit_inquiry");
  expect(options.method).toBe("POST");
  // Only the public key goes with it; the database's rules do the rest.
  expect(options.headers).toEqual({ apikey: "sb_publishable_test", "Content-Type": "application/json" });
  expect(JSON.parse(options.body)).toEqual({
    p_name: "Ada Lovelace",
    p_email: "ada@example.test",
    p_message: "Is there a garden?",
    p_house_id: house.id,
    p_house_address: house.address,
    p_page: window.location.href,
    p_website: "",
  });
});

test("shows progress, then the thank-you message replaces the whole form", async () => {
  const user = userEvent.setup();
  const reply = deferred();
  fetchMock.mockReturnValue(reply.promise);
  render(<Inquiry house={house} />);

  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test" });
  await user.click(submitButton());
  expect(submitButton()).toHaveTextContent("Sending…");
  expect(submitButton()).toBeDisabled();

  reply.resolve({ ok: true, json: async () => ({ ok: true }) });
  const thanks = await screen.findByText("Thanks! We'll be in touch.");
  expect(thanks.closest("[role=status]")).toBeInTheDocument();
  // The form stays underneath to keep the card's height, but nobody can
  // see, reach or use it: it is hidden, inert and out of the a11y tree.
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  const hiddenForm = screen.getByText(/send a message/i).closest(".inquiry-body");
  expect(hiddenForm).toHaveAttribute("inert");
  expect(hiddenForm).toHaveAttribute("aria-hidden", "true");
  // Nothing typed is left behind in it either.
  expect(screen.getByLabelText(/name/i)).toHaveValue("");
});

test("moves focus to the thank-you message so it is read out", async () => {
  const user = userEvent.setup();
  replyWith({ ok: true });
  render(<Inquiry house={house} />);
  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test" });
  await user.click(submitButton());
  const thanks = await screen.findByText(/thanks! we'll be in touch/i);
  expect(thanks.closest("[role=status]")).toHaveFocus();
});

test("reloading brings back an empty form", async () => {
  const user = userEvent.setup();
  replyWith({ ok: true });
  const { unmount } = render(<Inquiry house={house} />);
  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test" });
  await user.click(submitButton());
  await screen.findByText(/thanks!/i);

  // A reload mounts the page afresh; nothing about the sent inquiry is kept.
  unmount();
  render(<Inquiry house={house} />);
  expect(screen.queryByText(/thanks!/i)).not.toBeInTheDocument();
  expect(screen.getByLabelText(/name/i)).toHaveValue("");
  expect(screen.getByLabelText(/^email/i)).toHaveValue("");
  expect(submitButton()).toBeEnabled();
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

test("announces errors to screen readers", async () => {
  const user = userEvent.setup();
  replyWith({ ok: false, error: "busy" });
  render(<Inquiry house={house} />);
  const status = screen.getByRole("status");
  expect(status).toHaveAttribute("aria-live", "polite");
  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test" });
  await user.click(submitButton());
  expect(status).toHaveTextContent(/try again in a minute/i);
});
