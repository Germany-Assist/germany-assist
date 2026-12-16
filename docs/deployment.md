# Germany Assist deployment runbook

## Environments

| | Production | Staging |
|---|---|---|
| URL | https://germany-assist.com | https://staging.germany-assist.com |
| Directory | `/var/www/germany-assist` | `/var/www/germany-assist-staging` |
| Compose | `docker-compose.prod.yml` | `docker-compose.staging.yml` |
| Project | `germany-assist-production` | `germany-assist-staging` |
| Port | `127.0.0.1:3002` | `127.0.0.1:3003` |
| Database | `germany_assist_prod` | `germany_assist_staging` |
| S3 bucket (target) | `germany-assist-prod-media` | `germany-assist-staging-media` |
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

### Temporary LocalStack bridge (`S3_MODE=localstack`)

Used until AWS credentials are provisioned. The deploy includes
`docker-compose.localstack.yml`:

- Production mounts the existing `germany-assist_staging_localstack_data`
  volume and keeps bucket `germany-assist-staging`.
- Staging mounts its own `ga_staging_localstack_data` volume and bucket
  `germany-assist-staging-media`.

### Switching to real S3

1. Create the two buckets and IAM users (least-privilege policy above).
2. Copy existing production media out of LocalStack into
   `s3://germany-assist-prod-media`; copy staging media into
   `s3://germany-assist-staging-media` if staging data should move too.
3. Normalize any stored full LocalStack URLs in the database to bare object
   keys (check `assets.url`, event image fields etc.). The app also accepts
   legacy prefixes via `S3_LEGACY_BUCKET_NAMES` during transition.
4. Update each GitHub environment: `S3_MODE=s3`, `S3_BUCKET_NAME`,
   `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`; redeploy.
5. Verify image upload/load, verification document download, recording
   playback and deletion for both environments before removing the LocalStack
   volumes.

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
- Remove legacy demo/test accounts from the production database via a reviewed
  cleanup script and create real admin accounts.
- Configure Sentry DSNs, uptime alerting and off-site backup upload to a
  separate S3 bucket.
- Add a TURN server for reliable production WebRTC calls and add the staging
  Google OAuth redirect URI (`https://staging.germany-assist.com/auth/callback`).
