# CareerConnect Frontend

React and TypeScript client built with Vite. The frontend communicates with the ASP.NET Core API.

## Run locally

```bash
npm install
npm run dev
```

The API base URL defaults to `https://localhost:7203/api`. To override it, create a local `.env.local` file:

```env
VITE_API_BASE_URL=https://localhost:7203/api
```

## Company location maps

Set `VITE_GEOAPIFY_API_KEY` in `.env.local` to show the company location map in job details. Restrict the browser key to your website origins. The company address can also be opened in Google Maps. See [map configuration and checks](docs/MAPS.md).

## Job comparison

Candidates can select 2–3 jobs from search results, job details, or recommendations and compare them at `/jobs/compare`. Selections stay in the current browser tab; no database changes are required. See [behavior and manual checks](docs/JOB-COMPARISON.md).

## Checks

Login sessions are isolated by candidate, employer, and admin portal. See [session behavior and manual checks](docs/AUTH-SESSIONS.md).

```bash
npm run lint
npm test
npm run build
```

## Source layout

- `src/api`: API clients and response types.
- `src/components`: reusable UI grouped by feature and user role.
- `src/layouts`: page shells for candidates, employers, and administrators.
- `src/pages`: route-level screens.
- `src/features`: workflows such as applications, CV builder, offers and payments.
- `src/utils`: shared helpers and form schemas.
