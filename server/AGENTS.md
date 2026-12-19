# Server instructions — `server/`

Applies to everything under `server/`. Root rules: `../AGENTS.md` (read its
"Session start" section first). Codebase map: `../docs/codebase-map.md`.

## Stack

- Node.js + Express: `src/app.js` (app assembly), `src/index.js` (entrypoint),
  `src/server.js` (HTTP + Socket.IO). Routers mount under `/api` via
  `src/routes/index.routes.js`.
- Sequelize ORM on PostgreSQL (`src/database/`), Redis + BullMQ queues
  (`src/jobs/`, `src/cron/`), JWT auth via cookies, Stripe payments,
  Winston/Morgan logging, Swagger from `src/openapi/openapi.yaml`.
- Feature modules live in `src/modules/<name>/` (see `docs/codebase-map.md`).

## Commands (run from `server/`)

- `npm start` / `npm run dev` — run the API (env file: `dev.env`)
- `npm test` — unit/integration suite (`tests/index.js`, env: `test.env`)
- `npm run test:e2e` — route e2e tests (`tests/routes/*.e2e.test.js`)
- `node --check <file>` — syntax-check every changed file before committing
- `npm run migrate` — run versioned migrations (`src/database/migrations/`)

## Layout

- `src/modules/<name>/` — feature modules (routes/controller/services/repository
  per module); `src/middlewares/` — JWT auth, rate limits, error handler;
  `src/services/` — shared stripe/escrow/ledger/invoice/refund/badge/email
  services; `src/configs/` — env, DB, Redis, S3, security headers.
- Tests in `tests/` mirror the src layout: `tests/routes/`, `tests/services/`,
  `tests/controllers/`, `tests/utils/`, `tests/migrations/`, `tests/analytics/`.

## Rules

- **Applied migrations are immutable and checksum-sealed.** Never edit a
  migration that has already been applied; add a new file under
  `src/database/migrations/versions/` (seal with `npm run db:seal-migrations`
  from the repo root when the workflow calls for it).
- Auth changes must keep the full chain intact: JWT middleware, verified-user
  guard and route-level rate limits in `src/middlewares/`.
- Never commit `.env` files, secrets or `public/` build output — the pre-push
  secret scan blocks them.
- Personal-data changes (processors, storage, retention, tracking): run the
  privacy-by-design checklist in `docs/privacy-by-design.md` first.
