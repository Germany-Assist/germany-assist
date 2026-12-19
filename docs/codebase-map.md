# Codebase map — Germany Assist

> **Start here before exploring.** One line per module/feature: responsibility,
> key files, tests, routes. Open only the files your task needs — do not sweep
> the repository. Verify against the code before editing; this map is an index,
> not the source of truth.
>
> **Update rule (enforced by the `codebase-map-fresh` eval check):** every
> directory under `server/src/modules/` and `client/src/features/` must appear
> below as a backticked full path (for example `server/src/modules/auth`), and
> every backticked module/feature path must exist on disk. Add, remove or rename
> entries in the same commit that changes the code. Durable decisions live in
> the local, never-committed ADRs under `docs/adr/`; this tracked file must not
> link to specific ADR files.

## Repository layout

| Path | What lives there |
| --- | --- |
| `AGENTS.md` | Repo rules + session-start order (read first) |
| `PRODUCT.md` | Product context: audiences, capabilities, constraints |
| `client/` | React 19 + Vite + Tailwind v3 SPA — see `client/AGENTS.md` |
| `server/` | Express + Sequelize/PostgreSQL + Redis API — see `server/AGENTS.md` |
| `scripts/` | `evals/` (standards gates), `db/`, `ops/`, `security/` tooling |
| `docs/` | Tracked docs: `deployment.md`, `evals.md`, `privacy-by-design.md`, `spec-coverage.md`, `handoff/` |
| `.agents/skills/` | Repo skills: `evals`, `changelog`, `site-design`, `deployment`, `gamified-relocation-paths`, `translations` |
| `docs/adr/` | Local-only ADRs (gitignored, never committed) |

## Server modules — `server/src/modules/`

Each module mounts its router under `/api` via `server/src/routes/index.routes.js`.
Test paths are relative to `server/`.

| Module | Responsibility | Key files | Tests |
| --- | --- | --- | --- |
| `server/src/modules/accountDeletion` | Self-service account deletion: reauth codes, rate limits, anonymization | accountDeletion.routes.js, accountDeletion.service.js, accountDeletion.anonymize.js | tests/routes/accountDeletion.e2e.test.js |
| `server/src/modules/affiliates` | Referral/invite landing pages + affiliate portal overview | affiliates.routes.js, affiliates.controller.js, affiliates.services.js | tests/routes/affiliateProgram.e2e.test.js |
| `server/src/modules/analytics` | Event ingestion/consent, aggregation, paths, rollups, alerts | analytics.routes.js, ingestion/, aggregation/, paths/ | tests/analytics/analyticsPrivacy.test.js |
| `server/src/modules/assets` | S3 upload repository, profile-image lookup | assets.repository.js | tests/controllers/asset.controller.test.js |
| `server/src/modules/auditLogs` | AuditLog create/bulkCreate repository | auditLogs.repository.js | none found |
| `server/src/modules/auth` | Login/signup, password reset/setup, Google sign-in, admin 2FA, token refresh | auth.routes.js, auth.controller.js, auth.service.js, adminTwoFactor.service.js | tests/routes/authHardening.e2e.test.js, adminTwoFactor.e2e.test.js |
| `server/src/modules/category` | Category CRUD | category.routes.js, category.controller.js, category.services.js | tests/routes/category.routes.test.js |
| `server/src/modules/changelog` | Admin/super-admin platform changelog (JSON-backed) | changelog.routes.js, changelog.controller.js, changelog.json | tests/routes/changelog.e2e.test.js |
| `server/src/modules/chat` | Chat threads, attachments, voice/video calls with consented recordings | chat.routes.js, chat.controller.js, chatCall.controller.js, chatCall.services.js | tests/routes/chatServiceThreads.e2e.test.js, voiceCalls.e2e.test.js |
| `server/src/modules/comment` | Comments with attachments and pinning | comment.routes.js, comment.controller.js, comment.services.js | tests/routes/comment.routes.test.js, tests/services/comment.services.test.js |
| `server/src/modules/dashboard` | Provider finance console + admin service/finance statistics | dashboard.routes.js, dashboard.controllers.js, dashboard.services.js | none found |
| `server/src/modules/disputes` | Order dispute lifecycle: open, responses, resolution, attachments | dispute.routes.js, dispute.controllers.js, dispute.services.js | tests/routes/disputeLifecycle.e2e.test.js |
| `server/src/modules/docs` | Super-admin platform documentation (readme) | docs.routes.js, docs.controller.js | none found |
| `server/src/modules/employer` | Employer invites, hiring marketplace admin oversight, employer portal | employer.routes.js, employer.controller.js, adminHiring.controller.js | tests/routes/employerPortal.e2e.test.js, adminHiring.e2e.test.js |
| `server/src/modules/events` | Events: public listing, registration, reminders, recordings, calendar | event.routes.js, event.services.js, eventRegistration.service.js, eventReminder.service.js | tests/routes/eventsUnified.e2e.test.js, eventPublish.e2e.test.js |
| `server/src/modules/media` | Serves media/assets and signed attachment tokens | media.routes.js, media.controller.js | none found |
| `server/src/modules/meta` | Platform metadata: init config, signup categories | meta.routes.js, meta.controllers.js, meta.services.js | none found |
| `server/src/modules/notification` | User notifications: list, update-read, mark-all-read | notification.routes.js, notification.controllers.js, notification.services.js | tests/routes/notificationsContract.e2e.test.js |
| `server/src/modules/order` | Orders: pay, admin listing, deadlines | orders.routes.js, order.controller.js, order.services.js, orderDeadline.service.js | tests/routes/orderFlow.e2e.test.js, tests/services/order.services.test.js |
| `server/src/modules/payment` | Stripe webhook + payment processing | payments.routes.js, payment.controller.js | tests/controllers/payment.controller.test.js |
| `server/src/modules/payouts` | Provider payout summary, transactions, withdrawals | payout.routes.js, payout.controller.js, payout.services.js | tests/routes/financeIntegrity.e2e.test.js |
| `server/src/modules/permission` | Assign/revoke user permissions | permissions.routes.js, permission.controller.js, permission.services.js | tests/routes/permission.routes.test.js, tests/services/permission.services.test.js |
| `server/src/modules/post` | Provider posts with attachments, role-gated; mounts comments | post.routes.js, post.controller.js, post.service.js | tests/routes/post.routes.test.js, tests/controllers/post.controller.test.js |
| `server/src/modules/providerSettings` | Provider settings, security, 2FA setup | providerSetting.routes.js, providerSetting.controller.js, providerSetting.services.js | tests/routes/adminTwoFactor.e2e.test.js |
| `server/src/modules/providerTeam` | Team invites, join flow, member access control | team.routes.js, team.controller.js, team.services.js, team.access.js | tests/routes/providerTeam.e2e.test.js |
| `server/src/modules/providerTypeRequests` | Provider type-change requests with uploads, admin review | providerTypeRequest.routes.js, providerTypeRequest.controller.js, providerTypeRequest.services.js | tests/routes/providerTypeRequests.e2e.test.js |
| `server/src/modules/retention` | Configurable data-retention purge policies (operational + sensitive, dry-run) | retention.service.js, retention.config.js, retention.sensitive.js | tests/utils/retention.test.js |
| `server/src/modules/review` | Review create/update | review.routes.js, review.controller.js, review.services.js | tests/services/review.service.test.js, tests/routes/portalReview.e2e.test.js |
| `server/src/modules/safety` | Trust & Safety admin API: signals, risk overview, detection | safety.routes.js, safety.controller.js, safetyDetection.service.js, safetySignals.service.js | tests/routes/trustSafety.e2e.test.js |
| `server/src/modules/service` | Service CRUD, approval gate; mounts timeline/variant routers | service.routes.js, service.controller.js, service.services.js, service.repository.js | tests/routes/service.routes.test.js, tests/services/service.services.test.js |
| `server/src/modules/serviceProvider` | Provider signup (freelancer/company), profiles, listing | serviceProvider.routes.js, serviceProvider.controller.js, serviceProvider.services.js | tests/routes/serviceProvider.routes.js, tests/services/serviceProvider.services.test.js |
| `server/src/modules/serviceProviderCategory` | Provider↔category join repository | serviceProviderCategory.repository.js | none found |
| `server/src/modules/support` | Support reports: create (rate-limited), admin handling | support.routes.js, support.controller.js, support.service.js | tests/routes/supportReports.e2e.test.js |
| `server/src/modules/timeline` | Order timeline entries, client/provider views, media | timeline.routes.js, timeline.controller.js, timeline.service.js | tests/services/timeline.services.test.js, tests/controllers/timeline.controller.test.js |
| `server/src/modules/user` | User CRUD, admin creation, profile image upload | user.routes.js, user.controller.js, user.services.js, user.repository.js | tests/routes/user.routes.test.js, tests/services/user.services.test.js |
| `server/src/modules/variant` | Service variant create/archive | variant.routes.js, variant.controller.js, variant.service.js | none found |
| `server/src/modules/verificationRequests` | Client/provider verification document uploads, role-gated review | verificationRequest.routes.js, verificationRequest.controller.js, verificationRequest.services.js | none found |

## Server cross-cutting — `server/src/`

| Path | Responsibility | Key files |
| --- | --- | --- |
| `server/src/app.js` | Express app assembly: helmet/cors/morgan, routers, swagger, error middleware | app.js |
| `server/src/index.js` | Entrypoint: loads loggers/jobs, listens, startup/shutdown | index.js |
| `server/src/server.js` | HTTP server + Socket.IO; exports app/server/io | server.js |
| `server/src/bootstrap/` | Startup (DB/Redis connect, env validation) and graceful shutdown | startup.js, shutdown.js |
| `server/src/configs/` | Env/server config, DB, Redis, BullMQ, multer, S3, email, security headers | serverConfig.js, database.js, redis.js, s3Configs.js, securityHeaders.js |
| `server/src/cron/` | Scheduled jobs registry (payout, reminders, retention, safety) | index.js, payout.cron.js, retention.cron.js |
| `server/src/database/` | Sequelize models index, migrations, seeders | index.js, models/, migrations/ |
| `server/src/docs/` | Swagger UI setup bundling the OpenAPI spec | swagger.js |
| `server/src/jobs/` | BullMQ queues/workers/processors: stripe, email, notification | workers/, processors/, queues/ |
| `server/src/middlewares/` | JWT auth, rate limits, error handler, morgan, express-validator | jwt.middleware.js, error.middleware.js, rateLimit.js |
| `server/src/openapi/` | OpenAPI 3 spec + component schemas | openapi.yaml, components/schemas.yaml |
| `server/src/routes/` | Mounts all module routers under `/api` | index.routes.js |
| `server/src/services/` | Shared services: stripe, escrow, ledger, invoice, refund, badge, email | stripe.service.js, escrow.service.js, ledger.service.js |
| `server/src/sockets/` | Socket.IO: auth middleware, chat/notification realtime, voice calls | index.js, events.js, voiceCall.js |
| `server/src/utils/` | Helpers: loggers, hashId, money, media URL/token, TOTP, sanitizers, Sentry SDK/API | loggers.js, hashId.util.js, money.util.js, sentry.util.js, sentryApi.util.js |
| `server/src/validators/` | Shared express-validator chains (password, hashed-id params) | general.validators.js |

## Client features — `client/src/features/`

| Feature | Responsibility | Key files | Routes |
| --- | --- | --- | --- |
| `client/src/features/Dashboard` | Legacy admin/client dashboard tabs + shared UI kit | clientUi.jsx, DashboardNav.jsx, tabs/admin/AdminGeneral.jsx | `/dashboard/*` (admin + client trees) |
| `client/src/features/affiliatePortal` | Affiliate operate-mode pages | pages/AffiliateOverview.jsx, AffiliateCommissions.jsx, AffiliatePayouts.jsx | `/dashboard` affiliate tabs (referrals, commissions, payouts, guide) |
| `client/src/features/analytics` | Super-admin metrics dashboard, tab screens + charts | AnalyticsPage.jsx, screens/OverviewTab.jsx, components/AnalyticsChart.jsx | `/dashboard/analytics` |
| `client/src/features/auth` | Signin/signup/forgot-password pages, forms, hooks | pages/SigninPage.jsx, pages/SignupPage.jsx, hooks/useSignup.js | `/signin`, `/signup/*`, `/forgot-password`, `/join/team/:token`, `/join/employer/:token` |
| `client/src/features/badges` | Localized provider badge copy | providerBadgeCopy.js | none (copy module) |
| `client/src/features/changelog` | Platform changelog page | ChangelogPage.jsx | `/dashboard/changelog` |
| `client/src/features/chat` | Voice-call overlay, call messages, hook | CallOverlay.jsx, useVoiceCall.js, CallMessage.jsx | none (embedded in Messages pages) |
| `client/src/features/dashboard-shell` | Sidebar + nav config shared by all dashboards | DashboardSidebar.jsx, navConfig.js | none (used by dashboard layouts) |
| `client/src/features/documentation` | Action-docs viewer + admin/provider doc content | ActionDocs.jsx, adminDocs.js, providerDocs.js | `/dashboard/documentation`, `/dashboard/guide` |
| `client/src/features/employerPortal` | Invite-only employer hiring pages | pages/EmployerOverview.jsx, EmployerJobPosts.jsx, EmployerCandidateSearch.jsx | `/dashboard` employer tabs (job-posts, candidates, introductions, team) |
| `client/src/features/events` | Event cards, registration, comments, session join | EventCard.jsx, EventRegistrationModal.jsx, EventDetailModal.jsx | `/events`, `/events/:id` |
| `client/src/features/home` | Public homepage sections (hero, discover, signed-in) | Hero.jsx, SignedInHome.jsx, DiscoverSection.jsx | `/` (via pages/HomePage.jsx) |
| `client/src/features/notifications` | Notification centre, filters, preferences, view-model | NotificationsCentre.jsx, notificationViewModel.js, NotificationPreferences.jsx | `/dashboard/notifications` |
| `client/src/features/onboarding` | Client onboarding wizard | OnboardingPage.jsx | `/onboarding` |
| `client/src/features/paths` | Gamified relocation-path engine, progress, data | pathEngine.js, gamification.js, data/professions.js | `/paths`, `/paths/:professionId/:countryCode` |
| `client/src/features/profile` | Profile sections: account deletion, open-to-work, edit modal | AccountDeletionSection.jsx, OpenToWorkSection.jsx, profileUi.jsx | `/dashboard/profile` |
| `client/src/features/review` | Review card + side panel | ReviewCard.jsx, ReviewSidePanel.jsx | none (embedded in `/service/:serviceId`) |
| `client/src/features/service` | Service catalog grid, filters, profiles | ServiceGrid.jsx, serviceCatalogUtils.js, serviceProfile/ServiceProfile.jsx | `/services`, `/service/:serviceId`, `/service-provider/:providerId`, `/admin/service/:id`, `/provider/service/:id` |
| `client/src/features/support` | Report-a-problem flows (client/admin + provider) | ReportProblem.jsx, ProviderReportProblem.jsx, useReportProblem.js | `/dashboard/report` |
| `client/src/features/timeline` | Timeline view + attachment rules | timelineView.jsx, attachmentRules.js | `/timeline/:timelineId`, `/provider/timeline/:id` |
| `client/src/features/updatedDashboard` | Provider/affiliate/employer dashboard shell + pages | UpdatedDashboardLayout.jsx, pages/Dashboard.jsx, pages/ServiceEditor.jsx | `/dashboard/*` (provider, affiliate, employer trees) |

## Client cross-cutting — `client/src/`

| Path | Responsibility | Key files |
| --- | --- | --- |
| `client/src/pages/` | Route-level page components wired in routesConfig | HomePage.jsx, DashboardPage.jsx, ServicesPage.jsx |
| `client/src/components/` | Shared UI: ErrorBoundary, RequireAuth, ModalPortal | components/ |
| `client/src/api/` | Per-domain fetch wrappers | client.js, adminApis.js, providerPortalApi.js |
| `client/src/contexts/` | Global providers | AuthContext.jsx, ProfileContext.jsx, SocketContext.jsx |
| `client/src/i18n/` | LanguageProvider, `useT`, locales | index.jsx, locales/{en,de,ar}.js |
| `client/src/utils/` | Route role-filtering, analytics, safeUrl | routeUtils.js, analytics.js, safeUrl.js |
| `client/src/config/` | Route tree + env constants | routesConfig.js, api.jsx |
| `client/src/assets/` | Brand, placeholders, service images | assets/ |
| `client/src/App.jsx` | `useRoutes(routesConfig)` + role filtering + consent banner | App.jsx |
| `client/src/main.jsx` | Entry; mounts Auth/Profile/Socket/Notification/Language/Theme providers | main.jsx |
| `client/src/socket.js` | socket.io-client singleton | socket.js |
| `client/src/theme-tokens.css` | CSS color tokens, light + `.dark` palettes | theme-tokens.css |

## Where cross-cutting concerns live

- **AuthN/AuthZ:** `server/src/middlewares/jwt.middleware.js` + `server/src/modules/auth`; client route guards in `client/src/components/` (RequireAuth) + `client/src/contexts/AuthContext.jsx`.
- **Payments and money:** `server/src/modules/payment` (Stripe webhook), `server/src/services/` (stripe, escrow, ledger, invoice, refund), `server/src/modules/order`, `server/src/modules/payouts`.
- **Uploads and media:** `server/src/modules/assets`, `server/src/modules/media`, `server/src/configs/s3Configs.js`, multer config in `server/src/configs/`.
- **i18n:** `client/src/i18n/locales/{en,de,ar}.js`; parity gate `npm run i18n:check --prefix client`.
- **Realtime:** `server/src/sockets/` + `client/src/socket.js`.
- **Migrations:** `server/src/database/migrations/versions/` — applied migrations are immutable and checksum-sealed; add new files, never edit applied ones.
- **Eval gates:** `scripts/evals/` — `npm run eval` (changelog + service-creation + standards), `npm run eval:evolve` after changes.
- **Platform changelog:** `server/src/modules/changelog/changelog.json` (every push to `main` must update it).
- **API spec:** `server/src/openapi/openapi.yaml` served via Swagger at `server/src/docs/swagger.js`.

## Tests

- **Server:** `server/tests/` mirrors src (`routes/`, `services/`, `controllers/`, `utils/`, `migrations/`, `analytics/`). Run from `server/`: `npm test` (unit/integration), `npm run test:e2e` (route e2e).
- **Client unit:** `client/tests/*.test.js` — `npm run test:unit --prefix client`.
- **Client e2e:** `client/e2e/*.spec.js` (Playwright, desktop + mobile chromium) — `npx playwright test` from `client/` (starts `npm run preview` automatically; build first).

## Keeping this map current

The `codebase-map-fresh` eval check (see `scripts/evals/checks/codebaseMap.mjs`)
fails the push gate when a module or feature directory is added, removed or
renamed without a matching map update. When you add a module/feature, add its row
here in the same commit; when you delete one, delete its row.
