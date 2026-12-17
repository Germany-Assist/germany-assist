# Skill: deployment

# Staging and production deployment

## Topology

Both environments run on the same Hetzner host (`167.233.108.26`) as isolated
Docker Compose stacks with separate directories, ports, networks, Redis
instances and Postgres databases.

| | Production | Staging |
|---|---|---|
| URL | `https://germany-assist.com` | `https://staging.germany-assist.com` |
| App directory | `/var/www/germany-assist` | `/var/www/germany-assist-staging` |
| Compose file | `docker-compose.prod.yml` | `docker-compose.staging.yml` |
| Compose project | `germany-assist-prod` | `germany-assist-staging` |
| Host port | `127.0.0.1:3002:3000` | `127.0.0.1:3003:3000` |
| App container | `ga-prod-app` | `ga-staging-app` |
| Postgres | `ga-prod-postgres` / `ga_prod_pgdata` | `ga-staging-postgres` / `ga_staging_pgdata` |
| Database | `germany_assist_prod` (`ga_prod`) | `germany_assist_staging` (`ga_staging`) |
| Redis | `ga-prod-redis` | `ga-staging-redis` |
| Network | `ga-prod-network` | `ga-staging-network` |
| `NODE_ENV` | `production` | `staging` |

The third Postgres container `abcgerman-db` and the app on port 3000 belong to
an unrelated project. Never touch them.

## Local ADRs

Architecture, feature and deployment decisions live locally in
`docs/adr/engineering/`; design/UX decisions in `docs/adr/design/`; security
audits, remediation plans and accepted risks in `docs/adr/security/`. They are
ignored by Git, never published, and must not be referenced from tracked docs
or changelog links.

## Deployment flow

`main` is the **staging** deploy branch. New changes are committed and pushed
to `main`, which deploys staging only. Production is opt-in: it deploys only
from a manual `workflow_dispatch` that explicitly sets `deploy_production=true`,
and only when the user explicitly requested a production deployment or
promotion in the current task. Never merge, push, trigger or deploy a
production branch as part of routine add/fix/delete work.

`.github/workflows/deploy.yml` runs on pushes to `main`, pull requests and
manual `workflow_dispatch` (input `deploy_production`, default `false`):

1. `verify` — secret scan, dependency audit, i18n parity, client lint,
   changelog eval on pushes, and a Docker smoke test of the staging stack with
   LocalStack.
2. `deploy-staging` — runs on pushes to `main` and dispatched runs on `main`;
   GitHub environment `staging`, SSH to `/var/www/germany-assist-staging`, runs
   `scripts/ops/deploy-stack.sh`, then checks
   `https://staging.germany-assist.com/ready` and `/health`.
3. `deploy-production` — **manual promotion only**: runs only for
   `workflow_dispatch` on `main` with `deploy_production=true`. It depends on
   staging, uses GitHub environment `production`, runs the same script in
   `/var/www/germany-assist` after taking a pre-deploy Postgres dump into
   `/home/deploy/backups/germany-assist-production`, then checks
   `https://germany-assist.com/ready` and `/health`.

```bash
# Routine change: push to main -> verify + staging only
git push origin main

# Explicit production promotion (only when the user asked for production)
gh workflow run deploy.yml --ref main -f deploy_production=true
```

The script writes the gitignored `.env` from per-environment GitHub
variables/secrets, resets to the exact pushed commit, and rebuilds with
`docker compose -p germany-assist-<env> -f docker-compose.<env>.yml up --build -d --wait app`.
Both Compose files define a one-shot `migrate` service
(`server/src/database/migrations/migrate.js`) that records applied files and
their SHA-256 checksums in `schema_migrations`; `app` waits for `migrate` to
complete successfully, and on production it runs after the pre-deploy backup.
Staging/production never run `sequelize.sync({ alter: true })`; versioned
idempotent files live in `server/src/database/migrations/versions/`. Applied
migrations are immutable: `versions.checksums.json` seals their hashes,
`npm run db:seal-migrations` appends only new numbered files and refuses to
reseal modified or removed ones, and the runner fails fast if an applied file
changes. Add new numbered files, run `npm run db:seal-migrations`, then verify
with `npm run eval:standards`; CI `verify` and `.githooks/pre-push` enforce the
same manifest check.
Rollback: reset to the previous commit and rerun the compose command; restore a
pre-deploy dump only if a schema/data migration requires it.

## GitHub environments

Each of `staging` and `production` has its own values; never share secrets
between them.

- Variables: `SERVER_DOMAIN` (`167.233.108.26`), `DEPLOY_PATH`,
  `STACK_PREFIX`, `APP_ORIGIN`, `DB_USERNAME`, `DB_NAME`, `DB_SSL`, `S3_MODE`,
  `S3_BUCKET_NAME`, `AWS_REGION`, `LOCALSTACK_VOLUME_NAME`,
  `STRIPE_MODE`, `STRIPE_PUBLISHABLE_KEY`, `SEND_EMAILS`, `EMAIL_FROM`,
  `EMAIL_ALLOWLIST`, etc.
- Secrets: `DEPLOY_KEY`, `DB_PASSWORD`, `REDIS_PASSWORD`,
  `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `HASH_ID_SALT`, Stripe keys,
  `RESEND_API_KEY`, and AWS/Sentry/Google/TURN secrets when configured.
- Staging has its own deploy SSH key; its public key is the second key in
  `/home/deploy/.ssh/authorized_keys` (`github-actions-staging@germany-assist`).
- Staging `SEND_EMAILS=false` by default so it never emails customers. When
  enabling staging email delivery for owner-approved testing, use a dedicated
  staging `RESEND_API_KEY` (never share the production key), set
  `EMAIL_ALLOWLIST` to the approved test inbox(es), then set `SEND_EMAILS=true`.
  Never enable staging sending with an empty `EMAIL_ALLOWLIST`. It has its own
  Stripe test-mode webhook endpoint at
  `https://staging.germany-assist.com/payments/webhook` with its own signing
  secret.

## Object storage (S3)

Both stacks now run on real AWS S3 in `eu-central-1` (Frankfurt):

- Production bucket: `germany-assist-prod-media`
- Staging bucket: `germany-assist-staging-media`
- Off-site DB backups: `germany-assist-backups` (`prod/db/...`)

GitHub environment settings: `S3_MODE=s3`, `AWS_REGION=eu-central-1`,
`S3_BUCKET_NAME=<environment bucket>`, and secrets `AWS_ACCESS_KEY_ID` /
`AWS_SECRET_ACCESS_KEY`. Leave `S3_ENDPOINT` and `S3_EXTERNAL_ENDPOINT` empty.
All three buckets have Block Public Access on, BucketOwnerEnforced, versioning,
SSE-S3 AES256 encryption, lifecycle rules and a TLS-only bucket policy. Public
`images/` objects are served through `<APP_ORIGIN>/media/<bucket>/<key>`; direct
S3 access is private and returns 403. Private documents and call recordings use
authenticated endpoints or presigned S3 URLs.

The production media was migrated from LocalStack `s3://germany-assist-staging`
to `s3://germany-assist-prod-media` (43 objects, 2,015,523 bytes) and two
`service_providers.image` rows that held old full `/media/germany-assist-staging/...`
URLs were normalized to bare keys. Staging LocalStack had zero objects. The
LocalStack containers are removed; the old volumes
(`germany-assist_staging_localstack_data`, `ga_staging_localstack_data`) are
kept temporarily as rollback copies, not mounted. The app still supports the
`S3_MODE=localstack` bridge via `docker-compose.localstack.yml` for CI/local
work only.

Daily cron backup (`/home/deploy/bin/ga-backup-db.sh`, 02:15 UTC) writes a
local dump under `/home/deploy/backups/germany-assist-production` and uploads
it to `s3://germany-assist-backups/prod/db/` using `/home/deploy/.aws`
(server-only credentials, `chmod 600`). Bucket lifecycle expires backups after
365 days.

`server/src/configs/s3Configs.js` uses cached `HeadBucketCommand` instead of
`ListBuckets`, resolves keys from bare keys, `/media/...` paths and both
path-style/virtual-hosted S3 URLs, and only rewrites presigned URLs when both
`S3_ENDPOINT` and `S3_EXTERNAL_ENDPOINT` are set. `S3_LEGACY_BUCKET_NAMES`
remains available as a comma-separated migration fallback.

IAM access is one `germany-assist` user with full S3 permissions; the same key
is stored in both GitHub environments, the server `.env` files and
`/home/deploy/.aws/credentials` (`chmod 600`). On 2026-12-16 the owner declined
rotation and accepted the residual risk. Never print, echo, commit or log the
credential values; repository/server/Docker/journal/CI logs were audited clean
on 2026-12-16. The scoped IAM policies above remain documented only if that
decision is reversed.

## DNS and nginx

- Namecheap BasicDNS is authoritative: apex, `www` and `staging` A records point
  to `167.233.108.26`.
- TLS certificates:
  - `germany-assist.com` covers apex + `www` (certbot, renews via timer).
  - `staging.germany-assist.com` is a separate certbot cert using webroot
    `/var/www/html`; its port-80 vhost keeps the `/.well-known/acme-challenge/`
    location for renewals. Verify with
    `certbot renew --dry-run --cert-name staging.germany-assist.com`.
- Vhosts:
  - `/etc/nginx/sites-available/germany-assist.com` → `127.0.0.1:3002`
  - `/etc/nginx/sites-available/staging.germany-assist.com` → `127.0.0.1:3003`
  - `/etc/nginx/sites-available/germany-assist-staging` is the port-80
    default_server catch-all → `127.0.0.1:3002` (production). Do not confuse it
    with the staging domain vhost.
- Both HTTPS vhosts set `client_max_body_size 250m`, websocket upgrade headers,
  long proxy timeouts and HSTS. Both also apply an nginx `limit_req` zone
  (`/etc/nginx/conf.d/germany-assist-rate-limit.conf`, 10 r/s per IP, burst 20,
  status 429) to `location ^~ /api/auth/`.
- Staging sends `X-Robots-Tag: noindex, nofollow, noarchive` and serves a
  disallow-all `/robots.txt`. Basic Auth/IP allowlist remains an owner decision
  (`HUMAN-STAGING-ACCESS`).

## Server access

- SSH: user `deploy`, key `~/.ssh/germany-assist-deploy` (GitHub
  `DEPLOY_KEY` production secret); staging has its own deploy key secret.
- Root: `root@167.233.108.26` with local-only `~/.ssh/id_ed25519` for nginx,
  certbot, Docker host admin. Never put root keys in GitHub.
- App logs: `docker compose -p germany-assist-prod -f docker-compose.prod.yml logs -f app`
  (or `germany-assist-staging` / `docker-compose.staging.yml` in the staging dir).
- Health: `GET /health` returns JSON liveness with env/commit; `GET /ready`
  checks startup completion, Postgres and Redis and returns 503 until ready.
- Backups: production deploy writes a pre-deploy dump to
  `/home/deploy/backups/germany-assist-production`; the daily cron also uploads
  a dump to `s3://germany-assist-backups/prod/db/`. DB/Redis/S3 env credentials
  live only in the GitHub environment and each server `.env` (`chmod 600`).
  `/home/deploy/bin/ga-backup-db.sh` writes `.last-success` or `.last-failure`
  markers for monitoring.
- Restore drill: `bash scripts/ops/restore-drill.sh <dump>` restores into a
  throwaway `postgres:18-alpine` container, prints elapsed time and sanity
  counts, then removes the container. Never point it at production.
- Host monitoring: fail2ban `sshd` jail is active; UFW allows only 22/80/443.
  `/home/deploy/bin/ga-health-alerts.py` checks disk/memory/container health +
  restart loops/backup freshness/TLS expiry every 15 min and emails via Resend
  (6 h per-issue throttle, `--dry-run` supported).

## Test data and accounts

- Dev accounts live in `server/src/database/seeds/devAccounts.seed.js` and
  contain no stored passwords. Local `seed:test` generates random passwords
  printed once to the local terminal, or accepts `DEV_SEED_PASSWORD` /
  `DEV_SEED_PASSWORD_<ACCOUNT>` overrides. The seed refuses production; staging
  requires explicit `DEV_SEED_LOCAL_TOOL=true` and env-supplied passwords and
  never prints them.
- Never run `migrateAndSeed.js` or the dev-account seed against production:
  `migrateAndSeed.js` force-syncs/reseeds and the dev seed is refused there.
  Do not put shared demo credentials in docs, repo files or chat.
- Staging was originally initialized with `migrateAndSeed.js` and
  `runTestDataSeed.js`; internet-exposed staging must not keep known demo
  passwords. Remove/disable demo accounts or re-seed with env-supplied random
  passwords as an operator task.
- Production legacy demo/test accounts were locked on 2026-12-16 (311 accounts,
  random passwords + inactive roles) and old JWT secrets rotated. A single
  active super-admin account was created: `admin@germany-assist.com`; its
  temporary password is in root-only
  `/root/germany-assist-admin-credentials.txt`. Change it after first login.
- Secrets stay in untracked local `.env` / `server/dev.env` (never committed).
  CI and `.githooks/pre-push` run `node scripts/security/secret-scan.mjs` over
  tracked files; local ADR folders (`docs/adr/`) and the private security audit
  plan are never tracked or scanned. Never add ADR or audit contents to the
  repo, changelog or CI logs.

## Security hardening

- Auth rate limits (`server/src/middlewares/authRateLimit.js`) are Redis-backed
  with hashed keys and a bounded memory fallback; defaults cover login, 2FA,
  refresh, password reset, verification, email check, Google sign-in and
  signup. `AUTH_RATE_LIMIT_ENABLED=false` disables them in an emergency.
- Upload routes are rate-limited before multer (`uploadRateLimit.js`) and use
  bounded per-route uploaders; auth/ownership checks run before parsing. Upload
  content is validated by extension/MIME/magic bytes and served with safe
  attachment headers. Call recordings stream through mode-0700 temp files to S3
  with cleanup instead of buffering 200 MB in heap.
- CSP (`server/src/configs/securityHeaders.js`) has neither `unsafe-eval` nor
  `unsafe-inline` in `script-src` (the pre-paint scripts are served from
  `/theme-init.js`), sets COOP/CORP, and sends `upgrade-insecure-requests` in
  staging/production. nginx owns HSTS.
- Admin/super_admin TOTP 2FA is managed from Dashboard → Profile and uses
  `user_two_factor_settings` (migration `0010_user_two_factor_settings`).
  Production has only one active super-admin (`admin@germany-assist.com`).

## Known remaining external setup

- Stripe is still in test mode on production (`STRIPE_MODE=test`, `sk_test_`);
  switch to live keys/webhook when ready for real payments.
- S3 IAM rotation (T1) is closed by owner decision (2026-12-16): the shared
  key is retained as an accepted risk; logs were audited clean.
- Monitoring (`SENTRY_DSN`), TURN, and the Google OAuth staging redirect URI
  are configured via the GitHub environment when their accounts are available.
- TURN (when provisioned): configure coturn with `use-auth-secret` and
  `static-auth-secret`, then set the matching value in the existing
  `CALL_TURN_CREDENTIAL` secret plus `CALL_TURN_URLS` as a variable (optionally
  `CALL_TURN_SHARED_SECRET` as an explicit override if the workflow env list is
  updated). `CALL_TURN_USERNAME` is no longer used for ICE credentials. The
  ICE endpoint generates per-user HMAC-SHA1 credentials valid for
  `CALL_TURN_TTL_SECONDS` (default 3600); rotate by updating coturn and the
  app secret together and redeploying — no client rebuild is required. See
  `docs/voice-calls.md`.
- Staging stronger access control (Basic Auth/IP allowlist) awaits the owner's
  `HUMAN-STAGING-ACCESS` decision; local fail2ban and health alerts are active.
