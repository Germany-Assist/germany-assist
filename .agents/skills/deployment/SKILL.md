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

## Deployment flow

`.github/workflows/deploy.yml` runs on pushes to `main`, pull requests and
manual `workflow_dispatch`:

1. `verify` — i18n parity, client lint, changelog eval on pushes, and a Docker
   smoke test of the staging stack with LocalStack.
2. `deploy-staging` — GitHub environment `staging`, SSH to
   `/var/www/germany-assist-staging`, runs `scripts/ops/deploy-stack.sh`, then
   checks `https://staging.germany-assist.com/ready` and `/health`.
3. `deploy-production` — depends on staging, GitHub environment `production`,
   runs the same script in `/var/www/germany-assist` after taking a pre-deploy
   Postgres dump into `/home/deploy/backups/germany-assist-production`, then
   checks `https://germany-assist.com/ready` and `/health`.

The script writes the gitignored `.env` from per-environment GitHub
variables/secrets, resets to the exact pushed commit, and rebuilds with
`docker compose -p germany-assist-<env> -f docker-compose.<env>.yml up --build -d --wait app`.
Rollback: reset to the previous commit and rerun the compose command; restore a
pre-deploy dump only if a schema/data migration requires it.

## GitHub environments

Each of `staging` and `production` has its own values; never share secrets
between them.

- Variables: `SERVER_DOMAIN` (`167.233.108.26`), `DEPLOY_PATH`,
  `STACK_PREFIX`, `APP_ORIGIN`, `DB_USERNAME`, `DB_NAME`, `DB_SSL`, `S3_MODE`,
  `S3_BUCKET_NAME`, `AWS_REGION`, `LOCALSTACK_VOLUME_NAME`,
  `STRIPE_MODE`, `STRIPE_PUBLISHABLE_KEY`, `SEND_EMAILS`, `EMAIL_FROM`, etc.
- Secrets: `DEPLOY_KEY`, `DB_PASSWORD`, `REDIS_PASSWORD`,
  `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `HASH_ID_SALT`, Stripe keys,
  `RESEND_API_KEY`, and AWS/Sentry/Google/TURN secrets when configured.
- Staging has its own deploy SSH key; its public key is the second key in
  `/home/deploy/.ssh/authorized_keys` (`github-actions-staging@germany-assist`).
- Staging `SEND_EMAILS=false` so it never emails customers. It has its own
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

IAM access is currently one `germany-assist` user with full S3 permissions;
this key was shared in chat and is stored in both GitHub environments and on
the server for backups. Replace it with separate least-privilege IAM users
(prod app, staging app, backup uploader) and rotate the shared key soon.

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
  long proxy timeouts and HSTS.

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

## Test data and accounts

- Staging was initialized with `migrateAndSeed.js` and
  `runTestDataSeed.js`; dev accounts live in
  `server/src/database/seeds/devAccounts.seed.js`.
- Never run `migrateAndSeed.js` against production: it force-syncs and reseeds.
- Production legacy demo/test accounts were locked on 2026-12-16 (311 accounts,
  random passwords + inactive roles) and old JWT secrets rotated. A single
  active super-admin account was created: `admin@germany-assist.com`; its
  temporary password is in root-only
  `/root/germany-assist-admin-credentials.txt`. Change it after first login.

## Known remaining external setup

- Stripe is still in test mode on production (`STRIPE_MODE=test`, `sk_test_`);
  switch to live keys/webhook when ready for real payments.
- The shared IAM user `germany-assist` has full S3 access and its key was
  shared in chat; replace with least-privilege prod/staging/backup users and
  rotate the key.
- Monitoring (`SENTRY_DSN`), TURN, and the Google OAuth staging redirect URI
  are configured via the GitHub environment when their accounts are available.
