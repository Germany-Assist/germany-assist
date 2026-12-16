# ADR-0001: Separate staging from production and harden the deployment

- **Status:** Accepted — partially implemented
- **Date:** 2026-12-16
- **Decision owners:** Germany Assist engineering
- **Related:** [`docs/deployment.md`](../deployment.md), [`.agents/skills/deployment/SKILL.md`](../../.agents/skills/deployment/SKILL.md)
- **Supersedes:** the single production stack that used `docker-compose.staging.yml` on `germany-assist.com`

## 1. Context

Germany Assist ran production and development/test concerns on one stack:

- `germany-assist.com` and `/var/www/germany-assist` used
  `docker-compose.staging.yml`, `NODE_ENV=staging`, LocalStack S3 and Mailhog.
- There was no deployed `staging.germany-assist.com` environment, no separate
  staging database, no S3 buckets in a real cloud account and no production
  object-storage migration path.
- Known development/demo credentials were present in production, and one
  full-S3-access IAM key was used by staging, production and database backups.
- `/health` was shadowed by the SPA fallback, runtime configuration did not
  fail fast on placeholder secrets, and production database schema changes ran
  through `sequelize.sync({ alter: true })` on every boot.

The owner asked for an isolated staging environment, two databases, real S3
for both environments and a production-readiness pass. This ADR records the
target state, what is already implemented, and an executable task plan that a
swarm of agents can run in parallel without stepping on each other.

## 2. Decision

Maintain **two fully isolated runtime environments** on the same AWS account
and Hetzner host initially, with separate domains, code directories, Docker
Compose projects, networks, ports, Postgres databases, Redis instances,
GitHub environments, deployment keys and private AWS S3 buckets. Production is
served only from `main`; staging is a separate deployed environment with test
data and no real email or live payment keys.

Move to a separate Hetzner host for staging once the remaining credentials and
tasks below are completed. Do **not** share secrets, buckets, databases or
swap files between staging and production. All future schema changes must use
reviewed migrations rather than production boot-time `alter`.

## 3. Target topology and invariants

| Concern | Production | Staging |
|---|---|---|
| URL | `https://germany-assist.com` | `https://staging.germany-assist.com` |
| Server directory | `/var/www/germany-assist` | `/var/www/germany-assist-staging` |
| Compose file | `docker-compose.prod.yml` | `docker-compose.staging.yml` |
| Compose project | `germany-assist-prod` | `germany-assist-staging` |
| App container / port | `ga-prod-app` → `127.0.0.1:3002` | `ga-staging-app` → `127.0.0.1:3003` |
| `NODE_ENV` | `production` | `staging` |
| Postgres container / DB | `ga-prod-postgres` / `germany_assist_prod` | `ga-staging-postgres` / `germany_assist_staging` |
| Redis container | `ga-prod-redis` | `ga-staging-redis` |
| S3 bucket | `germany-assist-prod-media` | `germany-assist-staging-media` |
| Backup bucket | `germany-assist-backups` (`prod/db/`) | none |
| GitHub environment | `production` | `staging` |
| Email | Resend enabled | `SEND_EMAILS=false` |
| Stripe | test mode today; live keys when ready | test mode only |

### Non-negotiable invariants for every agent

1. **No credential values in the repository, logs, PR descriptions, commit
   messages, chat output or test fixtures.** Never `cat` or echo `.env`,
   credential files or AWS secret values.
2. **Never run destructive database commands on production** (`dbInit`,
   `migrateAndSeed.js`, `seed.js`). Production backups go to
   `/home/deploy/backups/germany-assist-production/` (and S3
   `s3://germany-assist-backups/prod/db/`) before any data or schema change.
3. **Do not modify staging and production simultaneously without serialising
   through the integration agent.** Any SSH change to nginx, server files,
   Docker containers or GitHub environments is an "ops lock" operation.
4. **All code work happens in its own git worktree/branch.** Never push
   directly to `main`. One integration agent merges tasks, runs the required
   verification from `AGENTS.md`, updates the changelog and pushes `main`.
5. **Every push to `main` must update
   `server/src/modules/changelog/changelog.json`** and pass
   `npm run eval:changelog`. The integration agent must follow the two-push
   pattern: feature/docs push first, then a post-deploy commit linking the
   deployed SHA in the newest entry.
6. **Production environment changes require human gates** where marked
   `HUMAN`. Never rotate/delete live credentials, purge production rows, or
   enable live payments without the owner's explicit confirmation.
7. **File ownership:** agents in different lanes must not edit the same files
   concurrently. Use the file locks in the task cards; the integration agent
   resolves overlap and owns `server/src/modules/changelog/changelog.json`,
   `.github/workflows/deploy.yml` unless delegated.

## 4. What is already implemented (baseline)

Completed on 2026-12-16:

- `staging.germany-assist.com` DNS record, TLS certificate via certbot webroot,
  renewal dry-run verified, and nginx vhosts for ports 3003 / 3002 with HTTPS,
  HSTS, 250 MB upload body limit, timeouts and websocket headers.
- Separate production and staging app directories, Compose projects, networks,
  volumes, ports and GitHub environments; staging has its own deploy SSH key.
- Separate Postgres databases and Redis containers:
  - Production restored from the cutover dump into `germany_assist_prod`
    (`318` users including the new admin, `214` orders at cutover).
  - Staging seeded separately with `migrateAndSeed.js` and
    `runTestDataSeed.js`.
- Docker Compose production file `docker-compose.prod.yml`, rewritten
  `docker-compose.staging.yml`, CI-only LocalStack override
  `docker-compose.ci.yml`, and `scripts/ops/deploy-stack.sh` that writes `.env`,
  pins commits, backs up production before deploy and checks `/ready`.
- `.github/workflows/deploy.yml`: `verify` → `deploy-staging` →
  `deploy-production`; environments restricted to deployment from `main` only.
- Real AWS S3 in `eu-central-1`:
  - `germany-assist-prod-media` (43 objects migrated from LocalStack,
    `2,015,523` bytes), `germany-assist-staging-media`, and
    `germany-assist-backups`.
  - All buckets private (Block Public Access, BucketOwnerEnforced), versioned,
    SSE-S3 AES256, TLS-only bucket policy and lifecycle rules.
  - App supports real S3 with cached `HeadBucket`, key resolution from bare
    keys / `/media/...` URLs / path-style and virtual-hosted URLs, and
    presigned URLs without endpoint rewriting.
  - LocalStack containers removed; old LocalStack volumes retained offline as
    rollback copies.
  - Daily cron `/home/deploy/bin/ga-backup-db.sh` uploads production dumps to
    `s3://germany-assist-backups/prod/db/`; first upload verified.
- `/health` JSON liveness and `/ready` readiness checking startup completion,
  Postgres and Redis; Docker healthcheck uses `/ready`.
- Strict runtime env validation (`server/src/configs/envValidation.js`),
  `DB_SSL` env control, secure cookies in staging/production, Sentry
  environment/release metadata, fail-fast placeholder rejection.
- Production legacy demo/test accounts locked (`311` accounts) and one active
  super-admin created (`admin@germany-assist.com`); temporary password in
  root-only `/root/germany-assist-admin-credentials.txt`.
- SSH hardened: `PasswordAuthentication no`,
  `PermitRootLogin prohibit-password`, key-only access verified for root and
  deploy users. Server credential/backup directories are `700`, files `600`.
- `docs/deployment.md` and `.agents/skills/deployment/SKILL.md` updated.

## 4.1 Task execution status (2026-12-16)

| Task | Status | Evidence / remaining gate |
|---|---|---|
| T1 | **Closed — owner accepted risk** | Owner decided on 2026-12-16 not to rotate the shared S3 key. Credentials remain confined to GitHub environment secrets and chmod-600 server files; repo/server/Docker/journal/CI logs audited clean. |
| T2 | **Blocked — `HUMAN-DATA`** | Read-only inventory captured (`scripts/ops/inventory-production-data.sql`); owner must choose cleanup scope and real admin identity. |
| T3 | **Blocked — `HUMAN-STRIPE`** | Owner Stripe dashboard/live activation required for separate test/live keys and webhooks. |
| T4 | **Done** | Versioned migration runner `0001`–`0009`, one-shot Compose `migrate` service after pre-deploy backup, boot-time `alter` removed, fresh-DB/idempotency tests pass, production-dump dry run applied 9 migrations with unchanged row counts, restore drill 13 s. |
| T5 | **Partial** | Staging `X-Robots-Tag: noindex, nofollow, noarchive`, disallow-all `robots.txt`, nginx `/api/auth/` `limit_req` and cert renewal dry-run verified. Basic Auth/IP allowlist pending `HUMAN-STAGING-ACCESS`. |
| T6 | **Blocked — `HUMAN-HOST`** | Owner must provision a dedicated staging host or approve same-host resource limits. |
| T7 | **Partial** | `fail2ban` sshd jail active, UFW 22/80/443 verified, backup success/failure markers and 15-min Resend health alerts (disk/memory/containers/restarts/backup/TLS) active. Sentry, external uptime monitor, email DNS, Google OAuth redirect and TURN pending human gates. |
| T8 | **Done** | Redis-backed auth/upload rate limits with tests, CSP without `unsafe-eval` + production/staging `upgrade-insecure-requests`, upload limits/error mapping, admin/super_admin TOTP 2FA API + Profile card + admin guide + E2E, production active-admin audit (1 active super_admin). Residual 200 MB recording memory-buffer follow-up documented. |
| T9 | **Blocked — `HUMAN-CLEANUP`** | Depends on T2/T4/T6 and soak period (T1 closed by owner risk acceptance); owner approval required before deleting legacy buckets/volumes. |

## 5. Open security issue and other blockers

1. **Shared full-S3 key — owner accepted risk (2026-12-16):** the
   `germany-assist` IAM user has full S3 permissions and one access key is
   stored in both GitHub environment secret sets, each server `.env` (`chmod
   600`) and `/home/deploy/.aws/credentials` (`chmod 600`). The owner declined
   rotation and a least-privilege split. This remains an accepted residual
   risk. Credential values are not present in repository history, server/Docker/
   nginx/compressed logs, the system journal or recent GitHub Actions logs
   (audited 2026-12-16). Never print, echo, commit or log the values.
2. **Production still contains seeded test content** beyond the locked
   accounts (test services, orders, reviews, etc.). Product owner must decide
   whether to purge before public launch.
3. **Stripe production is still in test mode.** Staging also uses the same
   Stripe test account keys; production needs live keys and its own live
   webhook endpoint, staging needs separate test keys/webhook.
4. **Database migration discipline:** production startup still calls
   `sequelize.sync({ alter: true })`. Replace with versioned migrations and a
   tested restore procedure before relying on production data.
5. **Same physical host** for staging and production until a second Hetzner
   instance is provisioned.
6. **Missing observability/external config:** Sentry DSNs, uptime alerting,
   Google OAuth staging redirect, TURN server, fail2ban.

## 6. Swarm execution protocol

### Roles

- **Coordinator / Integrator (one agent):** owns task graph, file/filepath
  locks, merge order, changelog, GitHub environments, production deploys and
  final verification. Coordinates all SSH/ops actions unless delegated.
- **Lane agents:** one agent per task card below, working in its own worktree.
  A lane may read production/staging state but must not write to the server or
  push `main`.
- **Human gates (`HUMAN-*`):** owner provides AWS Console operations, Stripe
  dashboard changes, DNS changes, external account credentials or product
  decisions. Agents must stop at the gate and wait for confirmation.

### Parallel batches

| Batch | Tasks that can run concurrently | Notes |
|---|---|---|
| 0 | T4, T5, T8 | Safe code/docs/ops prep; T5 touches only staging nginx |
| 1 | T1, T2, T3 | Each starts with a human gate; wait for owner inputs |
| 2 | T6, T7 | After T1/T2 decisions; T6 needs new host decision |
| 3 | T9 | After 30-day soak or after T1/T2/T3 verified |

Do not let two lanes modify the same file at once:

| Path | Exclusive owner |
|---|---|
| `server/src/bootstrap/startup.js`, `server/src/database/migrations/**`, `server/tests/**` migration tests | T4 |
| `docker-compose.staging.yml`, `docker-compose.prod.yml`, port/host/resource changes | T6 (coordinate with Coordinator) |
| nginx configs on server | T5 then Coordinator ops lock |
| `server/src/app.js`, auth middleware, `server/src/configs/serverConfig.js` | T8 after T4 (or coordinate) |
| `.github/workflows/deploy.yml`, `scripts/ops/deploy-stack.sh` | Coordinator |
| `server/src/modules/changelog/changelog.json` | Coordinator only |

Every task finishes with an **Acceptance report** (commands run, outputs
summarized without secrets, files changed, blockers).

---

## 7. Task cards

### T1 — Rotate S3 credentials and remove the shared full-access key

- **Priority:** P0
- **Status:** Closed — owner accepted risk on 2026-12-16 and declined credential rotation. The existing `germany-assist` key remains in use; the steps below are kept only as a future reference if that decision is reversed.
- **Owner decision:** Keep the current S3 key; do not create/switch IAM users or delete the old key. Credential values must stay out of repository history, docs, logs and chat output.
- **Lane:** Secrets / IAM
- **Human gate:** `HUMAN-IAM` (owner has AWS root/console or IAM admin)
- **Depends on:** none; must finish before staging is considered isolated
- **Parallel with:** T2, T3, T4, T5, T7, T8
- **Files it may edit:** `scripts/ops/deploy-stack.sh`,
  `.github/workflows/deploy.yml`, `docs/deployment.md` (Coordinator owned;
  commit after T1 verification), `/home/deploy/.aws/credentials` (server, ops
  lock)

#### Steps

1. In AWS IAM Console create three programmatic users (no console access):
   - `germany-assist-prod-app` — policy below scoped to
     `germany-assist-prod-media`.
   - `germany-assist-staging-app` — same policy with
     `germany-assist-staging-media`.
   - `germany-assist-backups` — `s3:PutObject` only on
     `arn:aws:s3:::germany-assist-backups/prod/db/*`.

   App policy JSON:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["s3:ListBucket", "s3:GetBucketLocation"],
         "Resource": "arn:aws:s3:::germany-assist-prod-media"
       },
       {
         "Effect": "Allow",
         "Action": [
           "s3:GetObject",
           "s3:PutObject",
           "s3:DeleteObject",
           "s3:AbortMultipartUpload",
           "s3:ListMultipartUploadParts"
         ],
         "Resource": "arn:aws:s3:::germany-assist-prod-media/*"
       }
     ]
   }
   ```

   Backup policy JSON:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["s3:PutObject"],
         "Resource": "arn:aws:s3:::germany-assist-backups/prod/db/*"
       }
     ]
   }
   ```

2. Create one access key per user. Store the secret in the owner's password
   manager immediately; it is shown once. Do not paste keys into chat or
   commit them.
3. Set the application keys in GitHub environment secrets **without echoing
   them**:

   ```bash
   gh secret set AWS_ACCESS_KEY_ID     --env production
   gh secret set AWS_SECRET_ACCESS_KEY --env production

   gh secret set AWS_ACCESS_KEY_ID     --env staging
   gh secret set AWS_SECRET_ACCESS_KEY --env staging
   ```

4. Preferred backup credential wiring: add production environment secrets
   `BACKUP_AWS_ACCESS_KEY_ID` and `BACKUP_AWS_SECRET_ACCESS_KEY`, then update
   the workflow/deploy script to write `/home/deploy/.aws/credentials`
   (`chmod 600`, owned by `deploy`) on production deploys. If wiring is not
   automated, replace `/home/deploy/.aws/credentials` manually via a secure
   interactive terminal over SSH.
5. Run `gh workflow run deploy.yml --ref main`; wait for `verify`,
   `deploy-staging` and `deploy-production` to pass.
6. Verify using each environment's credentials (never print keys):
   - Upload/list/delete a test object from both app containers with
     `s3Utils`.
   - Confirm production app key gets `AccessDenied` on
     `germany-assist-staging-media` and `germany-assist-backups`; staging key
     gets `AccessDenied` on `germany-assist-prod-media` and
     `germany-assist-backups`; backup key cannot list/read media buckets.
   - Test `/ready` and public media proxy; directly fetch an object URL and
     confirm HTTP 403.
   - Run `/home/deploy/bin/ga-backup-db.sh` and confirm a new dump appears in
     `s3://germany-assist-backups/prod/db/`.
7. With owner confirmation (`HUMAN-IAM`), delete the old `germany-assist`
   access key in IAM. If the old user has no other keys and no policies needed,
   delete the user. Confirm old key returns auth failure.
8. Record in final report: IAM users, policy ARNs, verification results; do
   **not** record key material.

- **Acceptance:** above verification passes; no production/staging/backup
  bucket cross-access; old key deleted only after new keys verified.
- **Rollback:** do not delete old key until all new paths pass; if a new key
  fails, point the affected environment back at the previous still-valid key
  before deletion.
- **Note:** any other externally supplied API key was not used for S3; it is
  out of scope and managed by the owner if active.

### T2 — Clean production seeded/demo data and hand over the real admin

- **Priority:** P0
- **Status:** Blocked — `HUMAN-DATA` decision pending. Read-only inventory captured 2026-12-16: 318 users (298 `test.com`, 11 `germanyassist.dev`, 1 `germany-assist.com` admin), only 1 active admin role (`admin@germany-assist.com` super_admin), 486 services, 147 providers, 214 orders, 345 reviews, 484 timelines, 471 notifications, 838 assets. Reusable SQL: `scripts/ops/inventory-production-data.sql`.
- **Lane:** Data
- **Human gate:** `HUMAN-DATA` (owner decides whether to purge demo content
  and provides the real admin email/password policy)
- **Depends on:** T1 optional; coordinate with Coordinator
- **Parallel with:** T1, T3, T4 (if migration files not touched)
- **Files it may edit:** new
  `server/src/database/cleanupProductionSeed.js` (suggested), related tests,
  `docs/deployment.md` (handoff section)

#### Inventory and constraints

Current production has `317` legacy test/demo users + `1` new admin
(`admin@germany-assist.com`), and seeded services, providers, orders, reviews,
events, etc. `311` legacy accounts are already locked. At cutover `486`
services and `214` orders were present. Do not delete rows blindly: foreign
keys and storage assets matter.

#### Steps

1. Take a fresh production backup and copy it off-site before any data change:
   ```bash
   ssh deploy@167.233.108.26
   cd /var/www/germany-assist
   docker exec ga-prod-postgres pg_dump -U ga_prod -d germany_assist_prod -Fc -Z 6 \
     > "$HOME/backups/germany-assist-production/pre-cleanup-$(date -u +%Y%m%dT%H%M%SZ).dump"
   ```
2. Produce a dry-run inventory query and send it to the owner:
   user counts by domain (`test.com`, `germanyassist.dev`, `gmail.com`,
   `germany-assist.de`), owned services/providers/orders/events/chats,
   non-seed accounts (`amrdruid@gmail.com`, `amer@germany-assist.de`), active
   admin roles.
3. Owner chooses:
   - **Option A — preserve real accounts and remove seeded records:** write an
     idempotent cleanup script with `--dry-run` default, explicit allow gate
     `ALLOW_PROD_CLEANUP=true`, dry-run on a restored copy first, then run in a
     transaction on production after fresh backup. Preserve any real accounts
     listed by owner.
   - **Option B — clean production database:** create a fresh database schema
     with a non-destructive base seed (`AssetTypes`, `Permission`, `Category`,
     `Subcategory`) and create the real admin; do not use `migrateAndSeed.js`
     on production because it force-syncs and seeds dev accounts. Build a
     `/api/health`/smoke test before switching `ga-prod-postgres`.
4. Create the real owner admin account with a strong password and 2FA; remove
   `admin@germany-assist.com` and `/root/germany-assist-admin-credentials.txt`
   after confirmation. Rotate `ACCESS_TOKEN_SECRET`/`REFRESH_TOKEN_SECRET` if
   sessions need invalidation.
5. Verify:
   - Production `/ready` healthy.
   - Old demo logins (`druid@germanyassist.dev`, `test@example.com`,
     `root@root.com`) return 401.
   - Public service/event listings do not show demo artifacts (per owner's
     decision scope).
   - Staging DB untouched and still has its demo accounts.

- **Acceptance:** owner-approved cleanup completed, backup exists, public site
  and real admin verified, staging untouched.
- **Rollback:** restore fresh dump into temp/prod DB if cleanup causes
  unexpected data loss; do not resume real traffic until verified.

### T3 — Separate Stripe environments and prepare live payments

- **Priority:** P0 for real payments; P1 before public launch if payments not yet enabled
- **Status:** Blocked — `HUMAN-STRIPE` (owner Stripe dashboard/live activation required).
- **Lane:** Payments
- **Human gate:** `HUMAN-STRIPE` (owner has Stripe dashboard access)
- **Depends on:** none; coordinate with Coordinator for env deploy
- **Parallel with:** T1, T2, T4, T5, T7
- **Files it may edit:** none (GitHub env settings, optional docs update)

#### Steps

1. In Stripe, create/use a **staging-only test account or test-mode keys** by
   creating a webhook endpoint at
   `https://staging.germany-assist.com/payments/webhook` with the existing
   event set: `payment_intent.created`, `payment_intent.succeeded`,
   `payment_intent.payment_failed`, `payment_intent.canceled`,
   `charge.refunded`, `refund.updated`, `charge.dispute.created`,
   `charge.dispute.updated`, `charge.dispute.closed`, `transfer.created`,
   `transfer.reversed`, `transfer.canceled`, `payout.paid`,
   `payout.failed`, `account.updated`.
2. Set staging environment:
   - vars `STRIPE_MODE=test`, `STRIPE_PUBLISHABLE_KEY=pk_test_...` (new staging
     account/key), `STRIPE_CONNECT_ENABLED` per product decision.
   - secrets `STRIPE_SK=sk_test_...` (staging-only) and
     `STRIPE_WEBHOOK_SECRET=whsec_...` from staging endpoint.
3. For production live mode (after owner completes Stripe account activation,
   business/tax/bank verification):
   - Create live webhook endpoint
     `https://germany-assist.com/payments/webhook` with the same 15 events.
   - Set production vars `STRIPE_MODE=live`,
     `STRIPE_PUBLISHABLE_KEY=pk_live_...`,
     `STRIPE_CONNECT_ENABLED=<product setting>`.
   - Set production secrets `STRIPE_SK=sk_live_...`,
     `STRIPE_WEBHOOK_SECRET=whsec_...` from the live endpoint.
4. Run deploy workflow; verify:
   - `deploy-stack.sh` rejects mode/key prefix mismatch.
   - Staging payment intent creation and webhook signature succeed in test
     mode; production creates a live payment intent with a real test purchase
     (small amount, refunded if needed) and webhook appears as delivered in
     Stripe dashboard.
   - Refund/cancel/dispute/Connect flows per product scope; no live keys in
     staging or `VITE_*` secrets.
5. Document the endpoints in `docs/deployment.md` (existing deployment doc
   already describes Stripe policy; append status date).

- **Acceptance:** staging test mode with separate keys, production live mode
  with verified webhook and payment/refund test, no shared account key.
- **Rollback:** revert env vars/secrets to previous mode and redeploy; any
  live transactions must be reconciled through Stripe dashboard, not deleted.

### T4 — Replace boot-time schema alteration with versioned migrations and restore drill

- **Priority:** P0 before relying on production data
- **Status:** Done — runner `server/src/database/migrations/migrate.js`, versions `0001`–`0009`, Compose `migrate` service, startup `alter` removed; fresh-DB/idempotency tests pass; restored production dump dry run applied all 9 migrations with unchanged counts (`318/486/214`); restore drill `scripts/ops/restore-drill.sh` restored in 13 s. See `docs/deployment.md`.
- **Lane:** Database
- **Human gate:** none for staging/code; production deploy requires
  Coordinator and backup
- **Depends on:** none; do not overlap with T8 on `server/src/app.js`
  unless coordinated
- **Files owned:** `server/src/bootstrap/startup.js`,
  `server/src/database/migrations/**`, new migration runner/scripts,
  `server/tests/**` (migration tests only), `server/package.json` if needed,
  `docs/deployment.md`

#### Steps

1. Audit current startup order in `server/src/bootstrap/startup.js`
   (`applySpecEnums`, `sequelize.sync({ alter: true })`, ad-hoc migrations,
   badge services). Design a migration runner (`sequelize-cli` is installed
   as devDependency; a production-safe standalone script is preferred) that
   tracks applied migrations in a `schema_migrations` table.
2. Convert the existing ad-hoc migration functions into ordered, idempotent
   migration files; keep fresh-database bootstrap separate from existing DB
   migration. Remove `sync({ alter: true })` from runtime startup in
   production/staging; keep test/dev compatibility behind an explicit
   `DB_SYNC_ALTER=true` opt-in only (default false in staging/prod).
3. Add a `predeploy`/deploy step that runs migrations only after the
   pre-deploy DB backup; do not run migrations inside the app process on every
   boot.
4. Add CI/tests:
   - run migrations on an empty Postgres container;
   - apply migrations twice to assert idempotency;
   - apply to a restored staging snapshot.
5. Restore drill (staging/temp only):
   ```bash
   # on server: restore latest dump into throwaway Postgres container
   docker run --rm --name ga-restore-drill -e POSTGRES_PASSWORD=drill \
     -e POSTGRES_USER=ga_drill -e POSTGRES_DB=ga_restore_drill \
     postgres:18-alpine
   docker exec -i ga-restore-drill pg_restore -U ga_drill -d ga_restore_drill \
     --no-owner < /home/deploy/backups/germany-assist-production/<latest>.dump
   # run a count query and then remove the throwaway container
   ```
   Record RTO (time to restore) and sanity counts; never restore into
   production for a drill.
6. Update `docs/deployment.md` with migration/backup procedure; deploy via
   integration branch and verify `/ready`, health, login and DB row counts.

- **Acceptance:** booting staging/production does not alter schema; migration
  runner reports no pending migrations after deploy; fresh DB migration test
  and restore drill pass.
- **Rollback:** keep pre-deploy dump; if a migration fails, stop deploy,
  restore DB if needed, and roll back the commit with Coordinator.

### T5 — Protect staging from public indexing/abuse

- **Priority:** P1 (high value, low effort)
- **Status:** Partial — noindex header + disallow-all `robots.txt`, nginx `/api/auth/` `limit_req` zone and cert renewal dry-run verified; Basic Auth/IP allowlist pending `HUMAN-STAGING-ACCESS`.
- **Lane:** Staging edge
- **Human gate:** `HUMAN-STAGING-ACCESS` for HTTP Basic Auth/IP allowlist
  decision (noindex can proceed without gate)
- **Depends on:** none
- **Files owned:** server nginx config and optional `htpasswd` file; optional
  repo docs/templates under `scripts/ops/`

#### Steps

1. Back up
   `/etc/nginx/sites-available/staging.germany-assist.com`.
2. Add to the staging HTTPS server block:
   ```nginx
   add_header X-Robots-Tag "noindex, nofollow, noarchive" always;
   location = /robots.txt {
       default_type text/plain;
       return 200 "User-agent: *\nDisallow: /\n";
   }
   ```
3. Ask owner which access mode to use:
   - public-but-noindex (simplest; demo accounts remain known);
   - HTTP Basic Auth for all staging routes except maybe `/health` and
     `/ready` (for monitors), credentials stored root-only in
     `/etc/nginx/.htpasswd-staging` (`chmod 640 root:www-data`);
   - IP allowlist/VPN.
   If Basic Auth is chosen, add `auth_basic` + `auth_basic_user_file` to the
   staging HTTPS block; create htpasswd with `openssl passwd`/`htpasswd`;
   decide whether `/health`/`/ready` remain open.
4. Apply, test, reload safely:
   ```bash
   nginx -t && systemctl reload nginx
   ```
5. Verify:
   - `curl -sSI https://staging.germany-assist.com/` shows
     `X-Robots-Tag: noindex, nofollow, noarchive`.
   - `curl -fsS https://staging.germany-assist.com/robots.txt` disallows all.
   - If Basic Auth enabled: unauthenticated `/` returns 401; authenticated
     request returns 200; deploy workflow's HTTPS health check still passes
     (open health path as configured).
   - Production vhost headers and health unchanged.
   - `certbot renew --dry-run --cert-name staging.germany-assist.com` still
     succeeds (port-80 webroot path retained).
6. Document chosen access mode in `docs/deployment.md`.

- **Acceptance:** noindex + robots active; chosen auth mode verified; TLS
  renewal and staging deploy smoke tests still pass.
- **Rollback:** restore nginx backup, `nginx -t && systemctl reload nginx`.

### T6 — Move staging to its own host (preferred) or enforce resource limits

- **Priority:** P1; required for true host-level separation
- **Status:** Blocked — `HUMAN-HOST` (owner must provision a second host or approve same-host resource limits).
- **Lane:** Infrastructure
- **Human gate:** `HUMAN-HOST` (owner provisions/pays for second Hetzner host
  or approves same-host resource limits)
- **Depends on:** T5 (carry nginx config over; T1 is closed by owner risk
  acceptance)
- **Files owned:** `docker-compose.staging.yml`, `docker-compose.prod.yml`,
  `docs/deployment.md`, `.agents/skills/deployment/SKILL.md`

#### Steps

1. Owner decides Option A (preferred): new Ubuntu 24.04 Hetzner host for
   staging, or Option B: stay on current host with explicit resource limits.
2. **Option A — dedicated staging host:**
   - Provision host, create `deploy` user with a new staging SSH key, install
     Docker + Compose, firewall allow 22/80/443 only, unattended-upgrades,
     fail2ban, key-only SSH.
   - Clone repo to `/var/www/germany-assist-staging`; copy staging `.env`
     from GitHub environment via deploy script; copy nginx staging config (with
     noindex/basic auth from T5) and certbot cert or issue a fresh cert after
     updating `staging.germany-assist.com` DNS A record to new IP.
   - Update GitHub `staging` environment `SERVER_DOMAIN` to new host IP;
     rotate staging `DEPLOY_KEY` if reusing key (prefer new key).
   - Run `gh workflow run deploy.yml --ref main`, verify staging URLs; then
     stop/remove old staging containers on production host after soak.
   - Update docs table and DNS notes; verify production untouched.
3. **Option B — same-host containment:**
   - Add `mem_limit`, `cpus`, `pids_limit` and log rotation to staging
     compose services (and reasonable limits to production), ensure Postgres
     and Redis use explicit memory caps; deploy staging and verify no
     production impact via `docker stats`.
   - Add disk usage alert threshold and document that this does not isolate
     kernel/daemon failures.
4. Also fix `ga_prod_redis_data` volume warning (currently created under old
   project `germany-assist-production`; stop `ga-prod-redis`, remove empty
   mislabeled volume only after verifying queue state, recompose) as part of a
   maintenance window with Coordinator.

- **Acceptance:** Option A live staging on separate host with DNS/TLS/deploy
  checks green, or Option B limits active and validated; production `/ready`
  unaffected; docs updated.
- **Rollback:** Option A restore staging DNS A record to old IP and redeploy
  old staging stack; keep old data until new host verified.

### T7 — Observability and external integrations

- **Priority:** P1
- **Status:** Partial — `fail2ban` sshd jail active, UFW 22/80/443 verified, backup `.last-success`/`.last-failure` markers and 15-minute Resend health alerts for disk/memory/containers/restarts/backup/TLS active (`scripts/ops/server-health-alerts.py`). Sentry projects/DSNs, external uptime monitor, email DNS, Google OAuth staging redirect and TURN remain pending `HUMAN-*` gates.
- **Lane:** Operations
- **Human gates:** `HUMAN-SENTRY`, `HUMAN-EMAIL-DNS`,
  `HUMAN-GOOGLE-OAUTH`, `HUMAN-TURN`
- **Depends on:** T1 for clean env keys
- **Files it may edit:** GitHub env secrets/variables, docs only; server cron
  only if adding monitoring; no app code needed except maybe Sentry config
  already present

#### Steps

1. **Sentry:** create separate staging and production projects; set
   `SENTRY_DSN` secret in each GitHub environment; deploy; trigger/verify one
   test exception or check release/environment tags (`SENTRY_DSN` empty
   disables Sentry cleanly).
2. **Uptime + alerts:** configure external monitors for
   `https://germany-assist.com/ready`,
   `https://staging.germany-assist.com/ready` (or authenticated health path if
   T5 protects staging) and alert channel/email; add alerts for high disk
   (`/` currently ~54% used), memory/CPU, container restarts, backup script
   failures and cert expiry (<21 days). Install `fail2ban` and enable a
   default SSH jail (`sshd`); keep UFW rules 22/80/443 only.
3. **Email deliverability:** verify Resend domain `germany-assist.com` DNS:
   SPF/DKIM/DMARC records in Namecheap; test production password reset /
   verification email to a controlled inbox; confirm staging `SEND_EMAILS=false`
   and no staging emails sent. Do not change `EMAIL_FROM` to an unverified
   domain.
4. **Google OAuth:** create a staging OAuth client (or add redirect URI
   `https://staging.germany-assist.com/auth/callback`) and set
   `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` in both GitHub environments
   (variables/secrets). Deploy and test Google sign-in on staging; remove
   obsolete `VITE_*` duplicate variables only after confirming workflow uses
   `GOOGLE_CLIENT_ID` build arg.
5. **TURN (if production voice calls are required):** provision coturn or
   managed TURN with TLS; set `CALL_TURN_URLS`, `CALL_TURN_USERNAME`,
   `CALL_TURN_CREDENTIAL` in production (and staging test config separately);
   verify a call across a restrictive NAT.

- **Acceptance:** each integration has a documented owner/monitor and verified
  test; no secrets committed; staging email remains disabled.
- **Rollback:** remove/replace env values and redeploy; monitor configs can be
  paused independently.

### T8 — Application security hardening

- **Priority:** P1
- **Status:** Done — Redis-backed auth/upload rate limits with 429 tests, CSP without `unsafe-eval` + production/staging `upgrade-insecure-requests`, Multer limit error mapping, admin/super_admin TOTP 2FA API + Profile UI + inline admin guide + E2E, production active-admin audit (1 active super_admin; all legacy roles inactive). Residual 200 MB recording memory-buffer follow-up documented in `server/src/configs/multer.config.js`.
- **Lane:** App security
- **Human gate:** none for code staging; production deploy via Coordinator
- **Depends on:** coordinate with T4 on shared server files; ideally T4 first
  or rebase after T4
- **Files owned:** `server/src/app.js` (rate-limit middleware mount),
  new/edited middleware/routes/tests, `server/package.json` if adding a limiter
  library (prefer existing/Redis-backed), nginx rate-limit config file if
  using interim nginx limit_req, `client` CSP config only if CSP changes.

#### Steps

1. Add rate limiting to authentication-sensitive endpoints
   (`/api/auth/login`, signup, forgot/reset password, 2FA, refresh) with
   per-IP + per-account limits; use Redis-backed counters so staging/prod
   restarts/scale don't reset them. Add tests for 429 response and normal
   login unaffected. As an immediate edge layer, add nginx `limit_req_zone`/
   `limit_req` for `/api/auth/`.
2. Review `server/src/app.js` Helmet CSP:
   `'unsafe-eval'` is currently allowed alongside Stripe/Google; determine
   whether it is required by current build/Stripe; remove if safe and verify
   checkout, Google OAuth, analytics, maps and dashboards still work. Keep
   `upgrade-insecure-requests`/HSTS consistent with nginx.
3. Review large upload path (`multer` memory storage, 200 MB recording limit,
   nginx `client_max_body_size 250m`): reduce risk of memory spikes via
   streaming or presigned multipart S3 upload design ADR/issue; at minimum add
   memory/rate limits and document behavior.
4. Ensure admin 2FA enforcement settings are active for active admin roles;
   audit admin/super_admin accounts and permissions; add tests if absent.
5. Run `node --check` on changed server files, server tests, client lint/build
   and Playwright tests per AGENTS; deploy staging and run smoke test of auth,
   rate limit, CSP, checkout/Google login. Only then production.

- **Acceptance:** rate limiting tested; CSP works across critical flows;
  uploads safe; no regression in tests/Playwright; staging verified.
- **Rollback:** revert commit; rate limiter flags can be tuned via env without
  schema changes.

### T9 — Cleanup, retention and delivery guardrails

- **Priority:** P2 after soak (30 days recommended)
- **Status:** Blocked — `HUMAN-CLEANUP` plus dependencies T2/T4/T6 and soak period (T1 closed by owner risk acceptance).
- **Lane:** Cleanup / delivery
- **Human gate:** `HUMAN-CLEANUP` for deleting legacy AWS buckets or old DB
  volumes
- **Depends on:** T1, T2, T4, T6
- **Files owned:** `docs/deployment.md`, `.agents/skills/deployment/SKILL.md`,
  GitHub settings; optional compose cleanup

#### Steps

1. Inspect legacy AWS buckets `germany-assist-production` and
   `germany-assist-staging` (which are separate from the active
   `*-prod-media`/`*-staging-media` buckets): list object counts, sizes,
   dates; ask owner whether to archive/export then delete. Do not delete
   without confirmation.
2. After rollback window, remove old LocalStack volumes
   (`germany-assist_staging_localstack_data`, `ga_staging_localstack_data`) and
   old pre-cutover DB volumes (`germany-assist_staging_pgdata`,
   `germany-assist_staging_redis_data`) only after confirming latest backups
   restore successfully; retain at least one off-site full dump.
3. Clean obsolete duplicate GitHub variables (`VITE_NODE_ENV`,
   `VITE_SOCKET_ORIGIN`, `VITE_GOOGLE_CLIENT_ID` etc.) after confirming no
   workflow references them; keep required vars documented in deployment runbook.
4. Configure production environment required reviewers (deployment protection)
   if owner wants manual promotion; keep `main` branch protection and secret
   scanning/push protection enabled; add Dependabot/security updates decision;
   fix Node 20 action deprecation warnings in workflow if needed.
5. Add automated staging smoke test beyond `/ready` (health, login with a
   dedicated staging test account, media upload/download) with no production
   credentials; add backup failure alert.
6. Remove `/root/germany-assist-admin-credentials.txt` after T2 admin password
   handover; rotate old staging demo account passwords if staging moves public.

- **Acceptance:** cleanup done with owner approval, backups retained/verified,
  docs current, no stale credentials/secrets.
- **Rollback:** keep archived copies/versions before deletion; cleanup is
  reversible only from backups/S3 versioning.

---

## 8. Execution order and stop points

1. **Completed without external inputs:** T4 migrations/restore drill, T5
   noindex/edge limit, T7 local fail2ban/alerts and T8 security hardening.
2. **T1 closed:** owner declined S3 credential rotation on 2026-12-16 and
   accepted the existing shared-key risk; no IAM changes required.
3. **After T2 owner decision:** data cleanup and admin handover; rotate admin
   credentials; verify production data and backup restore (with T4).
4. **After T3 keys ready:** switch Stripe live/test separation; verify payments.
5. **After T5/T7:** enable staging protection, Sentry, alerts, OAuth/email/TURN
   verification.
6. **After T6 decision:** migrate staging host or enforce limits.
7. **After 30-day soak:** T9 cleanup and protection-rule finalization.

Stop and report to the owner if any of these occur:

- AWS returns `AccessDenied` for a required IAM operation (T1 rotation is
  closed by owner risk acceptance; no IAM operation is currently required).
- Production backup fails or `/ready` returns 503.
- A migration would change schema without a fresh backup.
- Payment live keys or real customer data would be modified.
- Any credential value would be printed or committed.

## 9. Definition of done

- [x] S3 credential decision recorded (2026-12-16): owner declined rotation
      and accepted the shared-key risk. Credential files remain `chmod 600`;
      repository history, server/Docker/nginx/journal and recent CI logs were
      audited for credential values and are clean.
- [ ] Production seeded/demo content handled per owner decision; real admin
      with 2FA verified; temporary admin credential file removed.
- [ ] Production Stripe live keys/webhook verified; staging separate test
      keys/webhook; no shared or test keys in production.
- [x] Versioned migrations in use; no production boot-time `alter:`; restore
      drill recorded (13 s, counts verified).
- [x] Staging noindex + disallow-all `robots.txt` active; TLS renewal dry-run
      verified; nginx auth rate-limit edge active.
- [ ] Chosen staging access restriction (public-noindex vs Basic Auth/IP
      allowlist) decided and applied (`HUMAN-STAGING-ACCESS`).
- [ ] Staging on separate host (preferred) or resource limits active.
- [x] Disk/backup/certificate/container health alerts with Resend, backup
      success/failure markers and `fail2ban` sshd jail active.
- [ ] Sentry, external uptime monitor, SPF/DKIM/DMARC, OAuth redirect and TURN
      decision completed (`HUMAN-SENTRY`, `HUMAN-EMAIL-DNS`,
      `HUMAN-GOOGLE-OAUTH`, `HUMAN-TURN`).
- [x] Rate limiting, CSP/upload hardening and admin 2FA verified (API tests,
      Profile UI E2E, production active-admin audit).
- [ ] Old buckets/volumes cleaned after approval; docs/changelog current.
- [x] Latest `main` deploy workflow green for staging and production
      (`b3d2188`, verified 2026-12-16: `/health` + `/ready` green, 10 migrations
      applied in both environments, production row counts unchanged).
