# Germany Assist deployment runbook

> **Decision record:** see
> [`docs/adr/0001-staging-production-separation.md`](adr/0001-staging-production-separation.md)
> for the target architecture, invariants and the agent-executable task plan.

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

Pushing `main` runs `.github/workflows/deploy.yml`: `verify` → `deploy-staging`
→ `deploy-production`. The script `scripts/ops/deploy-stack.sh` writes the
server `.env` from GitHub environment values, pins the commit, backs up the
production DB before rebuilding, and checks `/ready` locally. The workflow then
checks `/ready` and `/health` over HTTPS.

## Runtime endpoints

- `GET /health` — liveness JSON with environment, commit and build time.
- `GET /ready` — 200 only when startup finished and database + Redis are
  reachable; 503 otherwise. Used by the Docker healthcheck and deploy smoke
  tests.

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

### Rotating S3 credentials (recommended)

The current IAM user `germany-assist` has full S3 access and its key was shared
in chat. Create separate least-privilege users for production, staging and
backups using the policies above, update the GitHub environment secrets and
`/home/deploy/.aws/credentials`, then delete the old access key.

## Database operations

Back up production manually:

```bash
ssh deploy@167.233.108.26
cd /var/www/germany-assist
docker exec ga-prod-postgres pg_dump -U ga_prod -d germany_assist_prod -Fc -Z 6 \
  > "$HOME/backups/germany-assist-production/manual-$(date -u +%Y%m%dT%H%M%SZ).dump"
```

Staging initial data was created once with (never on production):

```bash
cd /var/www/germany-assist-staging
docker compose -p germany-assist-staging -f docker-compose.staging.yml run --rm --no-deps app \
  node src/database/migrateAndSeed.js
docker compose -p germany-assist-staging -f docker-compose.staging.yml run --rm --no-deps app \
  node src/database/seeds/runTestDataSeed.js
```

## Secrets and validation

Staging and production run with `NODE_ENV=staging` / `production`, which enables
strict env validation (`server/src/configs/envValidation.js`) and rejects
missing or committed placeholder secrets. Cookies use `Secure` in both modes.
DB TLS is controlled explicitly by `DB_SSL` (false for the local compose
Postgres, true for managed Postgres).

## Remaining operational follow-ups

- Rotate production Stripe from test mode to live keys + live webhook endpoint
  when ready; keep staging on test keys with its own test webhook endpoint.
- Replace the shared full-S3-access IAM user with separate least-privilege
  production, staging and backup users, then rotate the current key.
- Change the temporary password for `admin@germany-assist.com` after first
  login (stored root-only in `/root/germany-assist-admin-credentials.txt`).
- Configure Sentry DSNs and uptime alerting.
- Add a TURN server for reliable production WebRTC calls and add the staging
  Google OAuth redirect URI (`https://staging.germany-assist.com/auth/callback`).
