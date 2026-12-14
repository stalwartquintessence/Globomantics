import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import House from ".";
import { houses } from "../test/fixtures";

vi.mock("@emailjs/browser", () => ({ default: { sendForm: vi.fn() } }));

const house = houses[0];

test("shows the house details with a formatted price", () => {
  render(<House house={house} />);
  expect(screen.getByRole("heading", { name: house.address })).toBeInTheDocument();
  expect(screen.getByText("$900,000")).toBeInTheDocument();
  expect(screen.getByAltText(`House at ${house.address}`)).toBeInTheDocument();
});

test("the mail button opens and closes the inquiry form", async () => {
  const user = userEvent.setup();
  render(<House house={house} />);

  const toggle = screen.getByRole("button", { name: /ask about this house/i });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();

  await user.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(toggle).toHaveAccessibleName(/hide inquiry form/i);
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();

  await user.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
});

test("the mail button works from the keyboard", async () => {
  const user = userEvent.setup();
  render(<House house={house} />);

  await user.tab();
  expect(screen.getByRole("button", { name: /ask about this house/i })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
});
