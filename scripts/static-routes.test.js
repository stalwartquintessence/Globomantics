// @vitest-environment node
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import staticRoutes from "./static-routes.js";

const template = `<!DOCTYPE html><html><head>
<meta name="description" content="Old description" />
<title>Globomantics</title>
</head><body><div id="root"></div><script src="/app.js"></script></body></html>`;

const houses = [
  { id: 7, address: "7 Fern Row, Bergen", city: "Bergen", country: "Norway", type: "Cabin", bedrooms: 1, price: 180000, photo: "no-001" },
  { id: 8, address: "8 Wren Close, Den Haag", city: "Den Haag", country: "The Netherlands", type: "Villa", bedrooms: 4, price: 1250000, photo: "nl-002" },
];

const build = (siteUrl) => {
  const dir = mkdtempSync(join(tmpdir(), "routes-"));
  writeFileSync(join(dir, "index.html"), template);
  writeFileSync(join(dir, "houses.json"), JSON.stringify(houses));
  writeFileSync(join(dir, "robots.txt"), "User-agent: *\nDisallow:\n");
  const plugin = staticRoutes();
  plugin.configResolved({ root: dir, build: { outDir: "." }, base: "/Globomantics/" });
  const previous = process.env.SITE_URL;
  if (siteUrl) process.env.SITE_URL = siteUrl;
  else delete process.env.SITE_URL;
  plugin.closeBundle.call({});
  if (previous === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = previous;
  return (file) => (existsSync(join(dir, file)) ? readFileSync(join(dir, file), "utf8") : null);
};

test("writes a page per house and per country, each still loading the app", () => {
  const read = build();
  for (const file of ["house/7.html", "house/8.html", "searchresults/Norway.html", "searchresults/The Netherlands.html"]) {
    expect(read(file)).toContain('<script src="/app.js"></script>');
  }
});

test("each page gets its own title and description", () => {
  const read = build();
  const house = read("house/8.html");
  expect(house).toContain("<title>8 Wren Close, Den Haag · Globomantics</title>");
  expect(house).toContain('content="Villa with 4 bedrooms in Den Haag, The Netherlands. Asking $1,250,000."');
  expect(read("searchresults/Norway.html")).toContain("<title>Homes in Norway · Globomantics</title>");
  expect(read("index.html")).toContain("2 hand-picked homes for sale in 2 countries");
  expect(house).not.toContain("Old description");
});

test("the admin page exists but is kept out of search results and the sitemap", () => {
  const read = build("https://example.test/Globomantics");
  expect(read("admin.html")).toContain('<meta name="robots" content="noindex" />');
  expect(read("admin.html")).toContain('<script src="/app.js"></script>');
  expect(read("sitemap.xml")).not.toContain("admin");
});

test("404.html is for missing pages only and is kept out of search results", () => {
  const read = build();
  expect(read("404.html")).toContain("<title>Page not found · Globomantics</title>");
  expect(read("404.html")).toContain('<meta name="robots" content="noindex" />');
  expect(read("house/7.html")).not.toContain("noindex");
});

test("with SITE_URL: canonical links, absolute preview images and a sitemap", () => {
  const read = build("https://example.test/Globomantics");
  const house = read("house/7.html");
  expect(house).toContain('<link rel="canonical" href="https://example.test/Globomantics/house/7" />');
  expect(house).toContain('<meta property="og:image" content="https://example.test/Globomantics/images/no-001-1024.webp" />');
  const sitemap = read("sitemap.xml");
  expect(sitemap.match(/<url>/g)).toHaveLength(1 + 2 + 2); // home, countries, houses
  expect(sitemap).toContain("<loc>https://example.test/Globomantics/searchresults/The%20Netherlands</loc>");
  expect(read("robots.txt")).toContain("Sitemap: https://example.test/Globomantics/sitemap.xml");
});

test("without SITE_URL there are no absolute URLs or sitemap", () => {
  const read = build();
  expect(read("house/7.html")).not.toContain("canonical");
  expect(read("sitemap.xml")).toBeNull();
});
