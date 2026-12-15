// @vitest-environment node
// Runs Code.gs locally with stand-ins for the Google Apps Script services
// it uses, so its rules are tested without a Google account.
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./Code.gs", import.meta.url), "utf8");

const load = () => {
  const sent = [];
  const cache = new Map();
  const google = {
    MailApp: { sendEmail: (msg) => sent.push(msg) },
    Session: { getEffectiveUser: () => ({ getEmail: () => "owner@example.test" }) },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => (cache.has(k) ? cache.get(k) : null),
        put: (k, v) => cache.set(k, v),
      }),
    },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (text) => ({ setMimeType: () => JSON.parse(text) }),
    },
  };
  const run = new Function(...Object.keys(google), `${source}\nreturn { doPost, doGet };`);
  return { ...run(...Object.values(google)), sent };
};

const post = (script, params) => script.doPost({ parameter: params });
const valid = { name: "Ada Lovelace", email: "ada@example.test", message: "Is there a garden?", house: "12 Valley of Kings, Geneva", page: "https://example.test/house/1" };

test("emails the inquiry to the account owner, with Reply-To set to the visitor", () => {
  const script = load();
  expect(post(script, valid)).toEqual({ ok: true });
  expect(script.sent).toHaveLength(1);
  const [mail] = script.sent;
  expect(mail.to).toBe("owner@example.test");
  expect(mail.replyTo).toBe("ada@example.test");
  expect(mail.subject).toBe("New inquiry: 12 Valley of Kings, Geneva");
  expect(mail.body).toContain("Ada Lovelace <ada@example.test>");
  expect(mail.body).toContain("Is there a garden?");
  expect(mail.htmlBody).toContain('<a href="https://example.test/house/1">');
});

test("can only ever email the owner, whatever the request says", () => {
  const script = load();
  post(script, { ...valid, to: "victim@example.test", email: "x@example.test" });
  expect(script.sent[0].to).toBe("owner@example.test");
});

test("silently drops submissions that fill in the honeypot", () => {
  const script = load();
  expect(post(script, { ...valid, website: "http://spam.example" })).toEqual({ ok: true });
  expect(script.sent).toHaveLength(0);
});

test("rejects a missing name or a malformed email", () => {
  const script = load();
  expect(post(script, { ...valid, name: "  " })).toEqual({ ok: false, error: "invalid" });
  expect(post(script, { ...valid, email: "not-an-email" })).toEqual({ ok: false, error: "invalid" });
  expect(script.sent).toHaveLength(0);
});

test("escapes HTML so a visitor can't inject markup into the email", () => {
  const script = load();
  post(script, { ...valid, name: "<img src=x onerror=alert(1)>", message: "<script>bad()</script>" });
  const { htmlBody } = script.sent[0];
  expect(htmlBody).not.toContain("<img");
  expect(htmlBody).not.toContain("<script>");
  expect(htmlBody).toContain("&lt;script&gt;");
});

test("only links https listing URLs, and trims overlong fields", () => {
  const script = load();
  post(script, { ...valid, page: "javascript:alert(1)", message: "x".repeat(5000) });
  const [mail] = script.sent;
  expect(mail.htmlBody).not.toContain("javascript:");
  expect(mail.body).toContain("x".repeat(2000));
  expect(mail.body).not.toContain("x".repeat(2001));
});

test("allows at most 10 emails a minute", () => {
  const script = load();
  const results = Array.from({ length: 12 }, () => post(script, valid));
  expect(results.filter((r) => r.ok)).toHaveLength(10);
  expect(results.at(-1)).toEqual({ ok: false, error: "busy" });
  expect(script.sent).toHaveLength(10);
});

test("reports a server error instead of throwing", () => {
  const script = load();
  const broken = new Function(
    "MailApp", "Session", "CacheService", "ContentService", "console",
    `${source}\nreturn { doPost };`
  )(
    { sendEmail: () => { throw new Error("quota exceeded"); } },
    { getEffectiveUser: () => ({ getEmail: () => "owner@example.test" }) },
    { getScriptCache: () => ({ get: () => null, put: () => {} }) },
    { MimeType: { JSON: "json" }, createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }) },
    { error: () => {} }
  );
  expect(broken.doPost({ parameter: valid })).toEqual({ ok: false, error: "server" });
  void script;
});

test("a GET shows the endpoint is up", () => {
  expect(load().doGet()).toEqual({ ok: true, service: "globomantics-inquiries" });
});
