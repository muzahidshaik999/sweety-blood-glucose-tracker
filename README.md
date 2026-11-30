# Sweety — Blood Glucose Tracker

Sweety is a personal blood glucose tracking web app. A signed-in user can record up to four readings per day, review daily and monthly reports, and keep optional health details in a private profile.

> **Stack note:** This is a PostgreSQL, Express, React, and Node.js project (PERN). It does not use MongoDB.

## Features

- Sign up and log in with bcrypt-hashed passwords and JWT authentication.
- Create, view, edit, and delete readings for four fixed daily time slots.
- Validate readings in the browser and API: mg/dL values must be whole numbers from 40 to 600, dates cannot be in the future, and each slot can be recorded once per day.
- Browse readings with pagination and optional date filtering.
- View daily, month-to-date, and previous-month summaries with count, highest, lowest, average, and a monthly trend chart.
- Save optional personal health details such as blood group, diabetes status, medications, allergies, and care notes.
- Run the complete app locally or with Docker Compose.

## Requirements

For local development:

- Node.js 20 or newer and npm.
- PostgreSQL 14 or newer.

For the containerized setup, install Docker Desktop or Docker Engine with the Compose plugin.

## Local setup

### 1. Create a PostgreSQL role and database

Connect to PostgreSQL as an administrator and run:

```sql
CREATE ROLE sweety_user LOGIN PASSWORD 'choose-a-local-password';
CREATE DATABASE sweety_db OWNER sweety_user;
```

If the role or database already exists, reuse it and make sure the role owns the database or has permission to create tables and indexes.

### 2. Configure the API

Copy the root environment example into the server directory and update the database password and JWT secret:

```powershell
Copy-Item ..\.env.example .env
```

Run these commands from `server/`. On macOS/Linux, use `cp ../.env.example .env` instead. The server reads `server/.env` when started from that directory.

At minimum, set `DB_USER=sweety_user`, `DB_PASSWORD` to the password you chose, and set `JWT_SECRET` to a long random value. Do not commit `.env` files or use development secrets in a deployed environment.

Install dependencies, initialize the schema, and optionally seed the demo account:

```bash
npm ci
npm run init-db
npm run seed       # Optional; resets demo@sweety.com readings and creates sample data
npm run dev
```

The API runs at `http://localhost:3000`. Its health endpoint is `http://localhost:3000/api/health`.

### 3. Configure and run the React app

In a second terminal:

```bash
cd client
npm ci
npm run dev
```

Vite runs at `http://localhost:5173`. By default, the client calls `http://localhost:3000/api`. To use a different API URL, set `VITE_API_URL` in `client/.env.local` (for example, `VITE_API_URL=http://localhost:3000/api`) and restart Vite.

## Docker Compose

From the project root, copy the environment template and set a private database password and a long random JWT secret:

```powershell
Copy-Item .env.example .env
```

Then start the services:

```bash
docker compose up --build
```

Open `http://localhost`. The API is available at `http://localhost:3000/api`; PostgreSQL is exposed on port `5432`. The compose configuration uses the root `.env` for database credentials and the JWT secret. The frontend image uses `/api` and Nginx proxies those requests to the API container.

To add sample readings after startup:

```bash
docker compose exec server npm run seed
```

The seed command clears and recreates readings for the demo account. Avoid running it if you want to keep that account's existing sample history. PostgreSQL initialization scripts run automatically only when the database volume is first created. Profile storage is also created automatically by the API when first used.

To stop the app, run `docker compose down`. This keeps the database volume. `docker compose down -v` deletes the database volume and all data stored in it.

## Environment variables

The root `.env.example` lists the variables used by local development and Docker Compose:

| Variable | Purpose | Local default/example |
| --- | --- | --- |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_NAME` | Application database | `sweety_db` |
| `DB_USER` | PostgreSQL role | `sweety_user` |
| `DB_PASSWORD` | PostgreSQL password | Set your own value |
| `DATABASE_URL` | Optional full PostgreSQL URL; overrides the individual `DB_*` settings | Set your provider's connection URL |
| `DB_POOL_MAX` | Maximum PostgreSQL connections per API instance | `5` |
| `PORT` | API listen port | `3000` |
| `NODE_ENV` | Runtime mode | `development` |
| `JWT_SECRET` | Signs authentication tokens | Set a long random value |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `FRONTEND_URL` | Allowed browser origin for API CORS | `http://localhost:5173` |
| `VITE_API_URL` | API URL used by the frontend build | `http://localhost:3000/api` |

The Docker Compose service overrides `DB_HOST` and `FRONTEND_URL` for its internal network. The frontend Docker image is built with `VITE_API_URL=/api`.

## Deploy to Vercel

See [`deployment/README.md`](deployment/README.md) for the Vercel project settings and hosted PostgreSQL requirements.

## Tests and linting

GitHub Actions runs the frontend tests, build, and lint along with the API test suite against a temporary PostgreSQL service on each push and pull request.

### Frontend tests

```bash
cd client
npm ci
npm run test:run
```

### API tests

The API tests write and delete named fixture accounts. Run them against a disposable test database, never a database containing personal or production data. Create the test database, configure `server/.env` to use it, then initialize its schema:

```bash
cd server
npm ci
npm run init-db
npm test
```

For example, set `DB_NAME=sweety_test_db` in `server/.env` before initializing and running the tests. PostgreSQL must be running and reachable for the API tests.

### Frontend lint

```bash
cd client
npm run lint
```

## Demo account

After running `npm run seed` from `server/` (or `docker compose exec server npm run seed`):

- **Email:** `demo@sweety.com`
- **Password:** `Password123!`

This is a local demonstration account only. Do not use these credentials in a deployed environment.

## API overview

All reading, report, and health-profile endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | API health check |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Log in and receive a token |
| `GET` | `/api/auth/profile` | Get basic account details |
| `GET` | `/api/profile` | Get private health profile |
| `PUT` | `/api/profile` | Update private health profile |
| `POST` | `/api/readings` | Add a reading |
| `GET` | `/api/readings?page=1&limit=20&date=YYYY-MM-DD` | List the current user's readings |
| `PUT` | `/api/readings/:id` | Update one of the current user's readings |
| `DELETE` | `/api/readings/:id` | Delete one of the current user's readings |
| `GET` | `/api/reports?date=YYYY-MM-DD` | Get daily, month-to-date, and previous-month summaries |

## Validation and report rules

- A glucose value is required and must be an integer from 40 to 600 mg/dL.
- Reading dates must be valid calendar dates and cannot be in the future.
- A user can have one reading per slot per day: Morning (fasting), After breakfast, After lunch, and After dinner. With four fixed slots, this also caps readings at four each day.
- Daily reports include that date's readings and slot labels.
- Month-to-date reports run from the first day of the selected month through the selected date.
- Monthly reports cover the entire month before the selected date's month.
- Empty date ranges return zero readings and null statistics, with a friendly empty state in the UI.
- Averages are rounded to one decimal place.

## Project structure

```text
client/                  React and Vite frontend
  src/components/        Shared UI, forms, charts, and navigation
  src/context/           Authentication state
  src/pages/             Login, registration, dashboard, reports, profile
  src/services/          API client
  src/__tests__/         Frontend tests
server/                  Express API
  src/config/            PostgreSQL connection
  src/controllers/       Authentication, readings, reports, profile handlers
  src/db/                SQL schema, initialization, demo seed
  src/middleware/        Authentication and reading validation
  src/routes/            API route definitions
  tests/                 API integration tests
docker-compose.yml       PostgreSQL, API, and frontend services
.env.example             Environment variable template
```

## Notes and assumptions

- Readings are stored per account; API queries scope reading access to the authenticated user.
- The four time slots are fixed, and glucose values are whole mg/dL values.
- Dates are date-only values. The app uses the server/browser's local calendar date for “today”; deployments serving users across time zones should add an explicit account timezone.
- Health profile fields are optional and scoped to the account. The profile stores text notes but does not upload or store medical report files.
- JWTs are stored in browser storage for this learning project. A production service should consider secure, HTTP-only cookies and a reviewed session lifecycle.
- Docker's database initialization script applies on a fresh data volume. Keep backups before changing database initialization or removing a volume.


The public source repository and project walkthrough are ready to share:

- **GitHub repository:** <https://github.com/muzahidshaik999/sweety-blood-glucose-tracker>
- **Demo video:** <https://drive.google.com/file/d/1LMauS-zT8czc4Zil5SKtS9n_6dxQlvgF/view?usp=sharing>
- **Product guide:** [`docs/Sweety_Product_Guide.docx`](docs/Sweety_Product_Guide.docx)

Before sending the application, confirm the Drive video is accessible to the hiring team and that the public repository contains the final commits you intend them to review.

## Improvements with more time

- Add password recovery and secure session renewal.
- Add exportable reports and optional medical-document attachments with explicit privacy controls.
- Add account timezone preferences and stronger database-backed concurrency guarantees.
- Expand integration and end-to-end coverage, including health-profile privacy and account-isolation scenarios.
- Add automated accessibility checks and a documented deployment process.
