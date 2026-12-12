# Globomantics

A small React single-page app for browsing houses for sale around the world. Pick a country to see its listings, open a house for its details, and send an inquiry about it by email.

Built with [React](https://react.dev/) 18, [React Router](https://reactrouter.com/) 7, [Bootstrap](https://getbootstrap.com/) 5 and [Vite](https://vite.dev/). The inquiry form sends email through [EmailJS](https://www.emailjs.com/).

## Requirements

- Node.js 22 (22.22.2 or later) or 24 (24.15 or later)
- npm (the project uses `package-lock.json`; don't use Yarn)

## Getting started

```bash
npm ci
cp .env.example .env.local   # then fill in your EmailJS settings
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

## Configuration

The inquiry form needs an EmailJS account. Set these in `.env.local` (never commit real values):

| Variable | Where to find it in EmailJS |
| --- | --- |
| `VITE_EMAILJS_SERVICE_ID` | Email Services → your service ID |
| `VITE_EMAILJS_TEMPLATE_ID` | Email Templates → your template ID |
| `VITE_EMAILJS_PUBLIC_KEY` | Account → General → Public key |

The template receives the fields `name`, `email`, `remarks` and `house` (the property's address). Without these settings the site still works, but sending an inquiry shows an error message.

## Project layout

```
public/          static files served as-is (houses.json, house photos, icons)
src/main-page/   app shell: routes, header, country filter, featured house
src/searchresults/  results table for one country
src/house/       house details page and inquiry form
src/test/        test fixtures and helpers
```

House listings are read from `public/houses.json`; photos live in `public/images/<photo>.jpeg`.

## License

[MIT](LICENSE)
