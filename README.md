# Globomantics

A small React single-page app for browsing houses for sale around the world. Search and filter by price, bedrooms and property type, pick a country, open a house for its photo, description and key facts, and send an inquiry. Inquiries land in a private inbox at `/admin`, stored in your own Supabase project.

Built with [React](https://react.dev/) 19, [React Router](https://reactrouter.com/) 7 and [Vite](https://vite.dev/), with plain CSS (no UI framework).

## Requirements

- Node.js 22 (22.22.2 or later) or 24 (24.15 or later)
- npm (the project uses `package-lock.json`; don't use Yarn)

## Getting started

```bash
npm ci
cp .env.example .env.local   # optional: your Supabase URL and publishable key
npm start                    # http://localhost:3000
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` / `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the tests once (Vitest + Testing Library) |
| `npm run test:watch` | Run the tests in watch mode |
| `npm run lint` | Lint the source with ESLint |

## Inquiries and admin inbox

Inquiries are saved in your Supabase project through a single database function that validates them and filters out bots. You read them at **`/admin`** after signing in; only accounts you've made admins can see anything. Setup takes about 10 minutes: see [`supabase/README.md`](supabase/README.md).

The inbox works like a mail app: folders (Inbox, Unread, Archived), a list grouped by date, and a reading pane, which takes the whole screen on phones. Archive, delete and mark-as-unread happen at once with an **Undo** bar; a deletion reaches the database only after that bar closes. Gmail's keyboard shortcuts work too (`j`/`k`, `e`, `#`, `r`, `/`); press `?` for the list.

| Variable | What it is |
| --- | --- |
| `VITE_SUPABASE_URL` | Your project URL, `https://xxxx.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The publishable (or legacy anon) key. It's public by design. Never use the secret key. |

Set both locally in `.env.local`, and for the live site as repository **variables** (Settings → Secrets and variables → Actions → Variables). Without them the site still works; sending an inquiry shows an error, and `/admin` says it isn't set up.

## Deployment

Every push to `main` is built and published to GitHub Pages by `.github/workflows/deploy.yml`, at <https://stalwartquintessence.github.io/Globomantics/>. You can also run it by hand from the Actions tab.

- In the repository settings, **Pages → Build and deployment → Source** must be **GitHub Actions**.
- Every house and country page is written out as its own HTML file at build time (`scripts/static-routes.js`). GitHub Pages then serves them with a normal 200 status and their own title, description and preview image. There's also a `sitemap.xml`, and `404.html` is used only for pages that really don't exist.
- The site lives under `/Globomantics/`. The workflow passes that to the build as `BASE_PATH`. To try a production build under the same path locally, run `BASE_PATH=/Globomantics/ npm run build`.

## Project layout

```
public/              static files served as-is (houses.json, photos, icons)
src/styles.css       design tokens and all styles (no CSS framework)
src/brand/           logo component and the source SVG for the icons
src/main-page/       app shell: routes, header, country chips, home page
src/listings/        listing cards and grid
src/searchresults/   homes in one country
src/house/           house page and inquiry form
src/admin/           the /admin inbox (loaded only on that page)
supabase/            database setup (SQL), its tests and setup guide
src/test/            test fixtures and helpers
```

House listings are read from `public/houses.json`. Each photo exists at two widths, `public/images/<photo>-512.webp` (cards) and `public/images/<photo>-1024.webp` (house page).

### Sample data

The 216 listings are **fictional**: the addresses, prices and descriptions are made up, and nothing is for sale (the site footer says so too). The photos come from [Wikimedia Commons](https://commons.wikimedia.org/) under free licenses (CC BY, CC BY-SA, CC0 and public domain). They are cropped to 3:2 and resized. Each listing's `credit` field holds the photographer, license and a link to the original file, and the house page shows that credit under the photo, as the licenses require. If you replace a photo, update its credit too. The favicon and app icons in `public/` are rendered from `src/brand/mark.svg`.

## License

[MIT](LICENSE)
