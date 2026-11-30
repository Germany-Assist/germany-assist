# 🇩🇪 Germany Assist

**Germany Assist** is a high-performance platform designed to streamline relocation and service management. This monolithic repository integrates a **React (Vite)** frontend with an **Express (Node.js)** backend, supported by a fully containerized infrastructure.

---

## 🛠 Tech Stack

- **Frontend:** React 19 + Vite + Tailwind
- **Backend:** Node.js + Express
- **Database:** PostgreSQL (Sequelize ORM)
- **Caching:** Redis (BullMQ/Caching)
- **Cloud Simulation:** LocalStack (AWS S3)
- **Orchestration:** Docker Compose

---

## 🧭 Provider Portal (`/updated-dashboard`)

Service providers land in a dedicated portal after sign-in (the role-aware
router sends `service_provider_root` accounts there automatically).

| Page | Route | What it does |
| --- | --- | --- |
| Dashboard | `/updated-dashboard` | Wallet KPIs, orders needing action, listing and event summaries |
| Orders | `/updated-dashboard/orders` | Filter orders, review clients, submit deliveries |
| My Services | `/updated-dashboard/services` | Filter listings, pause/resume, submit drafts for review |
| Events | `/updated-dashboard/events` | Browse free, always-recorded events published by admins |
| Clients | `/updated-dashboard/clients` | Personal signup link, QR code, email invitations and status |
| Finance | `/updated-dashboard/finance` | Wallet summary, transactions, withdrawal requests and history |
| Notifications | `/updated-dashboard/notifications` | Read/unread feed and persisted notification preferences |
| Messages | `/updated-dashboard/messages` | Client conversations with persisted message history |
| Profile | `/updated-dashboard/profile` | Public profile details, completeness checks and services |
| Verification | `/updated-dashboard/verification` | Identity, business and category verification |
| Settings | `/updated-dashboard/settings` | Password, 2FA, notification, payout and region settings |
| Guide | `/updated-dashboard/guide` | Step-by-step provider playbook |

Invitees open `/join/:code` — a public landing page that attributes the signup
to the inviting provider and can accept the invite for signed-in clients.

### Provider API additions

All routes are mounted under `/api` and require a provider bearer token
(`service_provider_root` / `service_provider_rep`) unless marked public.

- `GET/POST/PUT/PATCH /events/admin/*` — admin-only event creation and
  management. Providers have read-only `GET /events/provider/mine`; clients and
  visitors use the public `GET /events` and `GET /events/:id`. The public
  `/events` page is linked from the main navigation, and clients also have
  `/dashboard/events`.
- `POST /events/:id/register` — event registration with optional auth. Signed-in
  users are registered from their account; visitors supply `name`, `profession`
  and `email`. A confirmation email containing the Google Meet link is queued.
  The join link is never returned by the public/provider event APIs, so attendees
  must register to receive it. Email delivery is configured with `SEND_EMAILS=true`,
  `RESEND_API_KEY` and `EMAIL_FROM` (defaults to `Germany Assist
  <onboarding@resend.dev>` until a sending domain is verified). The deploy
  workflow writes these values from GitHub environment secrets/variables into the
  server's `.env` on every deploy, so new hosts are provisioned automatically.
- `GET/POST/DELETE /clients/*` — personal link, invitations, revoke/regenerate;
  `GET /clients/join/:code` and `POST /clients/accept` complete the loop.
- `GET /payouts/provider/summary|transactions|withdrawals`,
  `POST /payouts/provider/withdrawals`, `POST .../:id/cancel` — wallet and
  withdrawals (minimum €50, balance-checked, cancellable while requested).
- `GET/PUT /settings/provider`, `PUT /settings/provider/security` — region,
  notification, payout and 2FA preferences.
- `GET /chat/conversations`, `GET /chat/conversations/:id`,
  `POST /chat/conversations/:id/messages|seen` — persisted chat history.
- `PUT /auth/changePassword` (existing) is wired into the Settings page.

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18.0.0 or higher recommended)
- **Docker & Docker Compose**
- **npm** (v9 or higher)

---

## 🚀 Getting Started

### 1. Installation

From the root directory, install dependencies for both the frontend and backend simultaneously:

```bash
npm run install-all
```

### 2. Infrastructure Setup

Start the required persistent services (PostgreSQL, Redis, and LocalStack) in detached mode:

```bash
docker compose up -d
```

- ### Exposed services
  - PostgreSQL: 5432
  - Redis: 6378 (Auth: redis123)
  - LocalStack (S3): 4566

- ### S3

By default no bucket will be created make sure to create an s3 bucket with the same name as in the env

```bash
aws s3 mb s3://my-bucket --endpoint-url=http://localhost:4566
```

### 3. Environment Configuration

Create a .env file in both the client/ and server/ directories

**please make sure you read the env files examples first**.

### 4. Database setup

inside the server folder run

```bash
npm run dbInit
```

this will create the tables and the required minimum data please note that this is temporary and will be changed.

### 5. Future Steps

- Fully CI/CD deployment for the new repo.
- Enhanced scripts and testing for the new repo.

### 6. Testing

The end-to-end suite exercises the HTTP API against a real PostgreSQL test
database (`server/test.env`). Start PostgreSQL and create the
`germany_assist_testing` database first, then from the repository root run:

```bash
npm test            # API E2E, then browser E2E
npm run test:e2e    # server API suite (Node test + supertest)
npm run test:e2e:ui # builds the client, then runs Playwright (desktop + mobile)
```

The browser suite mocks `/api/**`, so it does not need Redis, S3 or a running
API server. It serves the production build from `server/public` through Vite
preview. Start PostgreSQL for the API suite.

It covers login, admin-created providers, creating/approving/listing services
(one-time and timeline), buying a service (free and Stripe flows), client
services, disputes, admin orders, plus the provider-portal features added from
the handover pack: admin-managed platform events (visible to providers and
clients), client invitations, finance/withdrawals, provider settings and chat
conversations. The older unit/controller suite is
still available with `npm run test:legacy`; parts of it target APIs that no
longer exist in this snapshot.

For a full local app (API + built SPA) you also need Redis on port `6378`
(password `redis123`) and the seeded demo accounts:

```bash
cd server
npm run seed:test   # dev/test data + deterministic accounts
npm start           # serves the API and client/public on :3000
```

Demo accounts (password in the seed output): `provider@germanyassist.dev`,
`client@germanyassist.dev`, `admin@germanyassist.dev`.

### 7. Provider dashboard smoke check

After building (`npm run build`), sign in as the provider demo account and walk
`/updated-dashboard` → Orders → Services → Events → Clients → Finance →
Notifications → Messages → Profile → Settings → Guide. The pages render from
live API data; no placeholder screens remain.

### 8. Notes

- Some Features like stripe requires manual installation and configuration for stripe cli.
