import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithRouter } from "../test/renderWithRouter";

vi.hoisted(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://project.supabase.test");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
});

// A small stand-in for the Supabase client: auth, the is_admin() check and
// the inquiries table, with no network.
const fake = vi.hoisted(() => {
  const state = { session: null, admin: true, rows: [], listeners: [], updates: [], deletes: [] };
  const notify = (event) => state.listeners.forEach((cb) => cb(event, state.session));
  const query = (rows) => {
    const result = { data: rows, error: null };
    const chain = { select: () => chain, order: () => chain, limit: () => chain, then: (ok, fail) => Promise.resolve(result).then(ok, fail) };
    return chain;
  };
  const client = {
    auth: {
      onAuthStateChange(cb) {
        state.listeners.push(cb);
        Promise.resolve().then(() => cb("INITIAL_SESSION", state.session));
        return { data: { subscription: { unsubscribe: () => (state.listeners = state.listeners.filter((l) => l !== cb)) } } };
      },
      async signInWithPassword({ email, password }) {
        if (password !== "correct horse") return { error: { status: 400, message: "Invalid login credentials" } };
        state.session = { user: { id: "owner", email } };
        notify("SIGNED_IN");
        return { error: null };
      },
      async signOut() {
        state.session = null;
        notify("SIGNED_OUT");
        return { error: null };
      },
    },
    rpc: async () => ({ data: state.admin, error: null }),
    from: () => ({
      ...query(state.rows.map((r) => ({ ...r }))),
      update: (changes) => ({
        eq: async (_col, id) => {
          state.updates.push({ id, changes });
          state.rows = state.rows.map((r) => (r.id === id ? { ...r, ...changes } : r));
          return { error: null };
        },
      }),
      delete: () => ({
        eq: async (_col, id) => {
          state.deletes.push(id);
          state.rows = state.rows.filter((r) => r.id !== id);
          return { error: null };
        },
      }),
    }),
  };
  return { state, client };
});
vi.mock("./client", () => ({ getClient: () => fake.client }));

const { default: AdminPage } = await import("./AdminPage");

const inquiry = (overrides) => ({
  id: crypto.randomUUID(),
  created_at: new Date().toISOString(),
  name: "Ada Lovelace",
  email: "ada@example.test",
  message: "Is there a garden?",
  house_id: 42,
  house_address: "83 Rowan Row, Leiden",
  read_at: null,
  archived_at: null,
  ...overrides,
});

beforeEach(() => {
  fake.state.session = null;
  fake.state.admin = true;
  fake.state.listeners = [];
  fake.state.updates = [];
  fake.state.deletes = [];
  fake.state.rows = [
    inquiry({ name: "Ada Lovelace" }),
    inquiry({ name: "Grace Hopper", email: "grace@example.test", house_address: "6 Amber Hollow, Bergen", house_id: 7, read_at: new Date().toISOString() }),
    inquiry({ name: "Old Archive", archived_at: new Date().toISOString(), read_at: new Date().toISOString() }),
  ];
});

const signIn = async (user, password = "correct horse") => {
  await user.type(await screen.findByLabelText("Email"), "owner@example.test");
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
};

const openAccountMenu = async (user) =>
  user.click(await screen.findByRole("button", { name: "Account: owner@example.test" }));

const listRegion = (name = "Inbox") => screen.getByRole("region", { name });
const reader = () => screen.getByRole("region", { name: "Selected inquiry" });

test("asks you to sign in, and explains a wrong password", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  expect(await screen.findByRole("heading", { name: "Sign in to your inbox" })).toBeInTheDocument();
  await signIn(user, "wrong");
  expect(await screen.findByText(/don't match an account/i)).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Inquiries" })).not.toBeInTheDocument();
});

test("the password can be shown while typing it", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  const password = await screen.findByLabelText("Password");
  expect(password).toHaveAttribute("type", "password");
  await user.click(screen.getByRole("checkbox", { name: "Show password" }));
  expect(password).toHaveAttribute("type", "text");
});

test("accounts that aren't admins get no access", async () => {
  const user = userEvent.setup();
  fake.state.admin = false;
  renderWithRouter(<AdminPage />);
  await signIn(user);
  expect(await screen.findByRole("heading", { name: "No access" })).toBeInTheDocument();
  expect(screen.queryByText("Ada Lovelace")).not.toBeInTheDocument();
});

test("after signing in, shows folders with unread counts and the list", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  expect(await screen.findByRole("heading", { name: "Inquiries" })).toBeInTheDocument();
  const folders = screen.getByRole("navigation", { name: "Folders" });
  // The heading shows before the list has loaded; wait for the counts.
  expect(await within(folders).findByRole("button", { name: "Inbox 1 unread" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  expect(within(folders).getByRole("button", { name: "Unread 1" })).toBeInTheDocument();
  expect(within(folders).getByRole("button", { name: "Archived 1" })).toBeInTheDocument();
  // Unread items say so to screen readers, not just with a dot and bold.
  expect(within(listRegion()).getByRole("button", { name: /^Unread: Ada Lovelace/ })).toBeInTheDocument();
  expect(within(listRegion()).getByRole("heading", { name: "Today" })).toBeInTheDocument();
  await waitFor(() => expect(document.title).toBe("(1) Inquiries · Globomantics"));
});

test("the account menu shows who is signed in", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await openAccountMenu(user);
  expect(screen.getByText("owner@example.test", { selector: "strong" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Account: owner@example.test" })).toHaveAttribute("aria-expanded", "true");
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("button", { name: "Sign out" })).not.toBeInTheDocument();
});

test("opening an inquiry shows it in full and marks it read", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await user.click(await screen.findByRole("button", { name: /Ada Lovelace/ }));
  expect(within(reader()).getByRole("heading", { name: "Inquiry about 83 Rowan Row, Leiden" })).toBeInTheDocument();
  expect(within(reader()).getByText("Ada Lovelace")).toBeInTheDocument();
  expect(within(reader()).getByText("Is there a garden?")).toBeInTheDocument();
  expect(within(reader()).getByRole("link", { name: "View listing" })).toHaveAttribute("href", "/house/42");
  expect(within(reader()).getByRole("link", { name: "Reply" })).toHaveAttribute(
    "href",
    "mailto:ada%40example.test?subject=Re%3A%20Your%20inquiry%20about%2083%20Rowan%20Row%2C%20Leiden"
  );
  expect(within(reader()).getByText("1 of 2")).toBeInTheDocument();
  expect(fake.state.updates).toHaveLength(1);
  expect(fake.state.updates[0].changes).toHaveProperty("read_at");
  expect(screen.getByRole("button", { name: "Unread" })).toBeInTheDocument();
});

test("the actions are a toolbar with one tab stop and arrow keys", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await user.click(await screen.findByRole("button", { name: /Ada Lovelace/ }));
  const toolbar = within(reader()).getByRole("toolbar", { name: "Inquiry actions" });
  const archive = within(toolbar).getByRole("button", { name: "Archive" });
  const others = within(toolbar).getAllByRole("button").filter((b) => b !== archive);
  expect(archive).toHaveAttribute("tabindex", "0");
  others.forEach((b) => expect(b).toHaveAttribute("tabindex", "-1"));
  archive.focus();
  await user.keyboard("{ArrowRight}");
  expect(within(toolbar).getByRole("button", { name: "Delete" })).toHaveFocus();
  // "Newer" is unavailable on the newest one, but still reachable.
  expect(within(toolbar).getByRole("button", { name: "Newer" })).toHaveAttribute("aria-disabled", "true");
});

test("archive moves an inquiry out of the inbox, with Undo", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await user.click(await screen.findByRole("button", { name: /Grace Hopper/ }));
  await user.click(within(reader()).getByRole("button", { name: "Archive" }));
  expect(await screen.findByText("Inquiry archived.")).toBeInTheDocument();
  expect(within(listRegion()).queryByRole("button", { name: /Grace Hopper/ })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Archived 2" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(await within(listRegion()).findByRole("button", { name: /Grace Hopper/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Archived 1" })).toBeInTheDocument();
  // Undo brings you back to the inquiry.
  expect(within(reader()).getByRole("heading", { name: "Inquiry about 6 Amber Hollow, Bergen" })).toHaveFocus();
});

test("archived inquiries can be moved back to the inbox", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await user.click(await screen.findByRole("button", { name: "Archived 1" }));
  await user.click(within(listRegion("Archived")).getByRole("button", { name: /Old Archive/ }));
  await user.click(within(reader()).getByRole("button", { name: "Move to inbox" }));
  expect(await screen.findByText("Moved to inbox.")).toBeInTheDocument();
  expect(within(listRegion("Archived")).getByText("Nothing archived")).toBeInTheDocument();
});

test("delete takes effect after the Undo window, and Undo keeps it", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);

  await user.click(await screen.findByRole("button", { name: /Ada Lovelace/ }));
  await user.click(within(reader()).getByRole("button", { name: "Delete" }));
  expect(await screen.findByText("Inquiry deleted.")).toBeInTheDocument();
  expect(within(listRegion()).queryByRole("button", { name: /Ada Lovelace/ })).not.toBeInTheDocument();
  // Nothing is deleted while Undo is still offered.
  expect(fake.state.deletes).toHaveLength(0);
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(await within(listRegion()).findByRole("button", { name: /Ada Lovelace/ })).toBeInTheDocument();
  expect(fake.state.deletes).toHaveLength(0);

  await user.click(within(reader()).getByRole("button", { name: "Delete" }));
  await user.click(await screen.findByRole("button", { name: "Dismiss" }));
  await waitFor(() => expect(fake.state.deletes).toHaveLength(1));
});

test("mark as unread goes back to the list and shows it as unread", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await user.click(await screen.findByRole("button", { name: /Grace Hopper/ }));
  await user.click(within(reader()).getByRole("button", { name: "Mark as unread" }));
  expect(await screen.findByText("Marked as unread.")).toBeInTheDocument();
  expect(within(listRegion()).getByRole("button", { name: /^Unread: Grace Hopper/ })).toHaveFocus();
  expect(screen.getByRole("button", { name: "Inbox 2 unread" })).toBeInTheDocument();
});

test("Gmail's keyboard shortcuts: j/k to move, e to archive, / to search", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await within(listRegion()).findByRole("button", { name: /Ada Lovelace/ });

  await user.keyboard("j");
  expect(within(reader()).getByText("1 of 2")).toBeInTheDocument();
  await user.keyboard("j");
  expect(within(reader()).getByText("2 of 2")).toBeInTheDocument();
  await user.keyboard("k");
  expect(within(reader()).getByText("1 of 2")).toBeInTheDocument();
  await user.keyboard("e");
  expect(await screen.findByText("Inquiry archived.")).toBeInTheDocument();
  await user.keyboard("/");
  expect(screen.getByRole("searchbox", { name: "Search inquiries" })).toHaveFocus();
  // Typing in the search box doesn't trigger shortcuts.
  await user.keyboard("je");
  expect(screen.getByRole("searchbox")).toHaveValue("je");
});

test("? shows the keyboard shortcuts", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await within(listRegion()).findByRole("button", { name: /Ada Lovelace/ });
  await user.keyboard("?");
  expect(screen.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeInTheDocument();
});

test("search narrows the list, and says so when nothing matches", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  const search = await screen.findByRole("searchbox", { name: "Search inquiries" });
  await user.type(search, "bergen");
  expect(within(listRegion()).getAllByRole("button")).toHaveLength(1);
  expect(within(listRegion()).getByRole("button", { name: /Grace Hopper/ })).toBeInTheDocument();

  await user.clear(search);
  await user.type(search, "nobody");
  expect(within(listRegion()).getByRole("heading", { name: /No results for “nobody”/ })).toBeInTheDocument();
  await user.click(within(listRegion()).getByRole("button", { name: "Clear search" }));
  expect(search).toHaveValue("");
  expect(search).toHaveFocus();
});

test("copy email address puts it on the clipboard", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await user.click(await screen.findByRole("button", { name: /Ada Lovelace/ }));
  await user.click(within(reader()).getByRole("button", { name: "Copy email address" }));
  expect(await screen.findByText("Email address copied.", { selector: ".snackbar__message" })).toBeInTheDocument();
  await expect(navigator.clipboard.readText()).resolves.toBe("ada@example.test");
});

test("sign out from the account menu returns to the sign-in screen", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await openAccountMenu(user);
  await user.click(screen.getByRole("button", { name: "Sign out" }));
  expect(await screen.findByRole("heading", { name: "Sign in to your inbox" })).toBeInTheDocument();
});
