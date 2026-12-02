---
name: deployment
description: Deploy, operate, seed, or troubleshoot the Germany Assist staging server. Use for anything involving the Hetzner box, the Docker Compose stack, GitHub Actions, nginx routing, the staging database, or the test accounts.
---

# Staging deployment and operations

## Branch policy

- `main` is the deploy branch. It intentionally contains **`f650557` application
  logic plus two runtime guards**:
  - no `testdouble` import in `server/src/sockets/services/notificationService.js`
    (dev-only dependency, absent from the production image);
  - lazy `Resend` initialisation in `server/src/services/email/email.service.js`
    (a missing `RESEND_API_KEY` must not crash the process on import).
- The previous upstream line (new home page, dashboard rewrite, Vitest suite) is
  preserved at `archive/main-27c6fa1`. Do not merge it into `main` unless that is
  an explicit product decision: merging brings that feature logic back.
- Deploy by pushing to `main`. `.github/workflows/deploy.yml` runs:
  1. `staging` — builds the compose stack and curls `/health` (blocking gate);
  2. `deploy-droplet` — SSH to the server, `git reset --hard origin/main`,
     rebuilds and restarts the compose stack.

## Server

- Host: **`167.233.108.26`** (Hetzner). App dir: `/var/www/germany-assist`.
- SSH: user `deploy`, key `~/.ssh/germany-assist-deploy` (this is the key in the
  `DEPLOY_KEY` secret of the `production` environment). Root is only needed for
  nginx and is a local-only key.
- GitHub environment `production` holds:
  - variable `SERVER_DOMAIN=167.233.108.26`
  - secret `DEPLOY_KEY` (the private deploy key above)
  - secret `RESEND_API_KEY` (send-only key)
  - secret `STRIPE_SK` (Stripe **test-mode** secret key)
  - secret `STRIPE_WEBHOOK_SECRET` (signing secret for
    `https://germany-assist.com/payments/webhook`)
  - variable `STRIPE_PUBLISHABLE_KEY` (`pk_test_…`; baked into the client bundle)
  - variable `SEND_EMAILS=true`
  - variable `EMAIL_FROM=Germany Assist <no-reply@germany-assist.com>`
    (`germany-assist.com` is verified in Resend)
- The deploy workflow writes `RESEND_API_KEY`, `SEND_EMAILS`, `EMAIL_FROM`,
  `STRIPE_SK`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PUBLISHABLE_KEY` and
  `STRIPE_MODE` into `/var/www/germany-assist/.env` on every deploy and fails if
  any required Stripe or Resend value is missing. New hosts therefore receive
  the email and Stripe configuration automatically once the GitHub environment
  is set. `STRIPE_PUBLISHABLE_KEY` is also passed to the Docker build as
  `VITE_STRIPE_PUBLISHABLE_KEY`.
- Stripe webhook endpoint: `https://germany-assist.com/payments/webhook`
  (test mode, 15 events including payment intents, refunds, disputes, transfers,
  payouts and Connect account updates). Use the Stripe test dashboard, never
  live keys, and never expose `STRIPE_SK` through a `VITE_*` variable.
- **Domain**: `germany-assist.com` and `www.germany-assist.com` resolve to
  `167.233.108.26` via **Namecheap BasicDNS**
  (`dns1/dns2.registrar-servers.com`). The registrar account username is
  `amrgermanyassist`; the domain was registered 2026-01-15 and must be renewed
  at Namecheap (auto-renew on). The old DigitalOcean zone is orphaned — it still
  answers on DO's nameservers from another account, but it is no longer in the
  resolution path and should be ignored.
- **TLS**: the certbot certificate `germany-assist.com` covers apex + `www`,
  expires 2027-02-28 and renews via the systemd timer (`certbot.timer`, runs
  twice daily at ~02:30/14:30 UTC with a randomised delay; renews at 30 days
  left). Account email `amrdruid@gmail.com`. Vhost:
  `/etc/nginx/sites-available/germany-assist.com` (www → 301 apex; websocket map
  in `/etc/nginx/conf.d/websocket-upgrade.conf`).
  `/etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh` (`nginx -t` +
  `systemctl reload nginx`) reloads nginx after every successful renewal;
  verify with `certbot renew --dry-run --cert-name germany-assist.com`.
- `STAGING_ORIGIN=https://germany-assist.com` is set in the server `.env` and
  feeds `FRONTEND_URL` (CORS + socket.io origin) and `APP_DOMAIN` (email links).
- `SERVER_DOMAIN` may stay `167.233.108.26` (recommended — deploys then don't
  depend on DNS) or be switched to `germany-assist.com` now that it resolves.
  Never use `www`: it 301-redirects to the apex.

## Runtime layout

- Compose file: `docker-compose.staging.yml` (app, postgres, redis, localstack,
  s3-init, mailhog). Containers are named `germany-assist-staging-*`.
- The app publishes **`127.0.0.1:3002`**, not 3000. Port 3000 belongs to the
  unrelated `abcgerman-app` on the same host. Do not stop or rebind it.
- nginx: `/etc/nginx/sites-available/germany-assist-staging` is the port-80
  `default_server` and proxies to `127.0.0.1:3002`; the domain vhost
  `/etc/nginx/sites-available/germany-assist.com` handles
  `germany-assist.com` / `www` (TLS + www redirect); `abcgerman.de` keeps its own
  server block. Backups live at `/root/germany-assist-staging.bak.*`.
- Useful commands (on the server, as `deploy`):

```bash
cd /var/www/germany-assist
docker compose -f docker-compose.staging.yml ps
docker compose -f docker-compose.staging.yml logs -f app
docker compose -f docker-compose.staging.yml up --build -d --wait app
docker compose -f docker-compose.staging.yml exec -T app node src/database/seeds/runTestDataSeed.js
```

- `npm run dbInit` / the compose `db-init` profile is **destructive** (force
  sync + reseed). Never run it on staging unless wiping data is intended.

## Test data

- `server/src/database/seeds/runTestDataSeed.js` seeds realistic data across
  users, providers, employers, services, timelines, variants, orders, reviews,
  favorites, disputes, payouts, verification requests, chats, subscribers,
  notifications, posts, comments, events, coupons, assets, tokens and Stripe
  events.
- It then runs `devAccounts.seed.js`, which creates one verified account per
  role. The credentials live in that file (client, provider root/rep, employer
  root/rep, admin, super_admin) — read them there rather than duplicating them
  here.
- App URL: <https://germany-assist.com/> (also <http://167.233.108.26/>, the
  nginx catch-all → port 3002).
- Login endpoint: `POST /api/auth/login` with `{ "email", "password" }`.
- Email: the app sends through Resend when `SEND_EMAILS=true` and
  `RESEND_API_KEY` is set. `EMAIL_FROM` is
  `Germany Assist <no-reply@germany-assist.com>`; `germany-assist.com` is
  verified in Resend, so all recipients receive mail. `germany-assist.de` is
  **not** verified — do not use it as the from domain.

## Known issues

- The old `f650557` auth bug (`results` vs `result`, login 500) no longer
  reproduces on `main`: `POST /api/auth/login` returns 200 with an access token
  and a `refreshToken` cookie (verified 2026-11-30 over HTTPS).
- `/health` is registered after the SPA catch-all in this snapshot. It returns
  200 but serves `index.html`, not a JSON health payload, so the healthcheck and
  CI gate pass on the SPA fallback.
- The DigitalOcean account still shows a phantom `do:domain:germany-assist.com`
  resource in the "Germany Assist" project, but `/v2/domains` returns 0 zones and
  the zone endpoint is 404. Harmless: DNS is at Namecheap. A DO support ticket
  can clear the orphaned project resource.
- Client and server lockfiles were refreshed for cross-platform optional deps so
  `npm ci` works in the image. Do not regenerate them with an old npm.
