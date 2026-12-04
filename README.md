# Gradia frontend

Gradia is a Swiss Standard German academic dashboard. This repository contains the React and TypeScript application for Netlify. The Java and MariaDB API is maintained in the [Gradia backend repository](https://git.sunrise-avengers.ch/mogicato/gradia).

## Work locally

Use Node.js 24. Start the backend with its `local` profile and listen on port 8080. Then run the frontend.

```sh
npm ci
npm run dev
```

Open [Gradia locally](http://localhost:5173). Vite forwards `/api` to the local backend. Use `GRADIA_DEV_API` if the local backend listens on a different address.

## Verify the application

```sh
npm run lint
npm test
npm run build
```

For browser tests, start the local backend and disposable database, then run `npx playwright install chromium` and `npm run test:e2e`.

## Deploy on Netlify

Connect the GitHub repository on branch `main`. Use the repository root as the base directory. The checked-in `netlify.toml` runs the production build, publishes `dist/`, applies security headers and handles direct navigation to app pages.

Keep `VITE_API_BASE_URL` unset for this site. Netlify rewrites `/api/*` to `https://gradia.sunrise-avengers.ch/api/*`, keeping browser requests and session cookies on the frontend origin. The Vite proxy still handles local requests to the local backend.

The OKD backend pipeline allows `https://gradia-grades.netlify.app` by default. If the published project address differs, set `NETLIFY_ORIGIN` in GitLab to the exact HTTPS frontend origin and deploy the backend again. Confirm `/readyz` on the public API, then test registration, login, refresh and logout via Netlify. [Netlify proxy documentation](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/)
