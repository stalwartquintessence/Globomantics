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

test("asks you to sign in, and explains a wrong password", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  expect(await screen.findByRole("heading", { name: "Sign in to your inbox" })).toBeInTheDocument();
  await signIn(user, "wrong");
  expect(await screen.findByText(/don't match an account/i)).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Inquiries" })).not.toBeInTheDocument();
});

test("accounts that aren't admins get no access", async () => {
  const user = userEvent.setup();
  fake.state.admin = false;
  renderWithRouter(<AdminPage />);
  await signIn(user);
  expect(await screen.findByRole("heading", { name: "No access" })).toBeInTheDocument();
  expect(screen.queryByText("Ada Lovelace")).not.toBeInTheDocument();
});

test("after signing in, shows the inbox with unread counts", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  expect(await screen.findByRole("heading", { name: "Inquiries" })).toBeInTheDocument();
  expect(screen.getByText("Signed in as owner@example.test")).toBeInTheDocument();
  // The heading shows before the list has loaded; wait for the list.
  expect(await screen.findByRole("button", { name: "Inbox 2" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Unread 1" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Archived 1" })).toBeInTheDocument();
  // Unread items say so to screen readers, not just with a dot.
  expect(screen.getByRole("button", { name: /^Unread: Ada Lovelace/ })).toBeInTheDocument();
  await waitFor(() => expect(document.title).toBe("(1) Inquiries · Globomantics"));
});

test("opening an inquiry shows it in full and marks it read", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await user.click(await screen.findByRole("button", { name: /Ada Lovelace/ }));
  const detail = screen.getByRole("region", { name: "Selected inquiry" });
  expect(within(detail).getByRole("heading", { name: "Ada Lovelace" })).toBeInTheDocument();
  expect(within(detail).getByText("Is there a garden?")).toBeInTheDocument();
  expect(within(detail).getByRole("link", { name: "83 Rowan Row, Leiden" })).toHaveAttribute("href", "/house/42");
  expect(within(detail).getByRole("link", { name: "Reply by email" })).toHaveAttribute(
    "href",
    "mailto:ada%40example.test?subject=Your%20inquiry%20about%2083%20Rowan%20Row%2C%20Leiden"
  );
  expect(fake.state.updates).toHaveLength(1);
  expect(fake.state.updates[0].changes).toHaveProperty("read_at");
  expect(screen.getByRole("button", { name: "Unread 0" })).toBeInTheDocument();
});

test("archive moves an inquiry out of the inbox; restore brings it back", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await user.click(await screen.findByRole("button", { name: /Grace Hopper/ }));
  await user.click(screen.getByRole("button", { name: "Archive" }));
  expect(screen.getByRole("button", { name: "Inbox 1" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Archived 2" }));
  await user.click(screen.getByRole("button", { name: /Grace Hopper/ }));
  await user.click(screen.getByRole("button", { name: "Move to inbox" }));
  expect(screen.getByRole("button", { name: "Inbox 2" })).toBeInTheDocument();
});

test("search narrows the list", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await user.type(await screen.findByLabelText("Search inquiries"), "bergen");
  const list = screen.getByRole("region", { name: "Inbox list" });
  expect(within(list).getAllByRole("button")).toHaveLength(1);
  expect(within(list).getByRole("button", { name: /Grace Hopper/ })).toBeInTheDocument();
});

test("delete asks first, then removes the inquiry", async () => {
  const user = userEvent.setup();
  const confirm = vi.spyOn(window, "confirm");
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await user.click(await screen.findByRole("button", { name: /Ada Lovelace/ }));

  confirm.mockReturnValueOnce(false);
  await user.click(screen.getByRole("button", { name: "Delete" }));
  expect(fake.state.deletes).toHaveLength(0);

  confirm.mockReturnValueOnce(true);
  await user.click(screen.getByRole("button", { name: "Delete" }));
  expect(fake.state.deletes).toHaveLength(1);
  expect(screen.queryByRole("button", { name: /Ada Lovelace/ })).not.toBeInTheDocument();
  confirm.mockRestore();
});

test("sign out returns to the sign-in screen", async () => {
  const user = userEvent.setup();
  renderWithRouter(<AdminPage />);
  await signIn(user);
  await user.click(await screen.findByRole("button", { name: "Sign out" }));
  expect(await screen.findByRole("heading", { name: "Sign in to your inbox" })).toBeInTheDocument();
});
