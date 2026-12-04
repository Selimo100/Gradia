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

Set `VITE_API_BASE_URL` to the approved HTTPS API origin for a direct browser connection. The backend must allow the exact frontend origin in `APP_ALLOWED_ORIGINS`. To keep the default Lax session cookie, use same-site HTTPS origins or a same-origin reverse proxy with trusted access to the backend. See [Netlify's proxy documentation](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/). The supplied OKD LAB route is reachable only where its private network, DNS and CA are available. Confirm registration, login, refresh and logout in the production browser before making the app available to users.
