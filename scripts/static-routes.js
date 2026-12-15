// Vite build plugin: give every house and country page its own HTML file.
//
// The app is a single-page app, but GitHub Pages only knows about files.
// Without this, /house/42 is served by the 404.html fallback with an HTTP
// 404 status: people see the page, but search engines and link previews
// treat it as missing. GitHub Pages serves /house/42 from house/42.html,
// so writing one copy of index.html per route (with its own title,
// description and preview tags) makes every real page a 200.
//
// Also writes 404.html (for URLs that really don't exist), and, when
// SITE_URL is set (the deploy workflow sets it), canonical links,
// absolute preview images, sitemap.xml and the sitemap line in robots.txt.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const escapeHtml = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default function staticRoutes() {
  let outDir;
  let base;
  return {
    name: "globomantics-static-routes",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
      base = config.base;
    },
    closeBundle() {
      const siteUrl = (process.env.SITE_URL ?? "").replace(/\/$/, "");
      const template = readFileSync(join(outDir, "index.html"), "utf8");
      const houses = JSON.parse(readFileSync(join(outDir, "houses.json"), "utf8"));
      const countries = Array.from(new Set(houses.map((h) => h.country))).sort();

      // Absolute URL for a path inside the site, when the site URL is known.
      const absolute = (path) => (siteUrl ? `${siteUrl}/${path}`.replace(/\/+$/, "") || siteUrl : null);

      const render = ({ title, description, path, image, noindex }) => {
        const tags = [
          `<meta property="og:site_name" content="Globomantics" />`,
          `<meta property="og:type" content="website" />`,
          `<meta property="og:title" content="${escapeHtml(title)}" />`,
          `<meta property="og:description" content="${escapeHtml(description)}" />`,
          `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}" />`,
        ];
        if (noindex) tags.push(`<meta name="robots" content="noindex" />`);
        if (siteUrl && path !== null) {
          tags.push(`<link rel="canonical" href="${escapeHtml(absolute(path))}" />`);
          tags.push(`<meta property="og:url" content="${escapeHtml(absolute(path))}" />`);
        }
        if (siteUrl && image) tags.push(`<meta property="og:image" content="${escapeHtml(absolute(image))}" />`);
        return template
          .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
          .replace(
            /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
            `<meta name="description" content="${escapeHtml(description)}" />`
          )
          .replace("</head>", `    ${tags.join("\n    ")}\n  </head>`);
      };

      const write = (file, html) => {
        const target = join(outDir, file);
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, html);
      };

      const pages = [""];
      write("index.html", render({
        title: "Globomantics · Homes all over the world",
        description: `${houses.length} hand-picked homes for sale in ${countries.length} countries. Search by city, price, bedrooms and property type.`,
        path: "",
      }));

      for (const country of countries) {
        const n = houses.filter((h) => h.country === country).length;
        const path = `searchresults/${encodeURIComponent(country)}`;
        pages.push(path);
        write(`searchresults/${country}.html`, render({
          title: `Homes in ${country} · Globomantics`,
          description: `${n} ${n === 1 ? "home" : "homes"} for sale in ${country}. Filter by price, bedrooms and property type.`,
          path,
        }));
      }

      for (const h of houses) {
        const path = `house/${h.id}`;
        pages.push(path);
        write(`house/${h.id}.html`, render({
          title: `${h.address} · Globomantics`,
          description: `${h.type ?? "Home"} with ${h.bedrooms} bedroom${h.bedrooms === 1 ? "" : "s"} in ${h.city}, ${h.country}. Asking ${usd.format(h.price)}.`,
          path,
          image: `images/${h.photo}-1024.webp`,
        }));
      }

      // The admin inbox: a real page (no 404), but never in search results
      // or the sitemap.
      write("admin.html", render({
        title: "Inquiries · Globomantics",
        description: "Admin inbox.",
        path: null,
        noindex: true,
      }));

      // Everything else: the app shows its own "Page not found".
      write("404.html", render({
        title: "Page not found · Globomantics",
        description: "This page doesn't exist. Browse all homes on Globomantics.",
        path: null,
        noindex: true,
      }));

      if (siteUrl) {
        const urls = pages.map((p) => `  <url><loc>${escapeHtml(absolute(p) + (p === "" ? "/" : ""))}</loc></url>`);
        write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
        const robots = readFileSync(join(outDir, "robots.txt"), "utf8").trimEnd();
        write("robots.txt", `${robots}\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
      }

      this.info?.(`wrote ${pages.length} page files${siteUrl ? " and sitemap.xml" : ""} (base ${base})`);
    },
  };
}
