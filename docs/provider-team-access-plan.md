# Provider team access & invitations — implementation plan

Status: implemented (recommended defaults applied: freelancers are solo, finance access is view-only with payouts/withdrawals/2FA owner-only, client referral invites retired, existing non-staff accounts rejected with a clear conflict, single-recipient invites, 7-day hashed single-use tokens, 20 pending invite limit)
Date: 2026-12-15
Scope: replace the provider portal “Clients” invite funnel with scoped team-member invitations for company/school provider accounts, and make financial access permission-based.

## 1. What is broken today

The live page at <https://germany-assist.com/dashboard/clients> is not returning a 500 or a blank screen. The route renders, and the live APIs (`/api/clients/provider/link`, `/api/clients/provider/invites`) return `200` for both provider owner and representative accounts. The failure is product and authorization:

1. **The “Clients” page is a client referral tool, not a team tool.**
   - `client/src/features/updatedDashboard/pages/Clients.jsx` shows a personal signup link, QR code, and email-targeted invite links for end clients.
   - `server/src/modules/clients/*` stores everything in `client_invites` and links to `server/src/pages/JoinPage.jsx` (`/join/:code`), which signs people up as **clients**, not staff.
   - No email is sent by this flow; the owner has to copy links manually.
   - The live site is currently showing seeded demo records (`devlink01`, `student@germanyassist.dev`, `invited.client@example.com`) from `devAccounts.seed.js`.

2. **It does the opposite of what the business needs.**
   - A German language school or company should invite **staff** to help operate the provider account: services, timelines, messages, orders, events and disputes.
   - Staff should **not** see financial data unless the owner explicitly grants finance access.
   - A solo/freelancer provider should not have client referral links or a team-invite funnel.

3. **The team model exists in the database but is not wired up.**
   - `UserRole` already supports `service_provider_root` and `service_provider_rep`, both tied to a `ServiceProvider` via `relatedId` / `relatedType`.
   - `POST /api/user/rep` can directly create a representative with a password chosen by the owner. There is no frontend UI for it and no invitation/verification flow.
   - `GET /api/user/root/rep` returns **all** users with the same `relatedId` and does not filter `relatedType`, so employer accounts with a coincidentally equal ID could leak into the result. It also includes the owner, not just representatives.
   - The permission system (`Permission` + `UserPermission` + `database/templates.js`) already has `financial:access` on `service_provider_root` and **not** on `service_provider_rep`.

4. **Financial access is not actually enforced.**
   - `server/src/modules/payouts/payout.controller.js` lets both root and rep call `GET /api/payouts/provider/summary`, `transactions`, and `withdrawals` with no `financial:access` check.
   - The only provider finance endpoint checking the permission is the old `dashboard/dashboard.controllers.js` financial console.
   - `client/src/features/dashboard-shell/navConfig.js` always shows **Finance** to both roles.
   - `client/src/features/updatedDashboard/pages/Dashboard.jsx` always calls `getFinanceSummary()` and renders balance/earnings cards.
   - `Settings.jsx` hides payout details for reps, but that is the only financial boundary currently enforced.

5. **Provider type is not used to decide whether team invitations are allowed.**
   - `ServiceProvider.type` is `freelancer | company | school`.
   - Signup currently offers `freelancer` and `company` (`QuickQuestions` / `ProviderSignupPage`); the company copy already includes language schools and organisations. `school` exists in the model and profile editor, but there is no separate school signup endpoint.
   - Recommended capability rule: **team invitations are enabled for `company` and `school`; `freelancer` is a solo account.**

6. **Existing docs and tests describe the wrong feature.**
   - `client/src/features/documentation/providerDocs.js` has a “Create client invite links” section.
   - EN/DE/AR `provider.clients.*` keys (~60 keys per locale) and `provider.nav.clients`, `provider.quick.inviteClient*`, `public.join.*` describe client links.
   - Browser tests `client/e2e/provider-p0.spec.js`, `client/e2e/provider-polish.spec.js`, `translations.spec.js`, and mocks cover the old flow.
   - API tests `server/tests/routes/coreFlows.e2e.test.js` and `portalReview.e2e.test.js` cover client invites.

## 2. Target product model (recommended)

### 2.1 Accounts

| Provider type | Team invitations | Notes |
| --- | --- | --- |
| `freelancer` | **No** | Single owner account. Hide Team nav/route; API returns `403 TEAM_NOT_AVAILABLE`. No client referral UI either. |
| `company` | **Yes** | Owner can invite staff. |
| `school` | **Yes** | Same as company; a language school is an organisation account. |

- `company` and `school` are treated as organisations in one server-side helper, e.g. `isOrganizationProvider(provider)`.
- Optional copy alignment in signup: company option should explicitly mention “Company, language school or organisation”. No new signup endpoint is required for `school` unless product wants a separate school choice.
- Changing provider type from organisation → `freelancer` must be blocked (`409`) while active team members or pending invitations exist, or require removing them first.

### 2.2 Access levels (per team member)

Keep the existing `UserRole` enum (`service_provider_root` / `service_provider_rep`) to avoid a large enum/permission migration. Differentiate members with `UserPermission` rows:

| Capability | Owner (`service_provider_root`) | Team member (`service_provider_rep`) | Team member with finance access |
| --- | --- | --- | --- |
| Team page / invites / member access changes | Yes | No | No |
| Services, timelines, posts, events | Yes | Yes | Yes |
| Messages / chats | Yes | Yes | Yes |
| Orders / disputes | Yes | Yes | Yes |
| Verification centre, profile view, own password, notification/region prefs | Yes | Yes | Yes |
| Profile edits, pause/resume/delete service, delete/reject/publish posts | Yes | No (existing separate boundaries; audit consistently) | No |
| Finance page: balances, transactions, withdrawal history | Yes | **No** | **Yes** (`financial:access`) |
| Payout details, request/cancel withdrawal, 2FA setup | Yes | No | No (phase 1; see decision 2 below) |

**Invitation access choices in UI (phase 1):**

1. **Team member** (default) — operations access; no financials, no team/settings owner controls.
2. **Team member with finance access** — operations access plus `financial:access`, which unlocks the Finance page in read/view mode (summary, transactions, withdrawals history).

Implementation note: `financial:access` is already in `permission_seed.js` and in `roleTemplates.service_provider_root`. Grant/revoke that single `UserPermission` row; do not create new role strings. If later finance staff must also withdraw or edit payout details, add an explicit `financial:manage` permission instead of overloading `access`.

### 2.3 Invitation lifecycle

1. Owner opens **Team** (`/dashboard/team`) and selects **Invite team member**.
2. Owner enters staff email and chooses access: **Team member** or **Team member with finance access**.
3. Server creates a pending `ProviderTeamInvite` with a high-entropy token (32 random bytes), stores only its SHA-256 hash, expires after 7 days, and sends an email through the existing email queue/template (Resend in deployed environments). The create response can also show a one-time copy-link fallback; list endpoints never return the token/link.
4. Invitee opens `/join/team/:token`.
   - **New account:** confirms name/password, email is locked to the invited address; account is created as `service_provider_rep` for that provider with the chosen permission bundle, invite becomes `accepted`, and the normal email-verification flow is sent. After verification/sign-in they land on `/dashboard`.
   - **Existing account with the same email:** only allowed if it is already an active/inactive `service_provider_rep` of the same provider. If it is a client, admin, owner, or rep of a different provider, return a clear `409 ACCOUNT_ROLE_CONFLICT` explaining they need a different email / support (single `UserRole` per user today).
   - Revoked/expired tokens return a clear “invite unavailable” page.
5. Owner sees accepted member in Team, can toggle finance access, or remove the member.
   - Removing a member sets `UserRole.isActive = false` (see model change) and removes info access; tokens stop working on the next request because auth checks active membership. Re-inviting reactivates the same provider role and resets permissions from the new invite.
   - Pending invites can be resent/regenerated (rotates token, invalidates old link) or revoked.

## 3. Concrete data changes

### 3.1 New model: `ProviderTeamInvite`

Create `server/src/database/models/providerTeamInvite.js` (table `provider_team_invites`):

| Column | Type | Notes |
| --- | --- | --- |
| `id` | INTEGER PK auto increment | |
| `serviceProviderId` | INTEGER NOT NULL FK `ServiceProviders.id` | provider owner scope |
| `email` | STRING(255) NOT NULL | lowercased, validated email |
| `tokenHash` | STRING(64) NOT NULL UNIQUE | SHA-256 hex of raw token; raw token only returned on create/resend |
| `accessLevel` | ENUM(`operations`, `operations_finance`) NOT NULL default `operations` | maps to permission bundle |
| `status` | ENUM(`pending`, `accepted`, `revoked`, `expired`) NOT NULL default `pending` | expire on read/accept; optional cleanup job |
| `invitedByUserId` | INTEGER NOT NULL FK `Users.id` | owner who created it |
| `acceptedByUserId` | INTEGER NULL FK `Users.id` | member user |
| `expiresAt` | DATE NOT NULL | created + 7 days |
| `lastSentAt` | DATE NULL | resend cooldown/audit |
| `acceptedAt` | DATE NULL | |
| `deletedAt` | DATE NULL | paranoid optional |

Indexes:
- `service_provider_id`
- `token_hash` unique
- partial unique expression index on `(service_provider_id, lower(email)) WHERE status = 'pending' AND deleted_at IS NULL` via idempotent migration (Sequelize index expressions are not reliable across sync/alter).

Add associations in `server/src/database/index.js`:
- `ServiceProvider.hasMany(ProviderTeamInvite, { as: "teamInvites", foreignKey: "serviceProviderId" })`
- `ProviderTeamInvite.belongsTo(ServiceProvider)`
- `ProviderTeamInvite.belongsTo(User, { as: "invitedBy", foreignKey: "invitedByUserId" })`
- `ProviderTeamInvite.belongsTo(User, { as: "acceptedBy", foreignKey: "acceptedByUserId" })`

Add idempotent migration in `server/src/database/migrations/specMigrations.js` (or a dedicated migration file if the project adds one): create table/indexes, add `is_active` on `UserRoles`.

### 3.2 Membership state on `UserRole`

Add to `server/src/database/models/user_role.js`:
- `isActive: BOOLEAN NOT NULL DEFAULT true`
- optionally `deactivatedAt: DATE NULL`

Why:
- The client-facing auth/middleware currently only checks role + relatedId; a removed rep would still be able to use existing tokens and log in again.
- Add active checks in:
  - `server/src/utils/authorize.util.js` (`checkRoleAndPermission`): reject if `user.UserRole.isActive === false`.
  - `server/src/modules/auth/auth.service.js` (`loginUser`, `loginWith2fa`, `refreshUserToken`, maybe `loginToken`): reject/omit inactive provider roles.
  - `server/src/modules/permission/permission.services.js` / user queries: include `isActive` as needed.

Storing `isActive` on `UserRole` is deliberately less invasive than introducing a second membership table, because every provider module already scopes by `req.auth.relatedId`.

### 3.3 Permission changes

- Keep `service_provider_root` template as-is (has `financial:access`, `user:*`, `permission:*`, etc.).
- Keep `service_provider_rep` template as operations-only (verify it includes all operations you intend reps to use; currently services, assets, posts, offers, orders, own user update).
- On team invite acceptance:
  - initialize `UserPermission` from `roleTemplates.service_provider_rep`.
  - if `accessLevel === "operations_finance"`, additionally insert the `financial:access` permission.
- On access change:
  - resolve `Permission` row `action = "access", resource = "financial"`; add via `findOrCreate` or destroy existing (current `adjustPermission` blindly creates and could violate the unique index — use an idempotent helper).
- No new seed permission is strictly required if reusing `financial:access`; if adding `financial:manage` / `team` permissions later, update `permission_seed.js`, `templates.js`, and ensure seed runs in tests/CI.

## 4. Server API plan

Create a focused module, e.g. `server/src/modules/providerTeam/`:
- `team.routes.js`
- `team.controller.js`
- `team.services.js`
- `team.validators.js`
- `team.mapper.js` (optional)

Mount in `server/src/routes/index.routes.js` as `.use("/team", teamRouter)`.

### 4.1 Owner/team management endpoints

All require valid auth, verified user, active `service_provider_root` role, and ownership of the provider in `req.auth.relatedId`. Reps get `403`.

| Method & path | Body / query | Behaviour |
| --- | --- | --- |
| `GET /api/team` | `page`, `limit` (optional) | Returns provider summary (`canInviteTeam`), owner + representatives (`UserRole` filtered by `relatedType: "ServiceProvider"`, `relatedId`, active), pending/expired invites, and stats (`members`, `pendingInvites`, `financeMembers`). Never returns tokens. |
| `POST /api/team/invites` | `{ email, accessLevel: "operations" \| "operations_finance" }` | Validates organisation provider (`company`/`school`), email syntax, duplicate/active member rules. If a pending invite exists for the email: update access level, rotate token, resend (or return `409 INVITE_PENDING` with an explicit resend action — pick idempotent upsert if simpler for UI). Creates invite, sends email, returns invite metadata + one-time `link` (optional fallback). |
| `POST /api/team/invites/:id/resend` | — | Rotates token (invalidating prior link), updates `lastSentAt`/`expiresAt`, sends email. Reject if accepted/revoked. |
| `POST /api/team/invites/:id/regenerate` | — | Same rotation semantics (can alias resend if UI only needs one action). |
| `DELETE /api/team/invites/:id` | — | Revokes pending invite; old link stops working. |
| `PATCH /api/team/members/:memberId/access` | `{ accessLevel: "operations" \| "operations_finance" }` | Updates `financial:access` UserPermission for that member. Reject owner/self and other providers. |
| `DELETE /api/team/members/:memberId` | — | Deactivates `UserRole` (`isActive = false`, `deactivatedAt`), removes permissions or leaves them inert; reject owner/self; invalidates access immediately through auth check. |

Use hash IDs (`hashIdEncode` / `idHashedParamValidator`) consistently with the rest of the API so invite/member IDs are not sequential in URLs.

### 4.2 Public/join endpoints

| Method & path | Auth | Behaviour |
| --- | --- | --- |
| `GET /api/team/join/:token` | Public | Hash token, look up pending invite by `tokenHash`, check expiry/revocation. Returns provider public profile (`id`, `name`, `image`, `type`, `isVerified`), inviter display name, invited email, access level, expiry, `accountExists` / `accountState` hint. Do not return tokens or private data. |
| `POST /api/team/join/:token/register` | Public | Body `{ firstName, lastName, password }`. Email comes from invite, not body. Reject if provider not organisation, invite invalid/expired, account already exists (`409 ACCOUNT_EXISTS`), or non-organization. Create user (role `service_provider_rep`, `relatedType: "ServiceProvider"`, `relatedId`, unverified), init permissions + optional financial permission, mark invite accepted (`acceptedByUserId`, `acceptedAt`), send standard verification email. Return sanitized user / next step; do not automatically issue a working verified session until email is verified (existing auth blocks unverified API use anyway). |
| `POST /api/team/accept` | Bearer auth | Optional for already registered same-email accounts: verify invite email matches `req.auth` user email; allow only existing `service_provider_rep` for same provider (reactivate if inactive and reset permissions) or reject conflicts; mark invite accepted. |

Resolve user by case-insensitive email; `User.email` unique constraint is case-sensitive in Postgres if stored mixed-case — normalize new/team lookups to lowercase and be consistent in comparisons (existing code sometimes uses `Op.iLike` / lowercase).

### 4.3 Enforcement changes in existing endpoints

| File | Change |
| --- | --- |
| `server/src/modules/payouts/payout.controller.js` | `summary`, `transactions`, `withdrawals`: require `checkRoleAndPermission(req.auth, PROVIDER_ROLES, true, "financial", "access")`. Keep `requestWithdrawal` / `cancelWithdrawal` root-only (phase 1). |
| `server/src/modules/providerSettings/providerSetting.controller.js` | Keep payout method owner-only; ensure finance-enabled rep still does not receive payoutMethod if product keeps that boundary. |
| `server/src/modules/serviceProvider/serviceProvider.controller.js` / service | Block changing provider `type` to `freelancer` when active reps or pending invites exist. Keep profile update root-only as today. |
| `server/src/modules/user/user.routes.js` / `user.services.js` | Remove or deprecate direct `POST /api/user/rep` password creation (or restrict it to a migration/admin-only use). Replace `GET /api/user/root/rep` with `/api/team` (new endpoint filters `relatedType` + role + active and excludes passwords). Search for callers/tests first. |
| Provider operations endpoints | Audit operations routes that currently only role-check (services, timelines, chats, orders, disputes, events, verification, notifications, settings). Keep reps allowed where they are today, but enforce ownership and active membership; add explicit permission checks where a sensitive action should be owner-only (`service:delete`, `service:pause/resume`, etc. already partly root-only). Do not accidentally lock reps out of services/messages/timelines. |
| `server/src/modules/auth/*`, `authorize.util.js`, `permission.services.js` | Reject inactive `UserRole` in auth middleware and login/refresh/2FA; include `isActive` in relevant queries. |

### 4.4 Provider access summary for the client

Add one authoritative read endpoint, either:
- additive fields on `GET /api/auth/profile`, or
- `GET /api/provider/access` (provider roles only).

Recommended response block:
```json
{
  "provider": {
    "id": 29,
    "name": "Berlin Language School",
    "type": "company",
    "isVerified": true
  },
  "role": "service_provider_root",
  "permissions": [{ "action": "access", "resource": "financial" }],
  "flags": {
    "canInviteTeam": true,
    "canAccessFinance": true,
    "isOwner": true
  }
}
```
The client uses `flags` for nav/route/quick-action gating; server endpoints remain the enforcement boundary.

## 5. Frontend plan

### 5.1 Routes and navigation

- New canonical route: `/dashboard/team` (lazy page, roles `service_provider_root`, `service_provider_rep` at route level; page/guard hides from reps).
- Redirect legacy `/dashboard/clients` → `/dashboard/team` (React Router `<Navigate replace>`) so the URL the user reported never dead-ends; do not keep a Clients page.
- Provider nav (`client/src/features/dashboard-shell/navConfig.js`):
  - replace `provider.nav.clients` / `/dashboard/clients` with `provider.nav.team` / `/dashboard/team` (Users icon stays fine).
  - **hide Team** for:
    - `service_provider_rep` (owner-only page), and
    - `service_provider_root` when provider `type === "freelancer"` (`canInviteTeam === false`).
  - **hide Finance** when `canAccessFinance === false`.
  - Make `getNavGroups` accept provider access flags (or filter in `UpdatedDashboardLayout`) rather than returning static `providerNavGroups`.
- Update page titles in `client/src/features/updatedDashboard/UpdatedDashboardTopbar.jsx` (`/dashboard/team`).
- Update quick actions in `client/src/features/updatedDashboard/pages/Dashboard.jsx`:
  - remove “Invite a client” / “Share your personal signup link”.
  - show “Invite team member” (`/dashboard/team`) only for owner organization accounts.
  - remove “Withdraw funds” quick action for users without `canAccessFinance`.
  - make money cards conditional on finance access; for operations-only reps show operational cards derived from orders/services instead of calling the finance endpoint.

### 5.2 Team page (`client/src/features/updatedDashboard/pages/Team.jsx`)

Keep the existing `updatedDashboard/ui.jsx` component system (PageHeader, Card, Tabs, Badge, Button, Modal, Pagination, Field, Input, Select/radio cards, EmptyState, Loading, ErrorBox, useSnack). Follow site-design tokens and both themes; no new hard-coded hex.

Recommended layout:
1. `PageHeader` title “Team”, subtitle explaining staff access is for services, messages and timelines; finance is separate.
2. Primary action **Invite team member** (owner + organisation only; disabled/hidden otherwise).
3. Short access explainer (two quiet lines or info panel, not decorative cards):
   - “Team members manage services, timelines, messages, orders and disputes. They do not see financials or account settings.”
   - “Finance access is separate. People with finance access can view balances, transactions and withdrawal history. Payout details and withdrawals stay with the owner.”
4. Tabs or two cards:
   - **Members**: owner row (badge Owner, full access, no remove), active reps (name/email, joined date, access badges: Operations / Finance, actions: toggle finance access, remove member). Mobile uses the existing responsive card/scroll pattern (no page-level horizontal scroll at 320px).
   - **Invitations**: pending/expired/accepted/revoked invites with copy-link/resend/regenerate/revoke actions where appropriate; no token in GET responses, so copy link only appears immediately after create/resend or via regenerate result.
5. Invite modal:
   - email input (one or multiple? phase 1: single email is simplest; if keeping bulk, add a row per recipient or keep up to 20 with same access; do not copy old 20-email textarea blindly).
   - access radio/card choice: “Team member” vs “Team member with finance access” with plain descriptions.
   - submit says “Send invitation”/“Sending…”; result state says “Invitation sent to {email}” and offers copy link fallback if returned.
   - inline validation for invalid email/already member/pending invite; server errors inside the modal.
6. Confirm modals: revoke invite, regenerate link (old link stops working), remove member (their access stops immediately; content stays with the provider), change finance access is direct with toast.
7. Freelancer direct URL `/dashboard/team`: honest empty/blocked explanation “Team invitations are for company and school accounts. Your account is an individual provider.” with link back to dashboard (server returns `403 TEAM_NOT_AVAILABLE`). Rep direct URL: redirect/Forbidden state; no data leak.

### 5.3 Join page

- New route `/join/team/:token` (`client/src/pages/TeamJoinPage.jsx`), public.
- Resolve invite via `GET /api/team/join/:token`; show provider name/logo/verified badge, invited email, access summary, inviter.
- States:
  - invalid/expired/revoked: unavailable panel with link to `/signup` or `/signin`.
  - new account: name/password form, email shown locked/read-only (or disabled input with note), submit calls register; after success show verification-email screen (reuse `EmailVerification` patterns or navigate to `/signin?...&verified=1` flow like provider signup).
  - existing account: prompt to sign in (return to `/join/team/:token`), then accept; role conflict shows clear explanation and support link.
- Remove client-referral behavior from `IndividualSignupPage` (`referralCode` / `ga_referral_code`) and `JoinPage` or retire `/join/:code` with a truthful unavailable message. Update `AuthContext`/signup APIs if `referralCode` is removed.

### 5.4 Finance, dashboard, and settings gating

- Add a permissions/access context or extend `ProfileContext`/`AuthContext` to fetch the provider access block and expose `canAccessFinance` / `canInviteTeam` / `isOwner`.
- `Finance.jsx`: if `!canAccessFinance`, render an honest Forbidden/not-authorised state (or redirect to `/dashboard`) and do not call finance APIs. Hide the “Withdraw” button for finance-access reps if withdrawals remain owner-only; show read-only note.
- `Dashboard.jsx`: conditionally call `getFinanceSummary()` only when `canAccessFinance`; derive order/service counts from their own APIs; ensure no error box caused by a 403 on a hidden feature.
- `Settings.jsx`: keep payout section owner-only; keep 2FA owner-only; no changes to rep ability to edit own password/notifications/region.
- `Profile.jsx`: type change to freelancer should surface the server error if team exists; owner-only edits remain.

### 5.5 Copy and i18n

- Add `provider.team.*` keys (page title, subtitle, invite action, modal labels, access descriptions, status/action labels, confirmations, toasts, errors, empty/blocked states) in **en**, **de**, **ar**.
- Replace/remove old `provider.clients.*`, `provider.nav.clients`, `provider.quick.inviteClient*`; update `public.join.*` only if `/join/:code` is removed. Do not leave unused old keys if cleanable; run `npm run i18n:check --prefix client`.
- Key naming suggestion: `provider.nav.team`, `provider.team.*`, `provider.docs.team.*`.

### 5.6 Documentation update (required by AGENTS)

- `client/src/features/documentation/providerDocs.js`: replace section id `clients` with `team` (icon Users, link `/dashboard/team`) and steps:
  1. Who can invite (company/school owners; freelancers are solo).
  2. Invite a team member and choose access (operations default; finance separate; email sent).
  3. Team member accepts invitation and verifies email.
  4. Owner changes access / resends / revokes / removes; effects on access and historical content.
  5. What team members can and cannot do (no financials unless granted; owner-only payout details, withdrawals and 2FA).
- Add matching EN/DE/AR keys in `client/src/i18n/locales/{en,de,ar}/provider.js`.
- Check whether admin docs mention provider client invitations; update only if admin-facing behavior changes. Mention the exact guide/section changed in the delivery summary.

## 6. Legacy cleanup and data migration

1. **Stop exposing client invite endpoints/UI.**
   - Remove provider client invite routes from `server/src/modules/clients/client.routes.js` / mount, or return `410 Gone` for `/api/clients/provider/*` with a clear message. Remove API functions from `client/src/api/providerPortalApi.js` or replace with team functions.
   - Remove/replace `Clients.jsx` with `Team.jsx`; redirect `/dashboard/clients` → `/dashboard/team`.
   - Remove client referral code handling from `IndividualSignupPage.jsx` / `registerClient` (`acceptInvite`) and `localStorage` `ga_referral_code`; ensure new client signup still works.
   - Decide legacy `/join/:code`: keep a simple “This invite link is no longer active” page/redirect to signup for a grace period, or remove route. Do not silently claim it still works.
2. **Keep `client_invites` table/data initially.** Don’t drop it in the same migration; mark deprecated, stop reading/writing it in app flows, and schedule a later data drop/backup after confirming no live link is needed.
3. **Seeds:** update `server/src/database/seeds/devAccounts.seed.js` to stop creating `ClientInvite` demo rows (or remove their display impact), and add a company root + active rep/team invite fixture for manual testing. Update `testData.seed.js` if it references client invites. Keep demo accounts documented.
4. **Swagger/OpenAPI:** update `server/src/modules/user/user.swagger.yaml` and any openapi path for `/user/root/rep` / `/user/rep` if routes are removed or changed; add team endpoints docs if project convention expects them.

## 7. Test plan

### 7.1 API tests (Node test runner / existing route E2E suite)

Add/extend tests (likely new `server/tests/routes/providerTeam.e2e.test.js` and update existing files):

- **Invite creation**
  - company root and school root can invite an email; response has invite metadata and email queue called once; token stored hashed and not returned by list/get.
  - freelancer root gets `403` (no invite created, no email).
  - representative gets `403` on all team endpoints.
  - invalid email / empty list / oversize gets `422`.
  - duplicate pending invite handling is deterministic (upsert/resend or explicit `409`), active member gets `409 ALREADY_MEMBER`.
  - provider A root cannot access/revoke/regenerate provider B invite/member (ownership checks).
- **Join/accept**
  - valid token resolves provider public info + access level; expired/revoked/garbage tokens return `404`/`410`.
  - register creates `service_provider_rep` tied to `relatedId`/`relatedType`, permissions operations-only by default; finance invite gets `financial:access`.
  - invite accepted once; reused/revoked/expired token rejected.
  - email mismatch / existing client account / existing other-provider rep returns conflict without role mutation.
  - inactive same-provider rep can be reactivated with fresh permissions.
- **Access management**
  - owner toggles finance access on/off; `UserPermission` idempotent; owner cannot be modified; cross-provider forbidden.
  - remove member deactivates `UserRole`; their existing JWT is rejected by protected provider endpoints; login/refresh rejected; reactivation works via new invite.
- **Financial enforcement**
  - `/api/payouts/provider/summary|transactions|withdrawals`: operations rep `403`, finance rep `200`, owner `200`.
  - request/cancel withdrawal remains owner-only (`403` for finance rep unless product changes decision).
  - dashboard finance endpoint respects `financial:access`.
  - no finance data leaks through settings/dashboard endpoints to operations reps.
- **Legacy cleanup**
  - old `/api/clients/provider/*` returns 404/410 (or is removed); client signup works without `referralCode`; existing tests updated intentionally rather than weakened.
- **User repository fix**
  - team list filters `relatedType` + role and excludes passwords; add regression test where another role shares a numeric relatedId.

### 7.2 Browser E2E (Playwright, mocked APIs)

- Update `client/e2e/support/mocks.js` for `/api/team`, `/api/team/join/:token`, provider access/profile flags; remove/adjust `/api/clients/provider/*` mocks.
- Update existing tests asserting old Clients flow:
  - `provider-p0.spec.js` (“provider client invites are link creation…” → team invite email/access flow).
  - `provider-polish.spec.js` (client link/code/revoke confirmation → team pending invite/revoke/regenerate; client pagination → team/pending invite pagination).
  - `translations.spec.js` route list replaces `/dashboard/clients` with `/dashboard/team` (and maybe `/join/team/...`).
  - `provider-review` / `provider-orders-finance` / `provider-events-account` if they assert Finance visibility for reps. **Check these carefully**: add explicit role/type variants.
- Add new tests:
  - company root sees Team nav, opens Team, invites operations member and finance member, result dialog shows sent state + copy fallback.
  - `/dashboard/clients` redirects to `/dashboard/team`.
  - freelancer root does not see Team nav and direct `/dashboard/team` shows blocked state.
  - operations rep does not see Team or Finance nav; direct `/dashboard/finance` shows forbidden/redirect state; no finance API request fired.
  - finance-enabled rep sees Finance and can view summary/transactions; withdraw/payout controls remain hidden/owner-only.
  - owner toggles finance access; member row updates; remove member confirm names the person.
  - public join page resolves invite, handles expired/revoked, and renders account form with locked email.
  - 320px no horizontal scroll, dark/light theme, keyboard/focus/modal Escape, RTL i18n for new keys.
- Existing theme, accessibility, responsive suites must stay green; update mocks for profile access flags so provider pages don't break.

### 7.3 Verification commands before delivery

```bash
cd client && npm run i18n:check
cd client && npx eslint src
cd client && npm run build
cd client && npx playwright test --reporter=line --workers=2
cd server && node --check <changed server files>
cd server && npm run test:e2e   # verify script name in server/package.json
```

Then follow repository delivery policy: Conventional Commit, update `server/src/modules/changelog/changelog.json` before pushing to `main`, monitor `.github/workflows/deploy.yml` (`staging` + `deploy-droplet`), verify `https://germany-assist.com/` + `/health` + provider route, and name the guide section updated.

## 8. Implementation sequence (for the next agent)

### Phase 0 — Confirm decisions & baseline (small)
- Confirm open questions in §9; record chosen defaults in code comments/tests.
- Create branch/worktree; inventory all `/api/clients/provider` and `/dashboard/clients` references with `rg`.
- Check staging DB currently has `client_invites` seeded data; do not drop until flat.

### Phase 1 — Backend truth (largest, ship behind existing UI or feature-flag if needed)
1. Add `ProviderTeamInvite` model + migration + associations.
2. Add `UserRole.isActive` + migration; enforce in auth middleware/login/refresh/2FA and permission queries.
3. Build `providerTeam` service/routes/validators/controller (owner endpoints + public join + accept/register).
4. Add email template + email queue call; token hashing/rotation/expiry; org-type checks; ownership checks.
5. Add idempotent permission add/remove helper and finance-access invite bundle.
6. Enforce `financial:access` in payouts controller; audit other sensitive provider endpoints; block type downgrade with active team.
7. Remove/deprecate `POST /user/rep` and fix/replace `/user/root/rep`; remove/410 old `/clients/provider/*` endpoints.
8. Update/add API tests; run server tests.
   - **Phase 1 acceptance:** API contract complete; no way for a freelancer/rep to create team invites; operations rep gets 403 on finance APIs; finance rep gets read access; removed member tokens fail; invite email/accept flow works in automated tests.

### Phase 2 — Provider UI & join flow
1. Add provider access context/endpoint integration and nav/route gating (`canInviteTeam`, `canAccessFinance`, `isOwner`).
2. Build `Team.jsx` (members + invitations tabs, invite modal with access choice, confirmations/resends/revoke/remove/access toggle, blocked freelancer state).
3. Add `/dashboard/team` route and `/dashboard/clients` redirect; update topbar titles, sidebar nav filtering, Dashboard quick actions/cards, Finance page gating, Settings note alignment.
4. Add `TeamJoinPage` route `/join/team/:token`; remove client referral UI/handling from JoinPage/IndividualSignupPage.
5. Replace i18n keys in EN/DE/AR; update `providerDocs.js` Team section and provider guide keys; check admin docs.
6. Update mocks and browser E2E specs; add new tests. Run i18n check, eslint, build, Playwright.
   - **Phase 2 acceptance:** user-facing flow matches §2; no Clients UI remains; freelancer cannot access Team; rep cannot see Team/Finance unless granted finance; invite email copy/link flow works on staging.

### Phase 3 — Cleanup, docs, deploy
1. Update seeds/demo data; update openapi/swagger; check `readme.md` / `docs/spec-coverage.md` for stale client-invite references.
2. Add changelog entry before commit; push to `main`; watch deploy workflow `staging` and `deploy-droplet`; verify production `https://germany-assist.com/`, `/health`, `/dashboard/team`, `/join/team/:token` (test invite), and provider guide.
3. Verify with demo accounts: company root (`provider@germanyassist.dev`), rep (`provider.rep@germanyassist.dev`), and a freelancer account (create/use one) — confirm nav/API boundaries and finance UI for both plain and finance-enabled rep.
4. Report exact guide/section changed in delivery summary.

## 9. Decisions / open questions to confirm with product

These recommendations were implemented as the defaults for this delivery; they can still be revisited in a later iteration:

1. **Freelancer restrictions:** Confirm freelancers get **no** team invitation access at all (rather than read-only Team page). [Recommended: no Team nav/route; `403` server-side.]
2. **Finance access scope:** Does “finance access” mean view-only Finance page (balances, transactions, withdrawal history), or also request/cancel withdrawals and edit payout details? [Recommended phase 1: view-only `financial:access`; payout details + withdrawals stay owner-only; add `financial:manage` later if needed.]
3. **Existing client invite/referral feature:** Retire it completely from provider dashboard and APIs, or keep referral attribution elsewhere? [Recommended: remove from provider portal; legacy `/join/:code` becomes unavailable/redirect; keep DB table read-only until cleanup migration.]
4. **Existing accounts invited as staff:** What if staff already have a GA client account with that email? Current schema has one `UserRole` per user, so conversion would drop client identity/history. [Recommended phase 1: reject with clear `409`/support guidance; multi-role accounts are a separate project.]
5. **School signup:** Keep treating `school` as organisation type alongside `company`, and clarify company signup copy; or add a separate school signup choice? [Recommended: treat both company + school as organisation; optionally clarify signup copy now.]
6. **Invite email/expiry limits:** [Recommended: 7-day expiry, single-use hashed 32-byte token, rate limit create/resend, max pending invites per provider e.g. 20–50.]
7. **Bulk invites:** Keep single-email invite modal for simplicity, or support multiple emails with one access level? [Recommended: single recipient in phase 1; bulk later.]

## 10. File map (quick reference)

**Server**
- New: `server/src/database/models/providerTeamInvite.js`
- New: `server/src/modules/providerTeam/{team.routes.js,team.controller.js,team.services.js,team.validators.js,team.mapper.js}`
- New: email template in `server/src/services/email/templates/` (e.g. `providerTeamInviteEmail.js`)
- Update: `server/src/database/index.js`, `server/src/database/models/user_role.js`, `server/src/database/migrations/specMigrations.js`
- Update: `server/src/database/seeds/devAccounts.seed.js` (and `testData.seed.js` if referenced)
- Update: `server/src/utils/authorize.util.js`, `server/src/modules/auth/auth.service.js`, `server/src/modules/permission/permission.services.js`, `server/src/modules/permission/permission.controller.js` if needed
- Update: `server/src/modules/payouts/payout.controller.js`, `server/src/modules/providerSettings/providerSetting.controller.js`, `server/src/modules/serviceProvider/serviceProvider.controller.js`/services/validators
- Update: `server/src/modules/user/{user.routes.js,user.controller.js,user.services.js,user.repository.js}`, `server/src/routes/index.routes.js`, `server/src/openapi/openapi.yaml`, `server/src/modules/user/user.swagger.yaml`
- Update: `server/src/modules/clients/*` (remove/deprecate), `server/src/modules/changelog/changelog.json`
- Tests: `server/tests/routes/providerTeam.e2e.test.js` (new), update `coreFlows.e2e.test.js`, `portalReview.e2e.test.js`, `providerOrdersFinance.e2e.test.js`, controllers/factories as needed

**Client**
- New: `client/src/features/updatedDashboard/pages/Team.jsx`
- New: `client/src/pages/TeamJoinPage.jsx` (and API additions in `client/src/api/providerPortalApi.js` or new `client/src/api/providerTeamApi.js`)
- Update: `client/src/features/updatedDashboard/pages/Clients.jsx` (remove/replace), `Dashboard.jsx`, `Finance.jsx`, `Settings.jsx` (alignment), `Profile.jsx` (type-change error), `UpdatedDashboardTopbar.jsx`
- Update: `client/src/features/dashboard-shell/navConfig.js`, `client/src/config/routesConfig.js`
- Update: `client/src/contexts/AuthContext.jsx` / `ProfileContext.jsx` (or new access context)
- Update: `client/src/pages/JoinPage.jsx`, `client/src/features/auth/pages/IndividualSignupPage.jsx` (remove referral code), `client/src/contexts`/api auth if needed
- Update: `client/src/features/documentation/providerDocs.js`
- Update: `client/src/i18n/locales/{en,de,ar}/{provider,auth,public}.js` (and `client.js` if `client.simple.clients` is removed)
- Update: `client/e2e/support/mocks.js`, `client/e2e/provider-p0.spec.js`, `client/e2e/provider-polish.spec.js`, `client/e2e/translations.spec.js`, relevant provider review/finance specs; add new team/join E2E spec
