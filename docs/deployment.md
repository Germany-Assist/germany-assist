# Germany Assist deployment runbook

> **Decision records:** architecture decision records (ADRs) live locally in
> `docs/adr/engineering/`, `docs/adr/design/` and `docs/adr/security/` and are
> intentionally not tracked or published in Git/GitHub. This runbook is the
> tracked source of truth for the deployment topology and procedures.

> Current storage state: both environments use real AWS S3 in `eu-central-1`
> (`germany-assist-prod-media` / `germany-assist-staging-media`), with daily DB
> dumps uploaded to `germany-assist-backups/prod/db/`. LocalStack containers
> are no longer running; its volumes are retained only as rollback copies.

## Environments

| | Production | Staging |
|---|---|---|
| URL | https://germany-assist.com | https://staging.germany-assist.com |
| Directory | `/var/www/germany-assist` | `/var/www/germany-assist-staging` |
| Compose | `docker-compose.prod.yml` | `docker-compose.staging.yml` |
| Project | `germany-assist-prod` | `germany-assist-staging` |
| Port | `127.0.0.1:3002` | `127.0.0.1:3003` |
| Database | `germany_assist_prod` | `germany_assist_staging` |
| S3 bucket | `germany-assist-prod-media` | `germany-assist-staging-media` |
| GitHub environment | `production` | `staging` |

`main` is the staging deploy branch. Pushing `main` runs
`.github/workflows/deploy.yml`: `verify` → `deploy-staging` only. Production is
**never** deployed by a push or merge; it is an explicit manual promotion via
`workflow_dispatch` on `main` with `deploy_production=true`, which runs
`deploy-production` after staging succeeds. Agents must not trigger or deploy
production as part of routine add/fix/delete changes unless the user explicitly
requests production.

```bash
# Routine changes go to staging
git push origin main

# Explicit production promotion only when requested
gh workflow run deploy.yml --ref main -f deploy_production=true
```

The script `scripts/ops/deploy-stack.sh` writes the server `.env` from GitHub
environment values, pins the commit, backs up the production DB before
rebuilding, and checks `/ready` locally. The workflow then checks `/ready` and
`/health` over HTTPS.

## Runtime endpoints

- `GET /health` — liveness JSON with environment, commit and build time.
- `GET /ready` — 200 only when startup finished and database + Redis are
  reachable; 503 otherwise. Used by the Docker healthcheck and deploy smoke
  tests.

## Edge and host hardening

- Staging sends `X-Robots-Tag: noindex, nofollow, noarchive` on every HTTPS
  response and serves a `Disallow: /` `robots.txt`; production is unchanged.
  A stronger staging access restriction (HTTP Basic Auth or IP allowlist) is
  intentionally pending the owner's `HUMAN-STAGING-ACCESS` decision.
- Both nginx HTTPS vhosts apply `limit_req` to `/api/auth/` using the shared
  zone in `/etc/nginx/conf.d/germany-assist-rate-limit.conf` (10 r/s per IP,
  burst 20, status 429) as an edge layer in front of the app-level account and
  IP limits.
- Host firewall is UFW with only 22/80/443 open. `fail2ban` is installed with
  the `sshd` jail enabled (`backend = systemd`, 5 retries / 10 min → 1 h ban).
- `/home/deploy/bin/ga-health-alerts.py` runs every 15 minutes from deploy's
  crontab and emails through the production Resend configuration when disk
  (`/` ≥ 85%), memory (≥ 90%), an app/postgres/redis container is unhealthy,
  a container restarted at least twice between checks, the daily backup is
  older than 26 h or has a `.last-failure` marker, or a production/staging TLS
  certificate has fewer than 21 days left. The script throttles repeat alerts
  for 6 h and supports `--dry-run`.
- `/home/deploy/bin/ga-backup-db.sh` writes `.last-success` on completion and
  `.last-failure` on error; the alert script watches both.

## Email delivery

- `SEND_EMAILS=false` by default in staging and the CI smoke stack; production
  uses `SEND_EMAILS=true`.
- When staging email delivery is enabled for owner-approved testing, use a
  dedicated `staging` GitHub environment `RESEND_API_KEY` secret (never reuse
  the production key) and set the `staging` variable `EMAIL_ALLOWLIST` to the
  approved test inbox(es), comma-separated. The app filters every recipient
  against `EMAIL_ALLOWLIST`; non-matching recipients are skipped and logged
  without sending.
- Production leaves `EMAIL_ALLOWLIST` empty so all recipients are delivered.
- Staging uses an isolated demo database; an account from production must be
  created on staging (or signed up there) before password reset can email it.
- `SUPPORT_REPORT_EMAILS` is a comma-separated list of operations inboxes that
  receive new support reports. No staff addresses are hardcoded in source;
  when unset (or empty) the operations copy is skipped, the report is still
  stored for the admin dashboard, and the reporter acknowledgement still sends.
- `ANALYTICS_DIGEST_RECIPIENTS` is a comma-separated list of recipients for the
  daily analytics pulse email. When unset the daily digest falls back to
  verified super-admin account emails; weekly review emails always go to
  verified super admins. If no recipients are available the digest is skipped
  and logged without failing the cron task. Configure it in the app
  environment; the deploy environment must forward the variable to the app
  container for it to reach the server process.

## Payments (Stripe)

- Stripe runs in test mode on both environments today (`STRIPE_MODE=test`).
  Staging must use its own `sk_test_`/`pk_test_` pair and its own webhook
  endpoint at `https://staging.germany-assist.com/payments/webhook`, never
  shared with production (owner dashboard gate `HUMAN-STRIPE`).
- `scripts/ops/deploy-stack.sh` and `server/src/utils/stripe.util.js` both
  reject a secret key whose mode prefix does not match `STRIPE_MODE`.
- The staging webhook endpoint subscribes to the payment intent events plus
  `transfer.created`, `transfer.reversed`, `payout.paid`, `payout.failed` and
  `account.updated` (see `STRIPE_EVENTS` in `server/src/configs/constants.js`).
  Connect/payout events are recorded and acknowledged only; transfer/payout
  side effects on withdrawals are not implemented yet, so provider withdrawals
  remain manual admin approvals paid outside Stripe.
- `GET /api/order/pay` accepts an optional `currency` query parameter
  (`eur`, `usd`, `gbp`, `pln`, `chf`; default `eur`). The PaymentIntent is
  created in that presentment currency and Stripe converts to EUR at
  settlement; the internal ledger, fee split and provider balances stay
  EUR-denominated. Each order stores what the client actually paid in
  `presentment_amount` (integer cents) and `presentment_currency` (migration
  `0019_order_presentment_columns`).
- Platform credit is EUR-denominated, so a checkout that applies credit must
  stay in EUR: non-EUR checkouts with credit are rejected with 422, and the
  webhook refunds a non-EUR charge that carries no EUR order amount instead of
  booking it.
- `STRIPE_CONNECT_ENABLED=true` is read from the environment and forwarded by
  the deploy script, but no Connect onboarding or automated payouts are
  implemented yet. For later Connect testing, Stripe's published German test
  IBAN is `DE89 3704 0044 0532 0130 00`.

## Application security

- **Auth rate limiting:** `server/src/middlewares/authRateLimit.js` uses
  Redis-backed fixed-window counters (atomic Lua INCR/PEXPIRE) keyed by
  SHA-256 hashes of client IP and normalized account identifier, with a
  bounded in-memory fail-safe fallback if Redis is unavailable. Defaults:
  login 30/15m per IP + 10/15m per account; 2FA 10/15m; refresh 120/15m;
  password reset/confirm/verify-reset-code/resend 5/15m; check-email 30/15m;
  verify account 10/15m; Google sign-in 30/15m; signup 10/hour per IP. 429
  responses include `Retry-After`; all limits are overridable via
  `AUTH_RL_*` env vars and `AUTH_RATE_LIMIT_ENABLED=false` is the kill switch.
  nginx adds a 10 r/s per-IP edge limit on `/api/auth/`.
- **Uploads:** every multipart route has an upload rate limit before multer
  (general 120/hour per account + 240/hour per IP; call recordings 20/hour per
  account + 40/hour per IP; `UPLOAD_RATE_LIMIT_ENABLED=false` kill switch) and
  Multer limit errors map to 413/422 JSON. Each route uses a bounded uploader
  (file-count, per-file and total-size ceilings) and auth/ownership/role checks
  run before parsing. Content is validated by extension, declared MIME and
  magic bytes; documents/videos are stored with canonical server MIME types and
  served as attachments with `nosniff`. Call recordings stream through
  mode-0700 temporary disk files to S3 and are cleaned up on completion/error
  (bounded 200 MB cap, disk-backed rather than buffered in heap).
- **CSP/Helmet:** `server/src/configs/securityHeaders.js` removes both
  `'unsafe-eval'` and `'unsafe-inline'` from `script-src` (the two pre-paint
  bootstrap scripts live in the same-origin `/theme-init.js`), keeps the
  required Stripe/Google OAuth and Google Identity Services origins, allows
  fonts only from `'self'`/`data:`, sets COOP `same-origin-allow-popups` and
  CORP `same-origin`, enables `upgrade-insecure-requests` in
  staging/production, and leaves HSTS to nginx. Public `/media` serving is
  restricted to explicit public image prefixes; cohort attachments and
  verification documents remain behind authenticated endpoints.
- **Third-party assets:** Instrument Sans, Instrument Serif and Geist Mono are
  self-hosted as latin/latin-ext WOFF2 files under `client/public/fonts/` and
  declared in `client/src/fonts.css`; `client/index.html` no longer links
  Google Fonts or preconnects to `fonts.googleapis.com`/`fonts.gstatic.com`
  (that referrer disclosed visitor IPs on every page). Google Identity
  Services is lazy-loaded by `GoogleLoginButton.jsx` only when an auth screen
  mounts it, so other pages do not contact `accounts.google.com`. The admin
  service preview no longer hotlinks `via.placeholder.com`; it shows the
  local empty-gallery state when a service has no media. The unused
  `restcountries.com` CSP origin has been removed.
- **Auth/session hardening:** Google sign-in requires `email_verified` and
  enforces provider/admin 2FA; one-time verification/reset tokens are 128-bit
  with attempt caps; refresh tokens carry a `tokenVersion` revoked on password
  change/reset/logout; password-reset/resend responses are generic and login
  uses a dummy bcrypt comparison for unknown accounts.
- **Logging/Sentry:** validation errors never include submitted values; request
  URLs are query-free with tokenized paths redacted; Sentry runs with
  `sendDefaultPii: false`, request-data capture disabled and a `beforeSend`
  scrubber. CI/pre-push secret scanning runs over tracked files.
- **Admin 2FA:** admin/super_admin accounts can enroll TOTP from Dashboard →
  Profile → Two-factor authentication (`/dashboard/profile`). Endpoints
  `GET /api/auth/admin/2fa/status`, `POST /api/auth/admin/2fa/setup|enable|disable`
  enforce admin roles; secrets are pending until a valid code enables them,
  recovery codes are stored hashed and shown once. Password login for enrolled
  admins returns `{ requires2fa, challengeToken }` with no cookies/access token
  and completes through `/api/auth/login/2fa`; provider 2FA flow is unchanged.
  Production active-admin audit (2026-12-16): only
  `admin@germany-assist.com` has an active `super_admin` role; all other
  legacy admin/super_admin roles are inactive; no explicit user permissions are
  assigned to the active super-admin (wildcard role).

## S3 configuration

Each stack supports two modes through `S3_MODE` (GitHub environment variable):

### Real AWS (`S3_MODE=s3`)

Set in each GitHub environment:

- Variables: `S3_BUCKET_NAME` (`germany-assist-prod-media` /
  `germany-assist-staging-media`), `AWS_REGION=eu-central-1`,
  `S3_MODE=s3`.
- Secrets: that environment's `AWS_ACCESS_KEY_ID` and
  `AWS_SECRET_ACCESS_KEY` (IAM user scoped to only its bucket: `s3:ListBucket`
  + `s3:GetBucketLocation` on the bucket, `s3:GetObject`, `s3:PutObject`,
  `s3:DeleteObject` on `bucket/*`).

Leave `S3_ENDPOINT` and `S3_EXTERNAL_ENDPOINT` empty. Both buckets must have
Block Public Access enabled, versioning and default SSE. Public image URLs are
served through `<APP_ORIGIN>/media/<bucket>/<key>`; private documents and call
recordings use authenticated endpoints or S3 presigned URLs.

### Current S3 deployment

Both GitHub environments have `S3_MODE=s3`, `AWS_REGION=eu-central-1`,
the environment-specific `S3_BUCKET_NAME`, and shared `AWS_ACCESS_KEY_ID` /
`AWS_SECRET_ACCESS_KEY` secrets. Public images use
`<APP_ORIGIN>/media/<bucket>/<key>`; direct S3 URLs return 403.

**Credential decision (2026-12-16):** the owner declined rotating the existing
shared S3 key and accepted the residual risk. The key stays in GitHub
environment secrets, the two server `.env` files and
`/home/deploy/.aws/credentials` (all server files `chmod 600`, directories
`700`). An audit on 2026-12-16 found no credential values in repository history,
server/Docker/nginx/compressed logs, the system journal, or recent GitHub
Actions logs. Deploy scripts and health checks never echo secrets; keep it that
way.

Buckets configured:

- `germany-assist-prod-media` — production media (43 migrated objects from
  LocalStack `germany-assist-staging`)
- `germany-assist-staging-media` — staging media
- `germany-assist-backups` — DB backups under `prod/db/`, uploaded daily by
  `/home/deploy/bin/ga-backup-db.sh` with lifecycle expiry after 365 days

All buckets: Block Public Access all on, BucketOwnerEnforced, versioning,
SSE-S3 AES256, TLS-only bucket policy, abort incomplete multipart after 7 days
and noncurrent version cleanup (180 days media, 90 days backups).

### LocalStack rollback bridge

`S3_MODE=localstack` with `docker-compose.localstack.yml` remains for CI/local
testing only. The old volumes (`germany-assist_staging_localstack_data`,
`ga_staging_localstack_data`) are retained as offline rollback copies and are
no longer mounted by production or staging.

### S3 credential rotation (not planned)

The current IAM user `germany-assist` has full S3 access and one key is shared
by production, staging and backups. On 2026-12-16 the owner decided **not** to
rotate this credential; this is an accepted risk and is not a launch blocker.
The scoped policies above remain documented only as a reference if that
decision is ever reversed: create separate least-privilege users, update GitHub
environment secrets and `/home/deploy/.aws/credentials`, verify, then remove the
old access key. Never print or log credential values during any such change.

## Database migrations

Schema changes use versioned, tracked migrations in
`server/src/database/migrations/versions/*.js`, discovered in filename order
and recorded in the `schema_migrations` table. Both Compose stacks include a
one-shot `migrate` service (`node src/database/migrations/migrate.js`); `app`
starts only after it completes successfully (`service_completed_successfully`).
On production the deploy script still takes the pre-deploy backup before
`compose up`, so migrations always run after a fresh dump. The app process never
runs `sequelize.sync({ alter: true })` in staging or production;
`DB_SYNC_ALTER=true` is ignored there and only available for `dev`/`test`.

```bash
# inside a running stack container or the deployed app image
node src/database/migrations/migrate.js --status
node src/database/migrations/migrate.js --dry-run
node src/database/migrations/migrate.js

# from a checkout with dev.env
cd server && npm run migrate -- --status
```

To add a migration, create the next numbered file under
`server/src/database/migrations/versions/` exporting
`{ id, name, async up({ sequelize, queryInterface }) {...} }`. Applied
migrations are immutable: every versioned file's SHA-256 is sealed in
`server/src/database/migrations/versions.checksums.json` (verified by
`npm run eval:standards`, and the runner records the checksum in
`schema_migrations` and refuses to continue if a recorded checksum differs).
After adding a new file, run `npm run db:seal-migrations`; it appends missing
files only and refuses to reseal modified or removed files, or to recreate a
missing or malformed manifest. `npm run eval:standards`, CI `verify` and the
`.githooks/pre-push` hook run the same check and fail when a sealed file changes
or the manifest is stale. Never edit an already-applied migration—ship schema
additions or repairs as a new numbered migration.

The same immutability covers the schema helpers that versioned migrations
import: the `*Migrations.js` files and `specMigrations.js` directly inside
`server/src/database/migrations/` (discovered from the versioned files'
imports). Once the importing migration has been applied on an environment,
editing a helper only changes what *fresh* databases receive — already-migrated
environments never re-run it. That gap is how the public `/events` page broke
on staging on 2026-12-19: `recording_reminder_sent_at` and its companion
columns existed only in an edited `specMigrations.js`, so every
`ProviderEvent` query failed with a missing-column 500 until
`0025_event_recording_lifecycle` shipped the columns as a real migration.
Helpers are sealed in the same manifest under `helpers`, verified by
`npm run eval:standards`, and the runner additionally records their checksums
in `schema_migration_helpers` and refuses to run when a recorded helper
changed or disappeared. Add schema changes as new numbered migrations, never
as helper edits.
Migrations must be idempotent (`IF NOT EXISTS`, guarded updates) so a retry
after a partial failure is safe. For a fresh empty database,
`0001_baseline_schema` creates the model schema with `sequelize.sync()`
(without `alter`) and the later numbered migrations align legacy databases. Do
not re-enable boot-time `alter` as a substitute for a migration.

Migration ids are immutable identifiers, not ordering guarantees. The runner
discovers files in filename order but applies only the *pending* set, recorded
by exported `id` in `schema_migrations`, and parallel work allocates ids
concurrently — so a lower-numbered migration can legitimately land and apply
after higher-numbered ones (for example `0018_provider_type_requests` shipped
after `0019`/`0020` were already applied on staging). Never renumber a
migration that has been applied on any environment: its sealed file would
disappear from `versions.checksums.json` and the ledger would desynchronise.
Renumbering is only acceptable for a migration that has never been applied
anywhere, and only together with the eval-check and manifest updates in the
same change. Order-safety comes from the migration itself: every statement must
be idempotent, and any dependency on another migration's objects must be
expressed as guarded DDL inside the migration, not assumed from numbering.
Reviews therefore check idempotency and object-level dependencies, not numeric
order. The exported `id` must always equal the filename without `.js`;
`npm run eval:standards` enforces that binding.

## Database operations

Back up production manually:

```bash
ssh deploy@167.233.108.26
cd /var/www/germany-assist
docker exec ga-prod-postgres pg_dump -U ga_prod -d germany_assist_prod -Fc -Z 6 \
  > "$HOME/backups/germany-assist-production/manual-$(date -u +%Y%m%dT%H%M%SZ).dump"
```

Restore drill (throwaway container, never touches production):

```bash
# on the server as deploy, or anywhere with Docker
bash scripts/ops/restore-drill.sh /home/deploy/backups/germany-assist-production/<dump>
```

The drill from `predeploy-20261216T114613Z.dump` restored in **13 s** with
`318` users, `486` services, `214` orders, `147` service providers, `838`
assets and `52` public tables. Re-run it after schema or backup changes.

Staging initial data was created once with (never on production):

```bash
cd /var/www/germany-assist-staging
docker compose -p germany-assist-staging -f docker-compose.staging.yml run --rm --no-deps app \
  node src/database/migrateAndSeed.js
# Only with explicit local tool mode and env-supplied passwords; never store
# credentials in the repo or logs:
docker compose -p germany-assist-staging -f docker-compose.staging.yml run --rm --no-deps \
  -e DEV_SEED_LOCAL_TOOL=true -e DEV_SEED_PASSWORD=... app \
  node src/database/seeds/runTestDataSeed.js
```

The dev/test data seed refuses production unconditionally and refuses staging
unless `DEV_SEED_LOCAL_TOOL=true`. In staging it requires `DEV_SEED_PASSWORD`
(or per-account `DEV_SEED_PASSWORD_<ACCOUNT>`) and does not print passwords;
never reuse local/demo credentials in staged or production data.

## Secrets and validation

Staging and production run with `NODE_ENV=staging` / `production`, which enables
strict env validation (`server/src/configs/envValidation.js`) and rejects
missing or committed placeholder secrets. `server/src/configs/serverConfig.js`
fails closed when token secrets are missing outside tests (tests use
`server/test.env`); there is no `"fallback"` JWT secret. Cookies use `Secure`
in both modes. DB TLS is controlled explicitly by `DB_SSL` (false for the
local compose Postgres, true for managed Postgres).

Runtime secrets live only in the GitHub environment and the gitignored server
`.env` (`chmod 600`). Never commit local `.env` / `server/dev.env` files, log
them, or paste them into docs/chat. CI and the local pre-push hook run
`node scripts/security/secret-scan.mjs` over tracked files (placeholder
templates are explicitly allowlisted; local `docs/adr/` folders are never
tracked and are always skipped). The
deploy workflow defaults `S3_MODE` to `s3` when the environment variable is
unset.

## Container hardening

The app image runs as the non-root `node` user with `/app/logs` owned by it.
Production/staging Compose services use immutable image digests, a read-only
root filesystem with tmpfs for `/tmp` and `/app/logs`, `cap_drop: [ALL]`,
`no-new-privileges`, resource limits, localhost-bound ports, and a Redis
config file generated from the environment instead of `--requirepass` CLI
arguments. The dev Compose stack requires local `POSTGRES_PASSWORD` /
`REDIS_PASSWORD` values (see `readme.md`) and binds its ports to `127.0.0.1`.

## Demo account seed safety

`server/src/database/seeds/devAccounts.seed.js` contains no stored passwords.
Local `npm run seed:test` runs generate random passwords printed once locally
(or use `DEV_SEED_PASSWORD` / `DEV_SEED_PASSWORD_<ACCOUNT>`). The seed always
refuses production; staging requires `DEV_SEED_LOCAL_TOOL=true` and
env-supplied passwords and does not print them. Production/staging cleanup of
legacy demo accounts and the temporary admin password rotation remain manual
operator tasks.

## Remaining operational follow-ups

The full task board, owner gates and architecture decisions are kept in local
decision records outside Git; this runbook lists the tracked operational state.
Current external/human items:

- **Closed — T1 S3 credentials:** owner declined rotation on 2026-12-16
  (accepted risk); existing shared key stays, and repository/server/CI logs
  were audited clean.
- `HUMAN-DATA` (T2): choose seeded/demo production data cleanup scope and hand
  over the real admin account; run the read-only inventory in
  `scripts/ops/inventory-production-data.sql` first.
- `HUMAN-STRIPE` (T3): production live keys/webhook when ready; keep staging
  on its own test keys and test webhook endpoint.
- `HUMAN-STAGING-ACCESS` (T5): choose public-noindex (current), HTTP Basic
  Auth, or IP allowlist for staging.
- `HUMAN-HOST` (T6): provision a dedicated staging host (preferred) or approve
  same-host resource limits.
- `HUMAN-SENTRY`, `HUMAN-EMAIL-DNS`, `HUMAN-GOOGLE-OAUTH`, `HUMAN-TURN` (T7):
  external accounts/DNS/TURN; local fail2ban and production health alerts are
  active.
- `HUMAN-CLEANUP` (T9): legacy bucket/volume cleanup after the soak period.

Also change the temporary password for `admin@germany-assist.com` after first
login (stored root-only in `/root/germany-assist-admin-credentials.txt`).

## Retention and purge jobs (optional overrides)

The API's daily retention sweep (`server/src/cron/retention.cron.js`) purges
operational categories by default:
expired auth tokens (30d grace), notifications (read 90d / unread 180d),
analytics events/sessions (395d), analytics consents (1095d), inactive path
progress (730d), ended provider team invites (30d) and old raw Stripe webhook
payloads (90d; new events store only the minimised payload). It never touches
orders, invoices, ledger entries, payouts, withdrawals, disputes or audit logs.

Legal-sensitive categories (verification document binaries 30d after decision,
call recordings 60d, resolved support reports 730d, event registrations and
comments 365d after the event) are implemented but stay in dry-run mode until
`RETENTION_SENSITIVE_ENABLED=true` is set after legal-counsel sign-off. Legal
holds and open disputes are skipped. Every run logs counts only (no row data),
supports `RETENTION_DRY_RUN=true`, and a failure in one category is logged via
the error logger without stopping the other categories.

All values are optional env overrides (defaults shown):

| Env var | Default | Purpose |
|---|---|---|
| `RETENTION_DRY_RUN` | `false` | Report counts without deleting/updating |
| `RETENTION_SENSITIVE_ENABLED` | `false` | Allow destructive sensitive purges |
| `RETENTION_CRON_ENABLED` | `true` | Schedule the daily cron task |
| `RETENTION_CRON_SCHEDULE` | `30 3 * * *` | Cron expression |
| `RETENTION_CRON_TIMEZONE` | `Europe/Berlin` | Cron timezone |
| `RETENTION_TOKEN_GRACE_DAYS` | `30` | Days past expiry before token deletion |
| `RETENTION_NOTIFICATION_READ_DAYS` | `90` | Read notifications retention |
| `RETENTION_NOTIFICATION_UNREAD_DAYS` | `180` | Unread notifications retention |
| `RETENTION_ANALYTICS_DAYS` | `395` | Analytics events/sessions retention |
| `RETENTION_ANALYTICS_CONSENT_DAYS` | `1095` | Analytics consent retention |
| `RETENTION_PATH_PROGRESS_DAYS` | `730` | Inactive path progress retention |
| `RETENTION_INVITE_DAYS` | `30` | Ended/expired provider team invite retention |
| `RETENTION_STRIPE_PAYLOAD_DAYS` | `90` | Raw Stripe payload stripping age |
| `RETENTION_VERIFICATION_DOCS_DAYS` | `30` | Days after verification decision |
| `RETENTION_CALL_RECORDING_DAYS` | `60` | Call recording retention (clamped 30-90) |
| `RETENTION_SUPPORT_REPORT_DAYS` | `730` | Resolved support report retention |
| `RETENTION_EVENT_CONTENT_DAYS` | `365` | Event registrations/comments age after event |
