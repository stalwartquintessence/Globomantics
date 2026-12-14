import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import emailjs from "@emailjs/browser";
import Inquiry from "./Inquiry";
import { houses } from "../test/fixtures";

// The EmailJS settings are read when the module loads, so set them
// before the imports above run.
vi.hoisted(() => {
  vi.stubEnv("VITE_EMAILJS_SERVICE_ID", "service_test");
  vi.stubEnv("VITE_EMAILJS_TEMPLATE_ID", "template_test");
  vi.stubEnv("VITE_EMAILJS_PUBLIC_KEY", "public_key_test");
});

// Never send real email from tests.
vi.mock("@emailjs/browser", () => ({ default: { sendForm: vi.fn() } }));

const house = houses[0];

const fillIn = async (user, { name, email, remarks } = {}) => {
  if (name) await user.type(screen.getByLabelText(/name/i), name);
  if (email) await user.type(screen.getByLabelText(/email/i), email);
  if (remarks) await user.type(screen.getByLabelText(/message/i), remarks);
};

const submitButton = () =>
  screen.getByRole("button", { name: /send inquiry|sending/i });

// A promise the test resolves or rejects by hand, to observe the
// "sending" state in between.
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

beforeEach(() => {
  emailjs.sendForm.mockReset();
});

test("name and email are required; message is optional", () => {
  render(<Inquiry house={house} />);
  expect(screen.getByLabelText(/name/i)).toBeRequired();
  expect(screen.getByLabelText(/email/i)).toBeRequired();
  expect(screen.getByLabelText(/message/i)).not.toBeRequired();
  // The button stays usable, so the browser can point at what's missing.
  expect(submitButton()).toBeEnabled();
});

test("doesn't send while a required field is empty", async () => {
  const user = userEvent.setup();
  render(<Inquiry house={house} />);

  await fillIn(user, { name: "Ada Lovelace" });
  await user.click(submitButton());

  expect(emailjs.sendForm).not.toHaveBeenCalled();
  expect(screen.getByLabelText(/email/i)).toBeInvalid();
});

test("fields help browsers autofill and pick the right keyboard", () => {
  render(<Inquiry house={house} />);
  expect(screen.getByLabelText(/name/i)).toHaveAttribute("autocomplete", "name");
  expect(screen.getByLabelText(/email/i)).toHaveAttribute("autocomplete", "email");
  expect(screen.getByLabelText(/email/i)).toHaveAttribute("type", "email");
});

test("sends the form with the configured EmailJS settings and the house address", async () => {
  const user = userEvent.setup();
  // EmailJS reads the fields from the form element when it's called,
  // so capture them at that moment (the form is cleared after success).
  let sentFields;
  emailjs.sendForm.mockImplementation(async (_service, _template, form) => {
    sentFields = Object.fromEntries(new FormData(form));
    return { status: 200, text: "OK" };
  });
  render(<Inquiry house={house} />);

  await fillIn(user, {
    name: "Ada Lovelace",
    email: "ada@example.test",
    remarks: "Is there a garden?",
  });
  await user.click(submitButton());

  expect(emailjs.sendForm).toHaveBeenCalledTimes(1);
  const [serviceId, templateId, form, options] = emailjs.sendForm.mock.calls[0];
  expect(serviceId).toBe("service_test");
  expect(templateId).toBe("template_test");
  expect(options).toEqual({ publicKey: "public_key_test" });
  expect(form).toBeInstanceOf(HTMLFormElement);
  expect(sentFields).toEqual({
    house: house.address,
    name: "Ada Lovelace",
    email: "ada@example.test",
    remarks: "Is there a garden?",
  });
});

test("shows progress, then a thank-you message, and clears the form", async () => {
  const user = userEvent.setup();
  const send = deferred();
  emailjs.sendForm.mockReturnValue(send.promise);
  render(<Inquiry house={house} />);

  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test" });
  await user.click(submitButton());

  // While the request is in flight the button can't be pressed again.
  expect(submitButton()).toHaveTextContent("Sending…");
  expect(submitButton()).toBeDisabled();

  send.resolve({ status: 200, text: "OK" });

  expect(await screen.findByText(/thanks! we'll be in touch/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/name/i)).toHaveValue("");
  expect(screen.getByLabelText(/email/i)).toHaveValue("");
  expect(submitButton()).toHaveTextContent("Send inquiry");
});

test("shows an error and keeps what the visitor typed when sending fails", async () => {
  const user = userEvent.setup();
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  emailjs.sendForm.mockRejectedValue({ status: 400, text: "Bad request" });
  render(<Inquiry house={house} />);

  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test" });
  await user.click(submitButton());

  expect(
    await screen.findByText(/your inquiry could not be sent/i)
  ).toBeInTheDocument();
  expect(screen.getByLabelText(/name/i)).toHaveValue("Ada Lovelace");
  expect(screen.getByLabelText(/email/i)).toHaveValue("ada@example.test");
  // The visitor can try again.
  expect(submitButton()).toBeEnabled();
  expect(consoleError).toHaveBeenCalled();
  consoleError.mockRestore();
});

test("announces the result to screen readers", async () => {
  const user = userEvent.setup();
  emailjs.sendForm.mockResolvedValue({ status: 200, text: "OK" });
  render(<Inquiry house={house} />);

  await fillIn(user, { name: "Ada Lovelace", email: "ada@example.test" });
  await user.click(submitButton());

  const status = screen.getByRole("status");
  expect(status).toHaveAttribute("aria-live", "polite");
  expect(await screen.findByText(/thanks!/i)).toBeInTheDocument();
  expect(status).toHaveTextContent(/thanks!/i);
});
