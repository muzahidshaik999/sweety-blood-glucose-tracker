# Vercel deployment

Sweety has two deployable applications: a React/Vite frontend and an Express API. Create two Vercel projects from the same GitHub repository and set each project's **Root Directory** as described below. Do not deploy this `deployment` folder by itself; it contains these instructions, while the application source stays in `client/` and `server/`.

The API also needs a PostgreSQL database reachable from the public internet. PostgreSQL running on your computer or pgAdmin's local server cannot be reached by Vercel. Create a hosted PostgreSQL database and use its connection URL. Prefer the provider's pooled connection URL when available.

## 1. Deploy the frontend

1. In Vercel, import `muzahidshaik999/sweety-blood-glucose-tracker` as a new project.
2. Set **Root Directory** to `client`.
3. Keep the detected Vite framework, build command (`npm run build`), and output directory (`dist`). `client/vercel.json` provides the React Router fallback for direct links such as `/login` and `/reports`.
4. Add this environment variable for Production (and Preview if you use preview deployments):

   | Name | Value |
   | --- | --- |
   | `VITE_API_URL` | `https://<your-api-project>.vercel.app/api` |

   You can initially use a temporary API hostname; update this variable after creating the API project and redeploy the frontend.

5. Deploy and copy the frontend's Vercel domain. Use that exact `https://...` origin in the API's `FRONTEND_URL` setting.

## 2. Deploy the API

1. Create a second Vercel project from the same GitHub repository.
2. Set **Root Directory** to `server`. Vercel detects the Express app exported from `src/app.js`.
3. Add these environment variables to the API project for Production (and Preview as appropriate):

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | Hosted PostgreSQL connection URL from your database provider |
   | `JWT_SECRET` | A unique, long random secret; do not reuse the example value |
   | `JWT_EXPIRES_IN` | `7d` |
   | `NODE_ENV` | `production` |
   | `FRONTEND_URL` | The exact frontend Vercel origin, e.g. `https://sweety-example.vercel.app` |
   | `DB_POOL_MAX` | `5` |

   Keep database and JWT secrets in Vercel's **API project** environment variables. Do not use `VITE_` names for secrets; Vite variables are exposed to the browser.

4. Deploy the API and verify `https://<your-api-project>.vercel.app/api/health` returns JSON with `"status":"ok"`.

## 3. Initialize the hosted database

Run the existing schema initializer once against the hosted database. In PowerShell, open a terminal in `server/` and run:

```powershell
npm ci
$env:DATABASE_URL = "<paste the hosted PostgreSQL connection URL>"
npm run init-db
Remove-Item Env:DATABASE_URL
```

This creates the tables and indexes expected by the API. Use the same hosted database URL in the Vercel API project's `DATABASE_URL` setting. Do not commit the URL or paste it into frontend settings.

## 4. Connect and redeploy

After both Vercel projects exist:

1. Set the API project's `FRONTEND_URL` to the frontend's final domain and redeploy the API.
2. Set the frontend project's `VITE_API_URL` to the API's final domain plus `/api`, then redeploy the frontend. This value is embedded during the frontend build.
3. Open the frontend domain, create an account, and confirm sign-in, reading creation, and reports.

If Vercel deploys Preview URLs, add the preview frontend's origin to CORS before expecting API calls from those previews. The current API uses one exact `FRONTEND_URL` origin.

## Troubleshooting

- **API cannot connect to PostgreSQL:** confirm the database is hosted, the URL/credentials are correct, and the provider allows TLS connections from Vercel. `DATABASE_URL` takes precedence over the individual `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` variables.
- **Frontend shows a network error:** check that `VITE_API_URL` ends in `/api`, that the API health URL responds, and that `FRONTEND_URL` exactly matches the deployed frontend origin. Redeploy the frontend after changing `VITE_API_URL`.
- **Dashboard URL shows a 404 after refresh:** confirm the Vercel frontend project's Root Directory is `client`, so it picks up `client/vercel.json`.

## References

- [Vercel Express deployment](https://vercel.com/docs/frameworks/backend/express)
- [Vercel project configuration](https://vercel.com/docs/project-configuration/vercel-json)
- [Vercel rewrites](https://vercel.com/docs/routing/rewrites)
- [node-postgres connection strings](https://node-postgres.com/features/connecting)
