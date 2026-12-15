// @vitest-environment node
// Runs the Supabase migration in real Postgres (PGlite), with stand-ins for
// Supabase's roles and auth.uid(), and checks who can do what.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const migration = readFileSync(new URL("./migrations/20261215000000_inquiries.sql", import.meta.url), "utf8");
const OWNER = "11111111-1111-1111-1111-111111111111";
const STRANGER = "22222222-2222-2222-2222-222222222222";

let db;

const attempt = async (sql, params) => {
  try {
    return { rows: (await db.query(sql, params)).rows };
  } catch (e) {
    return { error: e.message };
  }
};

// Act as a visitor ("anon") or a signed-in user ("authenticated").
const as = async (role, userId = "") => {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${userId}', false); set role ${role};`);
};

const submit = async (p) => {
  const r = await attempt("select public.submit_inquiry($1,$2,$3,$4,$5,$6,$7) as r", [
    p.name, p.email, p.message ?? "", p.house_id ?? null, p.house_address ?? null, p.page ?? null, p.website ?? null,
  ]);
  return r.error ? r : r.rows[0].r;
};

const asOwner = async (sql, params) => {
  await db.exec("reset role");
  return (await db.query(sql, params)).rows;
};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users values ('${OWNER}', 'owner@example.test'), ('${STRANGER}', 'stranger@example.test');
  `);
  await db.exec(migration);
  await db.exec(migration); // safe to run again
  await db.exec(`insert into public.admins (user_id) values ('${OWNER}')`);
}, 60_000);

afterAll(() => db?.close());

beforeEach(async () => {
  await asOwner("delete from public.inquiries");
});

describe("visitors", () => {
  test("can submit an inquiry", async () => {
    await as("anon");
    const r = await submit({ name: "Ada", email: "ada@example.test", message: "Garden?", house_id: 1, house_address: "1 Fern Row", page: "https://example.test/house/1" });
    expect(r).toEqual({ ok: true });
    expect(await asOwner("select name, email, house_id from public.inquiries")).toEqual([
      { name: "Ada", email: "ada@example.test", house_id: 1 },
    ]);
  });

  test("can't read, insert directly, or see admins", async () => {
    await as("anon");
    expect((await attempt("select * from public.inquiries")).error).toMatch(/permission denied/);
    expect((await attempt("insert into public.inquiries (name, email) values ('x', 'x@y.z')")).error).toMatch(/permission denied/);
    expect((await attempt("select * from public.admins")).error).toMatch(/permission denied/);
    expect((await attempt("select public.is_admin()")).error).toMatch(/permission denied/);
  });

  test("honeypot submissions report success but store nothing", async () => {
    await as("anon");
    expect(await submit({ name: "Bot", email: "bot@example.test", website: "http://spam" })).toEqual({ ok: true });
    expect(await asOwner("select * from public.inquiries")).toHaveLength(0);
  });

  test("blank names and bad emails are rejected", async () => {
    await as("anon");
    expect(await submit({ name: "  ", email: "a@b.co" })).toEqual({ ok: false, error: "invalid" });
    expect(await submit({ name: "A", email: "not-an-email" })).toEqual({ ok: false, error: "invalid" });
  });

  test("overlong fields are trimmed, unsafe links dropped", async () => {
    await as("anon");
    await submit({ name: "N".repeat(500), email: "long@example.test", message: "m".repeat(9000), page: "javascript:alert(1)" });
    const [row] = await asOwner("select char_length(name) as n, char_length(message) as m, page from public.inquiries");
    expect(row).toEqual({ n: 100, m: 2000, page: null });
  });

  test("at most 10 a minute", async () => {
    await as("anon");
    const results = [];
    for (let i = 0; i < 12; i++) results.push(await submit({ name: "Burst", email: `b${i}@example.test` }));
    expect(results.filter((r) => r.ok)).toHaveLength(10);
    expect(results.at(-1)).toEqual({ ok: false, error: "busy" });
  });
});

describe("signed-in accounts that aren't admins", () => {
  test("see and change nothing", async () => {
    await as("anon");
    await submit({ name: "Ada", email: "ada@example.test" });
    await as("authenticated", STRANGER);
    expect((await attempt("select * from public.inquiries")).rows).toEqual([]);
    expect((await attempt("update public.inquiries set read_at = now() returning id")).rows).toEqual([]);
    expect((await attempt("delete from public.inquiries returning id")).rows).toEqual([]);
    expect((await attempt("select public.is_admin() as a")).rows).toEqual([{ a: false }]);
  });
});

describe("admins", () => {
  test("read, mark, archive and delete inquiries", async () => {
    await as("anon");
    await submit({ name: "Ada", email: "ada@example.test" });
    await as("authenticated", OWNER);
    const rows = (await attempt("select id from public.inquiries")).rows;
    expect(rows).toHaveLength(1);
    expect((await attempt("select public.is_admin() as a")).rows).toEqual([{ a: true }]);
    expect((await attempt("update public.inquiries set read_at = now(), archived_at = now() where id = $1 returning id", [rows[0].id])).rows).toHaveLength(1);
    expect((await attempt("delete from public.inquiries where id = $1 returning id", [rows[0].id])).rows).toHaveLength(1);
  });

  test("can't edit what a visitor wrote, add inquiries, or make new admins", async () => {
    await as("anon");
    await submit({ name: "Ada", email: "ada@example.test" });
    await as("authenticated", OWNER);
    expect((await attempt("update public.inquiries set name = 'changed'")).error).toMatch(/permission denied/);
    expect((await attempt("insert into public.inquiries (name, email) values ('x', 'x@y.z')")).error).toMatch(/permission denied/);
    expect((await attempt(`insert into public.admins (user_id) values ('${STRANGER}')`)).error).toMatch(/permission denied/);
  });
});
