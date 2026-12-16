# Profile (`/dashboard/profile`) — UX/UI Audit & Rebuild Backlog

- **Date:** 2026-12-16
- **Reviewed deployment:** <https://germany-assist.com/dashboard/profile> at `main` revision `b2cd70e`
- **Scope:** `/dashboard/profile` for all five roles — `client`, `service_provider_root`, `service_provider_rep`, `admin`, `super_admin` — plus the shared profile primitives, profile-adjacent APIs and existing tests/docs that constrain it. Shell navigation outside the profile content (sidebar, topbar) is only in scope where it directly breaks profile UX (e.g. the shell `<h1>` and the client topbar stats).
- **Deliverable type:** Review + executable implementation backlog. Screenshots in [`docs/profile-ux-review/`](./profile-ux-review/) were captured from the live deployment before the rebuild.
- **Audience:** the implementing agent. Read section 0 first, then the role section you are assigned, then the matching work package in section 8.

## Implementation status — 2026-12-16

WP-01 through WP-06 and WP-08 are implemented for all five roles. WP-07 (client/admin self-service editing APIs and email change) remains deferred as recommended by the open product decisions: clients and admins keep an actionable read-only path instead of fake edit controls.

| Work package | Status | What shipped |
| --- | --- | --- |
| WP-01 | Implemented | Shared `features/profile/profileUi.jsx` primitives (`ProfileSection`, `ProfileIdentityCard`, `ProfileFieldList/Field`, `ProfilePhotoButton`), 11px badges, field-level error semantics in `clientUi.Field`, shell route label changed from `<h1>` to `<p>` so each profile owns one content `<h1>` |
| WP-02 | Implemented | Admin/super_admin profile rebuilt with credentials sheet cards, 96px avatar, accessible `Change profile photo` input, localized role, formatted DOB, verification/identity badges, loading/error/empty states, read-only note; admin guide section added under Start here |
| WP-03 | Implemented | Client profile rebuilt as account hub: compact identity, relocation profile from `/user/onboarding`, identity verification card from `/verification-requests/client/profile`, account & security with real password change via `/auth/changePassword`, actionable support link to `/dashboard/report`; Useful links, Saved services preview, Refresh and duplicate rows removed; old-password validator relaxed to presence only while the new-password policy stays enforced |
| WP-04 | Implemented | Provider/root/rep profile rebuilt with shared Tailwind primitives: compact identity with verification link, copyable public URL, owner/rep chip, read-only rep notice, truth-filtered categories, badges with lucide icons and Verification Centre links, setup progress card instead of dead checklist; gradient cover, Services tab, Trust & safety and emoji removed; `/auth/profile` now includes UserProfile contact fields; public provider endpoint omits `legalName`; verification profile attaches resolved `categoryLabel` and tolerates stale ids |
| WP-05 | Implemented | Provider edit modal v2: viewport-constrained dialog with sticky footer, sectioned form, 680px width, field-level validation and first-invalid focus, bio counter, shared `TimezoneSelect`, photo preview/validation, dirty discard confirmation, disabled saving state |
| WP-06 | Implemented | Provider truthfulness/privacy fixes: stale category rows suppressed, `categoryLabel` resolution server-side, public `legalName` removed, UserProfile included in `/auth/profile`, legacy password compatibility, server e2e coverage in `portalReview.e2e.test.js` |
| WP-07 | Deferred | Decision defaults from section 10 applied: no client/admin self-edit or email-change endpoints; read-only account details with honest support/Settings paths. No dead edit buttons shipped |
| WP-08 | Implemented | Provider/admin guide copy updated in EN/DE/AR, i18n EN/DE/AR parity checked, new `profile.spec.js` across five roles plus updated admin/provider specs, changelog entry added |

---

## 0. Instructions for the implementing agent (read first)

### 0.1 The one-sentence diagnosis

`/dashboard/profile` is **three unrelated pages that happen to share a URL** — a read-only client identity page, a dense provider business-profile page with a legacy inline-style UI, and an off-brand legacy admin card — and none of them currently matches the Germany Assist design system or gives users a clear, honest way to manage their own account.

### 0.2 Mandatory reading & repo rules

Load these skills before planning or editing:

1. `frontend-design` — aesthetic direction (AGENTS.md requires it for any `client/` UI change).
2. `site-design` — Germany Assist tokens, routes, light/dark, RTL, accessibility and page patterns.
3. `changelog` — **before pushing to `main`**; add the release entry to `server/src/modules/changelog/changelog.json` or CI blocks the deploy.
4. `deployment` — only if you need the live test accounts / deploy commands.

Hard rules that apply to every work package below:

- **Stack:** React 19 + Vite, Tailwind v3 utilities mapped to CSS variables in `client/src/theme-tokens.css`. Never hard-code a hex value; use `ink-*`, `paper-*`, `white`, `brand-*`, `solid`/`on-solid`, and semantic families. No gradients, no coloured shadows, no glassmorphism, no 2px hover lifts.
- **No new store / no second fetch layer:** use `ProfileContext` (`useProfile`) and `client/src/api/*`. Public APIs go in `client/src/api/authService.js`, `client/src/api/profile.js` or `client/src/api/clientUserApis.js` — do not import `providerPortalApi` into client pages.
- **One `<h1>` per page.** The client/admin shell (`client/src/pages/DashboardPage.jsx:154`) currently renders the route label as an `<h1>`; the profile rebuild must leave exactly one content `<h1>` (see WP-01).
- **Targets:** all buttons, chips, tabs, icon buttons and standalone text actions must be ≥ 44px tall (`min-h-11`), visible `focus-visible` ring, aria-label on icon-only buttons, decorative icons `aria-hidden`.
- **Copy:** sentence case; no ALL-CAPS field labels on every field; one label per block; truthful to backend data (no fake edit buttons, no invented states).
- **i18n:** every new/changed string needs EN, DE and AR in `client/src/i18n/locales/{en,de,ar}/`. Run `npm run i18n:check --prefix client`. The existing translation spec visits `/dashboard/profile` for client/provider/admin/super_admin in DE and AR (`client/e2e/translations.spec.js`).
- **Documentation is part of the feature:** update the in-app manual owned by the workflow:
  - Provider: `client/src/features/documentation/providerDocs.js` section `profile` ("Complete your profile") + `provider.docs.profile.*` keys in EN/DE/AR.
  - Admin: there is **no** Profile section in `client/src/features/documentation/adminDocs.js` today — add one (see WP-07).
  - Client: no guide exists; no doc update required beyond i18n.
- **Tests:** E2E specs assert the current profile DOM heavily. Section 9 lists every test you must keep green or intentionally update in the same commit.
- **Reviewed revision & worktree caveat:** every line reference and finding here describes `main` at `b2cd70e` (the deployed site). The worktree may contain concurrent uncommitted changes from other sessions (and an untracked `dump.rdb`); do not fold unrelated work into profile commits, and re-read files before editing if the line numbers do not line up.
- **Delivery:** verify → commit (Conventional Commit) → push `main` → watch `gh run list --branch main` until `staging` and `deploy-droplet` are green → verify production → update changelog entry with deployed short SHA → push again.

### 0.3 Recommended execution order

| Order | Work package | Why first |
| --- | --- | --- |
| 1 | **WP-01** — shared profile primitives, tokens, single-h1 fix | Everything else builds on it; removes 3 design languages |
| 2 | **WP-02** — admin profile rebuild | Smallest, isolated, removes the worst legacy screen |
| 3 | **WP-03** — client profile rebuild (no backend changes) | Biggest dead-end UX fix while staying within existing APIs |
| 4 | **WP-04 / WP-05** — provider profile rebuild + edit-modal v2 | Largest surface; keep existing card headings for test compatibility |
| 5 | **WP-06** — provider copy/badges/categories/services fixes + backend privacy fixes | Truthfulness bugs found live (F-05, F-06, F-07) |
| 6 | **WP-07** — Phase B backend self-service editing (only if product approves) | Needs server + tests; do not ship fake edit affordances before it |
| 7 | **WP-08** — docs, changelog, full QA matrix | Required before push |

WP-01–WP-06 are pure UI/API-consumer changes and can ship together. WP-07 is a product decision (see section 11) and must not block WP-01–WP-06.

---

## 1. Executive summary

### 1.1 What the page is today

| Role | Component | Route entry | Visual system | Live impression |
| --- | --- | --- | --- | --- |
| `client` | `client/src/features/Dashboard/tabs/client/ClientProfile.jsx` | `routesConfig.js:499-503` | Tailwind + `clientUi` primitives | Cleanest of the three, but **read-only dead end**: only the photo can change; 2 redundant cards duplicate the sidebar; shows “Account type: Not provided”; 3 `<h1>`s |
| `service_provider_root` | `client/src/features/updatedDashboard/pages/Profile.jsx` | `routesConfig.js:639-642` | Inline styles + `updatedDashboard/ui.jsx` legacy kit (`.ga-card`, `.ga-btn`, `.ga-tab`) | Dense business profile at 10–12.5px text; empty gradient cover; duplicate facts; Services tab lists non-public draft/archived/rejected listings; Edit modal overflows the viewport |
| `service_provider_rep` | same component | same route | same | Same page with **no Edit action and no explanation**, while private legal fields and a checklist the rep cannot act on remain visible |
| `admin` / `super_admin` | `client/src/features/Dashboard/tabs/admin/AdminProfile.jsx` | `routesConfig.js:436-440` | Legacy raw Tailwind + `gray-*`, `shadow-2xl` | Giant 192–256px avatar, emoji ✏️ upload button, raw `admin` role, raw ISO DOB (`1990-01-01T00:00:00.000Z`), disabled-looking inputs, blank render when profile is missing, no page header |

### 1.2 Top 10 problems (all verified live or from code at `b2cd70e`)

1. **Client profile is a dead end.** `ClientProfile.jsx` shows name, email, DOB and role read-only, tells the user “Profile details are managed by Germany Assist support. Contact support if something is incorrect.” (`client.profile.managedBySupport`) with **no link or contact action**, and the client sidebar has no settings/security page. Only the avatar is editable.
2. **`Account type: Not provided` on every client profile.** `ClientProfile.jsx:311-316` maps `profile.relatedType` (null for clients) through `roleLabel`; it should show the role or be removed.
3. **“Category” ghost row for providers.** `Profile.jsx:348-364` joins approved verification requests (`relatedId`) against `useMeta().categories` (hash-encoded ids). On the live demo provider, five approval rows render and the unmatched one displays the bare fallback label `Category`. Data cannot be trusted in that card until the join/fallback is fixed.
4. **Provider “Services” tab lies about what is public.** Copy says “Public listings on your profile” (`provider.profile.servicesHint`) but the tab lists all 15 services including `Draft`, `Archived`, `Rejected` and `Under review`. It duplicates `/dashboard/services` with no thumbnails, prices, ratings, filters, pagination, or actions other than a tiny “View” link.
5. **Admin profile is visually and semantically off-system.** `AdminProfile.jsx` uses `text-gray-*`/`bg-gray-50`, `shadow-2xl`, `hover:scale-105`, a 192–256px avatar, emoji ✏️ as an icon, raw role (`admin`/`super_admin`), raw ISO DOB, `N/A` fallback, and returns `null` while the profile is absent (blank page, no loading/error/retry). The hidden file input (`className="hidden"`) sits inside a `<label>` with no focusable control → keyboard users cannot change the admin photo.
6. **Typography and targets are below the product floor on the provider page.** Live measurements at 1440px: 14 visible leaf texts under 12px (10px uppercase field labels, 10.5px badges, 11.5px hints); header actions are 39px tall, tabs 31px, service-row “View” actions are ~11px text with 5px vertical padding. Design floor is body 13–15px and 44px controls.
7. **Provider page repeats itself 3–4 times and carries filler.** `Verified` and provider type appear in the header badges, the About card, the completeness list and the categories card; “Trust & safety” is a static two-line marketing card with no account action; the 128px gradient cover is a blank placeholder (and a gradient on a brand surface); `Profile completeness` is a binary list with no count, no explanation and no links to fix missing items.
8. **Provider Rep experience is unexplained and role-unsafe.** `canManageProfile = profile?.role === "service_provider_root"` hides Edit profile, but the rep still sees the same private legal details, completeness checklist and “Two-factor/account” style hints with no read-only notice or path forward. Screenshot: `docs/profile-ux-review/provider-rep-light-desktop.png`.
9. **Provider edit modal is a 13-field vertical wall that clips its own footer.** At 1440×1000 the Save/Cancel row is below the viewport; validation shows one generic `ErrorBox` at the top instead of field errors; bio has `maxLength={600}` but no counter; timezone is a free-text input while Settings uses a select; closing discards changes silently. Screenshot: `docs/profile-ux-review/provider-edit-modal.png`.
10. **Three different page headers, states and shells.** Document title is only `Profile · Germany Assist` for all roles; client has 3 `<h1>`s, admin's content has no `<h1>` (the shell topbar owns the only one), provider has one; loading is spinner (provider) vs generic skeletons (client) vs nothing (admin); Refresh exists only on client; provider has `Profile updated.` snack, admin has inline notice, client has inline notice.

### 1.3 Design verdict

The page should not be “three cards of fields”. Germany Assist is a relocation marketplace where **verification and trust are the product**, so the Profile page should read like a **credential sheet / verified dossier**: one compact identity block with a single verification seal as the memorable moment, hairline-divided factual sections, quiet mono metadata, and a clear separation between what is **public**, what is **private business/legal**, and what is **account & security**. Keep the existing green tokens; remove decorative chrome (cover gradient, huge shadows, oversized avatar, emoji); make every incomplete state the only place that asks for an action. Full direction in section 6.

---

## 2. Evidence & scope

### 2.1 Method

- Signed in on the live deployment as the seeded demo accounts (see `server/src/database/seeds/devAccounts.seed.js`):
  - `client@germanyassist.dev` (`client`)
  - `provider@germanyassist.dev` (`service_provider_root`)
  - `provider.rep@germanyassist.dev` (`service_provider_rep`)
  - `admin@germanyassist.dev` (`admin`)
  - `druid@germanyassist.dev` (`super_admin`)
- Captured full-page screenshots at 1440×1000 (light and dark) and 390×844 (light) after authenticating through `POST /api/auth/login` in Playwright. No horizontal scroll at 390px for any role (`scrollWidth === clientWidth === 390`); the test suite already enforces 320px via `expectNoHorizontalScroll` and we expect the rebuild to keep that.
- Ran DOM measurements on the live pages: `<h1>` list, leaf text under 12px, interactive targets under 44px, tab ARIA roles, image alts.
- Read current source at `b2cd70e`: components, shared UI kits, API clients, server routes/validators/models/seeds, i18n dictionaries, Playwright specs, provider/admin docs.

### 2.2 Live screenshot index (`docs/profile-ux-review/`)

| File | What it proves |
| --- | --- |
| `client-light-desktop.png` | Client page: clean but read-only; “Account type: Not provided”; Useful links duplicates sidebar; saved services preview |
| `client-dark-desktop.png` | Client dark mode is readable; card/surface tokens work |
| `client-light-mobile.png` | Client page is ~2,000px tall; Account type row visible; Useful links stacked |
| `provider-root-light-desktop.png` | Provider root: gradient cover, dense 10–12.5px cards, badges empty-state contradiction, “Category” ghost row, Trust & safety card |
| `provider-root-dark-desktop.png` | Provider dark mode: cards use off-white `paper` surface, not `white`; low-contrast micro text persists |
| `provider-root-light-mobile.png` | Mobile: cover takes ~200px; three header buttons wrap to three rows; single column |
| `provider-rep-light-desktop.png` | Rep sees the same page with no Edit action and no explanation |
| `provider-services-tab.png` | Services tab lists Draft/Archived/Rejected/Under review under “Public listings on your profile” |
| `provider-edit-modal.png` | Edit modal cut off at 1440×1000; footer off-screen; single-column wall |
| `admin-light-desktop.png` | Admin legacy card: giant avatar, emoji pencil, disabled-looking fields, raw ISO DOB |
| `admin-dark-desktop.png` | Admin dark mode: off-system gray surfaces + heavy shadow |
| `admin-light-mobile.png` | Admin mobile: 192px avatar dominates, raw role/DOB |

### 2.3 Out of scope (but noted)

- Sidebar/topbar layout beyond the `<h1>` shell fix and existing link targets.
- The client topbar KPI strip (Refunds & credit / Active orders / Total spent) is rendered by `DashboardPage.jsx`, not `ClientProfile.jsx`; it is mentioned only as shell context.
- Public provider profile `/service-provider/:id` is only referenced for consistency (shared copy/labels) — do not redesign it here.
- New features not backed by an API must not be rendered as clickable affordances. Phase B backend gaps are listed in section 7.

---

## 3. Current experience map

| Role | URL | Component | Shell | Data fetched |
| --- | --- | --- | --- | --- |
| Client | `/dashboard/profile` | `ClientProfile.jsx` | `DashboardPage.jsx` + `DashboardSidebar.jsx` | `useProfile()` → `GET /api/auth/profile`; `POST /api/user/profile/image`; `POST /api/auth/resendVerificationEmail` |
| Provider root | `/dashboard/profile` | `updatedDashboard/pages/Profile.jsx` | `UpdatedDashboardLayout.jsx` + `UpdatedDashboardTopbar.jsx` | `GET /api/serviceProvider/me/profile`, `GET /api/settings/provider`, `GET /api/service/provider/services?limit=100&page=1`, `GET /api/serviceProvider/me/badges`, `GET /api/verification-requests/provider/profile`; `PUT /api/serviceProvider` (multipart `profileImage`) |
| Provider rep | `/dashboard/profile` | same | same (sidebar hides Team/Finance by flags) | same GETs; **no save action in UI** (server `updateServiceProvider` also rejects reps: `["service_provider_root", "super_admin"]`, `serviceProvider.controller.js:82-94`) |
| Admin / super_admin | `/dashboard/profile` | `tabs/admin/AdminProfile.jsx` | `DashboardPage.jsx` + `DashboardSidebar.jsx` | `useProfile()`; `POST /api/user/profile/image` |

### 3.1 Shared UI kits currently in play

- **Client/Admin kit** — `client/src/features/Dashboard/clientUi.jsx`: Tailwind utilities + theme tokens; `PageHeader` renders `<h1>`; `Card` is `rounded-2xl border-paper-line bg-white`; `Badge` uses `font-mono text-[9.5px] uppercase` (too small — see F-09); `Button` is `min-h-11 rounded-full`; `Field`/`Input`/`Select`/`Textarea` exist and are used by onboarding; `LoadingState`, `ErrorState`, `EmptyState`, `InlineNotice`.
- **Provider kit** — `client/src/features/updatedDashboard/ui.jsx`: inline style objects referencing `C` tokens + classes in `index.css` (`.ga-card`, `.ga-btn`, `.ga-tab`, `.ga-input`). `.ga-card` uses `rgb(var(--paper))` (off-white in light) and 12px radius; `.ga-btn` is 12.5px with desktop min-height 38px; `.ga-tab` is 11.5px with 6px/12px padding. This is why provider and client pages do not look like the same product.

---

## 4. Findings register

Severity: **P0** = breaks trust/truthfulness or blocks a core user job; **P1** = major UX/accessibility/brand gap; **P2** = polish/consistency/hygiene.

| ID | Sev | Finding | Evidence |
| --- | --- | --- | --- |
| F-01 | P0 | **Client profile has no way to manage account details or security.** Only the photo is editable; no edit/request path for name, DOB, email, phone, language, password; copy tells users to contact support with no link. Client has no settings route. | `ClientProfile.jsx:160-414`; i18n `client.profile.managedBySupport` (`en/client.js:313-314`); `routesConfig.js:460-534`; live `client-light-desktop.png` |
| F-02 | P0 | **Client “Account type” always shows “Not provided”.** Uses `profile.relatedType` (null for clients) instead of role. | `ClientProfile.jsx:311-316`; live screenshot ACCOUNT TYPE = Not provided; `/auth/profile` `userMapper.sanitizeUser` returns `relatedType` from `UserRole.relatedType` (null for clients) |
| F-03 | P0 | **Heading semantics broken.** Client live page has three `<h1>`s: shell topbar “Profile” (`DashboardPage.jsx:154`), PageHeader “Your profile” (`clientUi.jsx:76`), card name “Max Mustermann” (`ClientProfile.jsx:249`). Admin content has no `<h1>` (name is `<h2>`, “Profile Details” is `<h3>`; only shell topbar is `<h1>`). Provider is correct (one `<h1>` “My Profile”). | Live DOM measurements (`h1s`: client `["Profile","Your profile","Max Mustermann"]`, provider `["My Profile"]`, admin content none); `AdminProfile.jsx:91,108`; `clientUi.jsx:76`; `DashboardPage.jsx:154` |
| F-04 | P0 | **Admin profile is legacy, off-brand and inaccessible.** Huge 192–256px circular avatar, `shadow-2xl`, hover scale, emoji ✏️ upload label, raw `profile.role` string, raw ISO DOB (`1990-01-01T00:00:00.000Z`), `N/A` fallback, read-only fields styled as input boxes, `if (!profile) return null`, hidden display:none file input inside a label (not keyboard reachable), no page header/heading. | `AdminProfile.jsx:50-155`; live `admin-*.png` |
| F-05 | P0 | **Provider shows a bogus “Category” row.** Approved verification requests are joined to `useMeta().categories` by id; one live row does not resolve and falls back to the literal label “Category”. Duplicate/unmatched rows are not deduped or hidden. | `Profile.jsx:348-364`; `provider.profile.unknownCategory` (`en/provider.js:1340`); live DOM has a leaf “Category”; `provider-root-light-desktop.png` |
| F-06 | P0 | **Provider Services tab mislabels non-public services as public.** Header says “Public listings on your profile”, count is `services.length` (all 15 including Draft/Archived/Rejected/Under review), and it duplicates `/dashboard/services` with a worse list and a single request capped at `limit: 100`. | `Profile.jsx:114, 542-553, 948-1034`; i18n `provider.profile.servicesHint` (`en/provider.js:758`); live `provider-services-tab.png` |
| F-07 | P0 | **Provider badges empty state contradicts verified state.** A verified provider sees “No badges yet — complete verification to earn qualification badges” with no link; badges are credential-derived (qualification) or performance-derived and need explanation. | `Profile.jsx:748-754`; i18n `provider.dashboard.noBadges`; `server/src/services/badge.service.js:8-86`; live screenshot |
| F-08 | P1 | **Provider edit modal is unusable beyond the fold.** 13 fields in one narrow column; footer actions clipped at 1440×1000; single top `ErrorBox` for all validation; no bio counter (600 max); free-text timezone vs Settings select; silent discard on close; no field-level errors/aria-invalid. | `Profile.jsx:1036-1328`; live `provider-edit-modal.png` |
| F-09 | P1 | **Design-system drift: provider uses old inline kit.** `.ga-card` surface `--paper` (not `--white`) + 12px radius; tiny type (10px uppercase labels on every field, 10.5px badges, 11.5px hints — 14 leaf texts under 12px live); 39px header buttons, 31px tabs, ~28px row “View” links; `clientUi` Badge is 9.5px. Violates site-design type scale and 44px targets. | `updatedDashboard/ui.jsx:15-29, 201-241, 340-369, 450-474`; `index.css:367-490`; live DOM measurements; `clientUi.jsx:129-141` |
| F-10 | P1 | **Provider page says the same things 3–4× and carries filler.** Verified + provider type in header badges, About card, completeness, categories; static “Trust & safety” card has no action; completeness is binary with no count or fix links; account email verification and business identity verification are conflated. | `Profile.jsx:402-540, 565-640, 706-732, 850-945`; live screenshot |
| F-11 | P1 | **Provider Rep has no read-only explanation and sees owner-only areas.** Edit is hidden, but private business/legal details, completeness and badge cards remain with no path forward. Server also rejects rep updates (`service_provider_root`/`super_admin` only) — the UI must explain that honestly. | `Profile.jsx:369, 391-396`; `serviceProvider.controller.js:82-94`; live `provider-rep-light-desktop.png` |
| F-12 | P1 | **Provider identity is confusing.** Sidebar/topbar show personal user “Lena Schneider”, the page is company “Berlin Relocation Experts” under title “My Profile”; no link to personal account/security settings (login email, password, 2FA, language, notifications live in Settings). | Live screenshots; `UpdatedDashboardTopbar.jsx` / `DashboardSidebar.jsx` header; `Profile.jsx:374-377`; `Settings.jsx:344-486` |
| F-13 | P1 | **Provider cover banner is an empty gradient placeholder.** 128px tall `linear-gradient(...)`, no content/action, eats ~200px on mobile; gradients are not allowed on brand surfaces. | `Profile.jsx:402-409`; `provider-root-light-mobile.png` |
| F-14 | P1 | **Provider tabs are not real tabs and not linked to the URL.** Plain buttons with `aria-pressed`, no `role=tablist/tab/aria-selected`; “Services” state resets on refresh, cannot be shared. If Services tab is removed (recommended), this disappears; otherwise implement ARIA tabs or URL param. | `updatedDashboard/ui.jsx:450-474`; `Profile.jsx:83, 542-553` |
| F-15 | P1 | **Client page duplicates navigation and content.** “Useful links” repeats orders/favorites/disputes/browse from sidebar/header; “Saved services (9)” preview duplicates `/dashboard/favorite`; Refresh button is low value and inconsistent with provider (whose E2E asserts no Refresh); account details repeat header badges; client has richer data available (onboarding answers, identity verification) that is not surfaced. | `ClientProfile.jsx:162-175, 299-414`; `clientUserApis.js:54-66`; `provider-portal.spec.js:~489` asserts no Refresh |
| F-16 | P1 | **Admin avatar image URL handling differs from client.** Admin strips query string (`String(url).split("?")[0]`) while client does not; signed media URLs could break. Unify into one upload helper. | `AdminProfile.jsx:31-38`; `ClientProfile.jsx:69-72` |
| F-17 | P1 | **Async states inconsistent.** Provider full-page spinner (`Loading`) vs client generic skeleton rows (`LoadingState rows=3`) vs admin literal `null`. Provider `Promise.allSettled` silently converts failed badges/verification/services calls into empty states (“No badges yet” can mean request failed). | `Profile.jsx:96-170, 306, 308-334`; `ClientProfile.jsx:106-153`; `AdminProfile.jsx:50` |
| F-18 | P1 | **Clients cannot update their own details because no API exists.** `/auth/profile` is GET-only; `/api/user` has no `PATCH/PUT /me`; email change flow absent; `getUserProfile` repository does not include `UserProfile` even though `userMapper` reads `user.UserProfile?.phoneNumber` (phone/nationality/city never reach the client profile). Admin self-edit API also absent. | `server/src/modules/user/user.routes.js:35-52`; `user.repository.js:153-191`; `user.mapper.js:68-90`; `auth.routes.js:39-62` |
| F-19 | P1 | **Change-password API validates the *old* password with the full complexity rule** (title: min 8, upper, lower, digit, special) — a user whose legacy password is weaker could be locked out of changing it. Reused by next client security section; fix validator to only check presence for `password` and full policy for `newPassword`. | `server/src/modules/auth/auth.validators.js:20-51` |
| F-20 | P2 | **Cold load fires a 401 on `/api/auth/profile` for every role** (observed on every reload in live measurement), leaving a console error and an extra request. Likely an AuthContext/ProfileContext hydration race — verify separately before changing; do not mask real 401s. | Live measurement `consoleErrorsOnReload` for all 4 tested roles |
| F-21 | P2 | **Provider timezone edited in two places with different controls.** Profile modal free-text input (hint says it is the same timezone as Settings) vs `Settings` `<select>` with six curated options; tests exercise both. Reuse `TimezoneSelect` (`client/src/features/events/TimezoneSelect.jsx`) and keep hints truthful. | `Profile.jsx:1283-1298`; `Settings.jsx:96-103`; `provider-events-account.spec.js` timezone tests |
| F-22 | P2 | **Business email field label is ambiguous in “Business email”** — the hint does explain it's separate from login email; keep the explanation and consider showing the login email next to it in the Profile “Account” note so users can tell them apart at a glance. | `Profile.jsx:1156-1172`; i18n `provider.profile.businessEmailHint` |
| F-23 | P2 | **Decorative emoji:** admin ✏️ icon; provider badge icons `icon || "🏅"` from server (`badge.service.js` uses emoji icons). Replace UI-backing emoji with `lucide-react` icons (`Camera`, `Award`, `BadgeCheck`) mapped by kind. | `AdminProfile.jsx:87`; `Profile.jsx:781`; `badge.service.js:11-86` |
| F-24 | P2 | **Public API exposes `legalName`** in public provider attributes (`getServiceProviderById` `publicAttributes`) although the Profile page states legal entity fields are private/not shown publicly. Remove `legalName` from public attributes or document why it is public; the public UI does not render it. | `serviceProvider.services.js:551-564`; `Profile.jsx:643-648`; `providerDocs` s2 says legal entity is private |
| F-25 | P2 | **Document title is only “Profile · Germany Assist”** for all roles (shell route title). Acceptable per `ux-transition.spec.js` expectation (`/Profile · Germany Assist/`), but if the page title changes keep that spec in mind. | `client/e2e/ux-transition.spec.js:9-13` |

---

## 5. Per-user-type review

Each subsection follows the same shape: **Verified today** → **Improvements** → **Additions** → **Removals** → **Target layout sketch**. All items carry finding/work-package IDs so they can be scheduled.

### 5.1 Client (`role === "client"`)

**Verified today (`client-light-desktop.png`, `client-light-mobile.png`, DOM measurement):**

- Page header `Your profile` + description “These are the account details Germany Assist uses for your orders and messages.” + `Refresh` button.
- Identity card: circular photo (96px) + `Change photo` button (44px, works) + hint “JPEG, PNG or WebP, up to 5 MB.”; name in bold (`<h1>` — bug), email with mail icon, pills `CLIENT` and `EMAIL VERIFIED`.
- `Account details` card: First name, Last name, Email address, Date of birth (“01 Jan 1990”), Account type (“Not provided”), Email verification (“Verified”).
- `Saved services (9)` card with 4 favorite rows (title + 1-line description) and `Manage` link to `/dashboard/favorite`.
- `Useful links` card with 4 link tiles: Your orders, Saved services, Dispute centre, Browse services.
- Footer note with check icon: “Profile details are managed by Germany Assist support. Contact support if something is incorrect.” — no link.
- Live page has 3 `<h1>`; no tabs; no horizontal scroll at 390px; dark mode readable; mobile height ~2,000px.
- Unverified state (code): amber strip with `Resend verification email`, inline notice status/error. Photo upload errors are inline `role="alert"` with `#profile-photo`. These work and must stay.
- Data available but not used: `GET /api/user/onboarding` (background, objective, readiness, germanLevel, englishLevel, city, nationality, countryOfResidence, completedAt), `GET /api/verification-requests/client/profile` (identity verification request status), `PUT /api/auth/changePassword` (all authenticated users), `profile.createdAt`.

**Improvements**

| ID | Change | Notes / acceptance |
| --- | --- | --- |
| C-I1 | Fix heading hierarchy: shell route label becomes non-heading; `PageHeader` is the only `<h1>`; name is `<h2>`. | WP-01; e2e `client-dashboard.spec.js` still finds heading `/your profile/i`. |
| C-I2 | Remove `Account type` row or display `roleLabel(profile.role, t)` = “Client”. | Fix F-02; do not show “Not provided” for role. |
| C-I3 | Replace read-only dead end with an actionable support/change path. Until Phase B edit API ships: read-only note “Need to change your legal details? Contact support.” linking to `/dashboard/report` (existing client route) and keep fields clearly read-only (hairline `<dl>`, not fake inputs). | Fix F-01 without inventing an edit endpoint; if WP-07 ships, replace with `Edit details`. |
| C-I4 | Compact identity block: 88px avatar, name/email/role/email-verified badge once; keep `#profile-photo` input id and `Change photo` (44px) so `client-dashboard.spec.js` passes; keep success text key `client.profile.uploadSuccess`. | Live `client-dark` already looks correct — preserve tokens. |
| C-I5 | Remove the `Email verification` detail row (duplicated by badge + prompt). Keep amber verification banner with working resend button and inline notices. | Reduces 3× repetition to 2 (badge + actionable banner only when unverified). |
| C-I6 | Replace `Refresh` header button with none; load skeleton matches layout; error state keeps `Retry` (`ErrorState`). | Consistent with provider (no refresh). |
| C-I7 | Replace generic 3-row skeleton with a profile-shaped skeleton (identity block + two cards) on `aria-busy`. | F-17. |
| C-I8 | Show `Member since {date}` from `profile.createdAt` in details (real field, formatted with `formatDate`). | Optional, low effort. |

**Additions (all backed by existing APIs — WP-03)**

| ID | Addition | API / source | Notes |
| --- | --- | --- | --- |
| C-A1 | **Relocation profile card**: background, goal/objective, readiness, German level, English level, destination city (and nationality/country of residence if returned) + `Edit answers → /onboarding`. Empty state invites completion. | `fetchOnboarding()` `GET /api/user/onboarding`; answers are editable at `/onboarding` (`clientUserApis.js:54-61`, `OnboardingPage.jsx` “Answers stay editable.”) | Uses existing onboarding labels/option maps; add EN/DE/AR keys for the card title/labels/action only if not reusable. |
| C-A2 | **Identity verification card**: status derived from `fetchClientVerification()` (`approved` / `pending` / `rejected` / `adminRequest` / none) + link `Open Verification Centre → /dashboard/verification`. Reuse status label keys (`client.verification.status.*`). | `fetchClientVerification()` `GET /api/verification-requests/client/profile` | Do not reimplement upload flow; link to existing page. Handle API failure with honest unavailable note, not “Not started”. |
| C-A3 | **Account & security card**: login email (read-only, mono/masked? full is fine — client's own email), email verification status + resend button (existing), and a compact change-password form (current password, new password, confirm) using `PUT /api/auth/changePassword` (add `changePassword` to `client/src/api/authService.js`; keep `providerPortalApi.changePassword` re-export if used by Settings). Inline `role=status`/`role=alert`, disable while saving, show password requirements once. | `auth.routes.js:56-62`; `auth.validators.js:20-51` | Fix F-19 validator on server in same WP (old password only non-empty; new password keeps complexity) + API test. |
| C-A4 | **Support link** near read-only note (`/dashboard/report`, existing route) — not a mailto unless support address is configured. | `routesConfig.js:529-533` | No invented email. |

**Removals**

| ID | Remove | Why |
| --- | --- | --- |
| C-R1 | `Useful links` card (4 tiles) | Duplicates sidebar (Orders, Favorite, Disputes) and header (Browse services); violates “say it once”. |
| C-R2 | `Saved services` preview card | Duplicates `/dashboard/favorite`; sidebar already links it. (If product wants personalization here, keep only a single-line link `Saved services · 9 →` in the identity card — default: remove.) |
| C-R3 | Header `Refresh` button | Low value; errors already have Retry. |
| C-R4 | `Account type` row (or fix per C-I2) and duplicate `Email verification` row | Empty/duplicate data. |
| C-R5 | Card name `<h1>` | Duplicate page heading. |
| C-R6 | Dead-end footer sentence “Profile details are managed by … support. Contact support…” as plain text | Replace with actionable support link (C-I3) or remove once self-service exists. |
| C-R7 | Unused i18n keys after rewrite (`client.profile.usefulLinks*`, `client.profile.savedServicesCount`, `client.profile.nothingSaved*`, `client.profile.managedBySupport` if superseded, `accountType` if removed) | Tidy dictionaries while keeping `i18n:check` green. |

**Target layout sketch (client, desktop ≥lg):**

```
Your profile (h1) — one-line description
┌───────────────────────────────────────────────────────────────────────┐
│ (avatar 88)  Max Mustermann (h2)                    [Change photo]    │
│              client@germanyassist.dev   [Client] [Email verified]     │
└───────────────────────────────────────────────────────────────────────┘
┌ main column (1.6fr)                         ┐ ┌ aside (1fr) ──────────┐
│ Relocation profile                          │ │ Identity verification │
│ Background · Goal · Readiness               │ │ Status + link →       │
│ German · English · Destination city         │ │ /dashboard/verification│
│ [Edit answers → /onboarding]                │ └────────────────────────┘
├─────────────────────────────────────────────┤ ┌ Account & security ───┐
│ Account details (dl, read-only)             │ │ Login email            │
│ First name · Last name · Email · DOB        │ │ Email status + resend  │
│ Member since                                │ │ Change password form   │
│ Need to fix your legal details? Contact    │ └────────────────────────┘
│ support → /dashboard/report                 │
└─────────────────────────────────────────────┘
```

Mobile: identity block stacks (avatar + change photo, then name/email/badges), single column order = Identity verification → Account & security → Relocation profile → Account details (or identity → relocation → security → details; pick one and keep DOM order = visual order).

---

### 5.2 Provider root (`role === "service_provider_root"`)

**Verified today (`provider-root-light-desktop.png`, `…-dark…`, `…-mobile…`, `provider-edit-modal.png`, `provider-services-tab.png`):**

- Header: `My Profile` (one h1), subtitle “Manage your public profile and private business details. Clients see your name, bio, badges and services.”, actions `View public profile` (link), `Share profile`, `Edit profile` (green primary). Live measured heights 39px desktop.
- Identity card: 128px empty gray-green gradient band; 92px rounded-square avatar overlapping with 4px `paper` border; name 25px/800, `Verified` + `Registered company` badges; meta row (pin/timezone/star rating); right column `8` / `Live services`.
- Tabs `General` / `Services (15)` (buttons, `aria-pressed`, pill style 31px tall).
- General: left 1.4fr — `About you` card (hint “Shown publicly on your profile and listings”; BIO; provider type; verification; timezone; city/country only if set) and `Private business details — not shown publicly` card (business email, phone, legal name, registration number, VAT ID, registered address); right 1fr — `Profile completeness` (5 check rows, all complete on demo), `Badges` (long hint + “No badges yet — complete verification to earn qualification badges”), `Verification categories` (approved categories, 5 rows live incl. literal “Category”), `Trust & safety` (two static lines).
- Services tab: `Your services` / “Public listings on your profile” — 15 rows: Briefcase icon, title, type · status, status badge (Approved / Under review / Draft / Archived / Rejected), `View` action; no images/prices/ratings/filters/pagination.
- Edit modal: photo upload block, Display name*, Bio textarea, Business email* (hint separate from login email) + Phone, `LEGAL ENTITY & LOCATION` label, Provider type select, legal name / registration number / VAT ID / city / country / timezone (auto-fit 3-col grid), Registered address; footer Cancel + Save. Footer clipped in 1440×1000. Single ErrorBox at top.
- Dark mode readable (tokens used) but card background remains `--paper`; mobile cover ~200px, actions 3 full-width rows; no horizontal scroll at 320/390 (existing tests).
- Provider can complete everything via Edit modal; `PUT /api/serviceProvider` accepts `name, about, description, phoneNumber, image, email, type, legalName, registrationNumber, vatId, legalAddress, city, country, timezone` (`serviceProvider.controller.js:95-110`), syncs timezone to Settings (`:147-149`), `updateProviderProfile` uploads `profileImage`.

**Improvements**

| ID | Change | Notes / acceptance |
| --- | --- | --- |
| P-I1 | Rebuild layout with shared primitives/Tailwind tokens (WP-01/WP-04): white `rounded-2xl` cards, `border-paper-line`, 13–15px body, 12px sentence-case field labels, 44px controls, 16px page padding mobile. | Replaces 10–12.5px inline style sheet (F-09). |
| P-I2 | Remove gradient cover; make identity card a compact white/`paper-subtle` block: 72–80px rounded-square avatar, name + verification stamp + type, meta line with location/timezone/rating (hide location if unset; show “No reviews yet” instead of “— (0 reviews)”). `Live services` becomes an actionable link to `/dashboard/services` with clear label (`8 live of 15 listings`). | Fix F-13, F-10; keep headings/text reused by tests. |
| P-I3 | Keep card headings `About you` and `Private business details — not shown publicly` (tests filter `.ga-card` with these headings) but restructure content: About you = bio + public facts only (type, location, timezone, rating/live count optional); Private = business email, phone, legal name, registration no, VAT ID, registered address, each with `<dl>` semantics. Remove verification from About/header duplicates: verification belongs in the verification card/identity stamp once. | Preserve `provider-portal.spec.js` separation assertions. |
| P-I4 | Make `Profile completeness` meaningful: show `X of 5 complete` + thin progress bar; only show actionable rows (or all rows with links): Photo/Bio → open Edit modal; Login email verified → resend/verify path (only if false); Business identity verified → `/dashboard/verification`; At least one live service → `/dashboard/services/new`. When 5/5 render a quiet single-line “Profile complete” (or omit card). Separate account email verification from provider identity verification labels. | Fix F-10; no dead checklist. |
| P-I5 | Merge or fix verification + badges: `Verification categories` renders only resolved categories (no literal “Category” row; dedupe; if none, empty state with `Start verification → /dashboard/verification`); show approval check + credential/badge name when present; badges empty state: “No qualification badges yet. Add credentials in Verification Centre.” with link; map badge icons to lucide (`Award`, `BadgeCheck`, `ShieldCheck`) instead of emoji; attribution/hint trimmed to one sentence. Consider merging both cards into one `Verification & badges` card with two sub-blocks (keep `Badges` heading if any test depends on it). | Fix F-05, F-07, F-23. |
| P-I6 | Remove Services tab entirely (and `getAllServices` list fetch unless needed for the live count — prefer provider services endpoint count/meta or keep a single lightweight count request). Replace with identity-card link `Manage services` and live count. If product insists on preview, show only `approved && !isPaused` with max 3 rows + `View all services →`. | Fix F-06, F-14, removes 15-row duplicate. Update any test referencing `Services (15)` tab (none found besides translation route pass, but grep before removing). |
| P-I7 | Header actions: `View public profile` (secondary), `Share profile` (secondary), `Edit profile` (primary, owner only) — all ≥44px; on mobile wrap into two rows with Edit primary full-width or first; keep wording for E2E. | F-09 targets. |
| P-I8 | Show business identity context: under page title or in a small muted line clarify “This is your public business profile. Account login, password and notifications are in Settings →”. Add a quiet `Account & security → /dashboard/settings` link for the owner (do not duplicate Settings fields). | Fix F-12; no new API. |
| P-I9 | Async state: skeleton matching layout instead of full-page spinner; handle per-source failures with honest “Couldn’t load badges/categories right now — Retry” rather than empty-state copy; keep top-level error card + retry. | Fix F-17. |
| P-I10 | Details copy: replace `provider.profile.subtitle` with concise truthful line (public business profile + private business details; settings link). Keep title `My Profile` for tests (or rename to `Business profile` only if updating `provider-portal.spec.js`, `public-account-menu.spec.js`, `ux-transition` title unaffected). Default: keep title. | — |

**Additions (existing APIs)**

| ID | Addition | Notes |
| --- | --- | --- |
| P-A1 | Public profile URL row in identity card with read-only mono URL (`/service-provider/{relatedId}`) + Copy button (reuse `share`/clipboard logic; show `role=status`) — currently users can only Share blindly. Keep `View public profile` and `Share profile` actions. | `Profile.jsx:284-304` already builds URL. |
| P-A2 | `Verification Centre` shortcut links on identity stamp (`Verified → view verification` / `Not verified → complete verification`) and on badge/category empty states. | `routesConfig.js:644-647`. |
| P-A3 | Owner/rep context chip on identity card (`Owner` vs `Team representative`) derived from `profile.role` (`profile` from `/auth/profile`). | Helps F-11/F-12, no API. |

**Removals**

| ID | Remove | Why |
| --- | --- | --- |
| P-R1 | `Services` tab + full services list | Duplicate of `/dashboard/services`; mislabels non-public statuses; capped at 100 and unfiltered. |
| P-R2 | Gradient cover banner | Empty placeholder, off-brand gradient, eats mobile viewport. |
| P-R3 | `Trust & safety` card | Static filler; no account action; duplicates verification badges. |
| P-R4 | Duplicated provider type / verification / timezone copies across header + About + completeness + categories | Keep one canonical home per fact (identity card for type/verified/location; About for bio; verification card for categories/badges). |
| P-R5 | Literal fallback row “Category” | Never display placeholder labels from failed joins. |
| P-R6 | Badge emoji icons / fallback 🏅 | Replace with lucide icons mapped by kind. |
| P-R7 | Free-text timezone in edit modal | Replace with shared `TimezoneSelect` (promote `features/events/TimezoneSelect.jsx` to a shared UI module or import it), keep label/hint and update the E2E test to `selectOption`. |
| P-R8 | Silent empty states when badge/verification fetch fails | Replace with inline error+retry. |

**Edit modal v2 requirements (part of WP-04/05, keep tests: dialog, `#provider-profile-photo`, `/^profile photo$/i`, button `/save changes/i`, `/profile updated/i`, `/^timezone/i` label, business email validation message):**

- Width 620–680px; use `.ga-modal-dialog` (already in `index.css:372-384`: flex column, max-height `calc(100dvh - 48px)`, overflow hidden) with scrollable body (`overflow-y:auto`) and **sticky footer** (`Cancel` secondary + `Save changes` primary). Never clip the save button at 1280×720 or 1440×1000.
- Sectioned form with small headings (sentence case, not uppercase micro-labels):
  1. **Public profile**: photo (preview + Upload/Change photo, 5 MB jpg/png/webp with inline error), Display name* (required), Bio (textarea 4–5 rows, `maxLength=600`, live `x/600` counter, hint 10–600, invalid state if 1–9 chars), Provider type, City, Country.
  2. **Contact & legal**: Business email* (email hint + login-email contrast), Phone (tel input, `autocomplete="tel"`, pattern hint), Legal name, Registration number, VAT ID, Registered address, Timezone (`TimezoneSelect`), with a short hint that legal fields are private.
- Field-level errors next to each field (`role="alert"`), focus first invalid field on submit, keep top-level `ErrorBox` only for server errors; `aria-required`, `aria-invalid`, `aria-describedby` from `Field`.
- Dirty tracking: if any field/photo changed, ask/confirm before close (or at least don't silently discard; reuse `preventClose` while saving and add a discard confirmation step inside the modal — no nested modal); disable Save while saving and label “Saving…”.
- `autoComplete` on name/email/tel/address; no raw inline styles beyond tokens.
- After save: `Profile updated.` snack, refresh data, update context image, keep modal closed; preserve field values on failed save.

**Target layout sketch (provider root, desktop):**

```
My Profile (h1) · This is your public business profile. Account & security → Settings
[View public profile] [Share profile]  [Edit profile]  ← one primary

┌ identity card (white, rounded-2xl, hairline) ──────────────────────────────┐
│ (avatar 72) Berlin Relocation Experts  [✓ Verified] [Registered company]    │
│ Europe/Berlin · 4.8 (27 reviews) · 8 live services → /dashboard/services   │
│ service-provider/7  [Copy link]                                            │
└────────────────────────────────────────────────────────────────────────────┘
┌ main (1.6fr)                                   ┐ ┌ aside (1fr) ────────────┐
│ About you                                       │ │ Verification & badges   │
│ Bio paragraph                                   │ │ ✓ Identity verified     │
│ Provider type · Location · Timezone             │ │ Categories (resolved)   │
├─────────────────────────────────────────────────┤ │ Badges (lucide + copy)  │
│ Private business details — not shown publicly   │ │ → Verification Centre   │
│ Business email · Phone                          │ ├─────────────────────────┤
│ Registered legal name · Registration no · VAT   │ │ Your setup (only if <5) │
│ Registered address                              │ │ 4 of 5 · links to fix  │
└─────────────────────────────────────────────────┘ └─────────────────────────┘
```

---

### 5.3 Provider representative (`role === "service_provider_rep"`)

**Verified today (`provider-rep-light-desktop.png`):** identical data layout to root, minus `Edit profile`; no notice explaining why; private business/legal details and completeness list visible; sidebar hides Team and Finance based on `providerAccess` flags; topbar/sidebar show rep's personal account “Jonas Rep” with provider brand “Berlin Relocation Experts” on the page.

**Improvements / additions / removals for reps:**

| ID | Type | Change |
| --- | --- | --- |
| R-I1 | Improvement | Show a clear, quiet read-only banner/notice below the header when `profile.role !== "service_provider_root"`: “You are signed in as a team representative. Only the owner account can edit this business profile.” Use `InlineNotice tone="neutral"/paper-subtle` or a hairline note; no edit button (server rejects reps anyway). |
| R-I2 | Improvement | Hide or clearly annotate owner-only actions: no Edit modal trigger, no `Change password/2FA` links; the `Account & security → /dashboard/settings` link only if Settings is accessible to reps (Settings exists in provider nav for all providers; keep link but it's fine). |
| R-A1 | Addition | Show the `Team representative` chip next to identity (P-A3) so the viewer knows why fields are read-only. |
| R-A2 | Optional (product decision, WP-07/09) | Consider server-side restriction of private legal fields (VAT ID, registration number, legal address, business email/phone) for reps, or a UI blur/“visible to owner only”. Current API returns the full provider record to both roles. Do not implement silently — confirm with product. |
| R-R1 | Removal | Do not show an actionable checklist to reps; show status-only summary (no “edit” links) or hide the completeness card for reps. |

---

### 5.4 Admin & super_admin (`role === "admin" | "super_admin"`)

**Verified today (`admin-light-desktop.png`, `admin-dark-desktop.png`, `admin-light-mobile.png`):**

- Single white card with `shadow-2xl`, 2 columns on `md+`: left 1/3 circular avatar 192–256px with `shadow-lg border-4 hover:scale-105`, emoji ✏️ label (hidden input `display:none`), name (h2), raw role string (`admin` / `super_admin`), verified text green/red. Right 2/3 `Profile Details` (h3) with 4 bordered read-only boxes (First name, Last name, Email address, Date of Birth) styled like disabled inputs; DOB renders raw ISO `1990-01-01T00:00:00.000Z`; missing values render `N/A`. Notice appears above the grid.
- `if (!profile) return null;` → blank content area while profile unavailable.
- No `PageHeader`, no Refresh/Retry, no heading in content (only shell topbar `<h1>Profile</h1>`); light/dark both render the legacy card with heavy shadow; mobile stacks and avatar dominates.
- Only interaction: avatar upload (`POST /api/user/profile/image`, 5 MB / image validation, notice text keys `admin.profile.*`). E2E asserts `img[alt="Profile"]` and `/profile photo updated/i`.

**Improvements**

| ID | Change | Notes / acceptance |
| --- | --- | --- |
| A-I1 | Rebuild with `clientUi` primitives: `PageHeader title="Profile"` (h1, description e.g. “Your account details and profile photo.”) → identity `Card` (96px circular avatar token styling, name `<h2>`, localized role via `roleLabel(profile.role, t)` → “Admin”/“Super admin”, email, verification badge) + details `Card` using `<dl>` (First name, Last name, Email address, Date of birth formatted with `formatDate(profile.dob)` / `—`, Role localized, Account verified as icon+text badge). | Fix F-03/F-04; replaces legacy classes and shadow. |
| A-I2 | Replace emoji ✏️ button with accessible `Change photo` control: visible 44px `Button`/label with `Camera` icon next to or overlapping avatar, focus-visible, keyboard operable (input can be `sr-only peer` with label; ensure it sits after input or use a real button that clicks ref). Keep `POST /api/user/profile/image`, 5 MB limit, inline `InlineNotice` success/error near control, update `ProfileContext` image. | Fix F-04/F-23; E2E update needed for alt & label (section 9). |
| A-I3 | Unify uploaded URL handling with client (do not strip `?` query params unless verified safe). Extract a tiny shared `useProfilePhotoUpload` or `ProfilePhotoButton` in WP-01 used by client & admin. | Fix F-16. |
| A-I4 | Loading/empty/error: if `!profile && loading` show `LoadingState`; if error show `ErrorState` with retry via `fetchProfile`; never `return null`. | Fix F-17. |
| A-I5 | Remove hover scale; hover on avatar no-op; focus ring on photo label/button; readable in dark (all tokens). | F-04. |
| A-I6 | Read-only note + support path for admins: “Name, email and date of birth are managed on your account record.” If there is no admin self-service endpoint, do not render fake buttons; link to `/dashboard/documentation` only for super_admin? Keep a plain truthful note instead. | F-01/F-18 parity. |

**Additions**

| ID | Addition | Notes |
| --- | --- | --- |
| A-A1 | `Account verified` badge (icon + text from `profile.isVerified`, color + text) and `Identity verified` if `profile.identityVerified` (field exists in `/auth/profile`; not currently shown). | Real fields from `user.mapper.js`; no new API. |
| A-A2 | Optional link row for admins: `Documentation → /dashboard/documentation` (super_admin only) / `Changelog → /dashboard/changelog` — only if it adds value; sidebar already has both, so default: **omit** to respect “say it once”. | Prefer omission. |

**Removals**

| ID | Remove | Why |
| --- | --- | --- |
| A-R1 | Legacy giant card, `shadow-2xl`, `hover:scale-105`, `gray-*` classes, emoji ✏️ | Off-brand/inaccessible. |
| A-R2 | Raw role value (`admin` / `super_admin`) | Use localized `roleLabel`. |
| A-R3 | Raw ISO DOB & `N/A` fallback | Use `formatDate` + hyphen fallback/localized “Not provided”. |
| A-R4 | Read-only boxes styled like inputs | Use `<dl>` values. |
| A-R5 | `if (!profile) return null` | Replace with loading/empty/error. |
| A-R6 | `img[alt="Profile"]` generic alt | Use descriptive alt (`{name} profile photo`), update E2E. |

**Target layout sketch (admin):**

```
Profile (h1) — Your account details and profile photo.

┌ identity card ─────────────────────────────────────────────────────────────┐
│  (avatar 96)  Anna Admin (h2)   [Admin] [Verified] [Identity verified]     │
│               admin@germanyassist.dev      [Change photo]                  │
└────────────────────────────────────────────────────────────────────────────┘
┌ Profile details (dl) ──────────────────────────────────────────────────────┐
│ First name  Anna          Last name  Admin                                 │
│ Email address admin@…     Date of birth 01 Jan 1990                        │
│ Role Admin                Member since 16 Dec 2026                         │
│ Name, email and date of birth are managed on your account record.          │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Target design direction

### 6.1 Concept — “The verified dossier”

The subject is a relocation marketplace where clients choose specialists on trust. The profile is the user's verified record: a **credential sheet** with one memorable trust signal (the green verification seal / status block) and quiet hairline structure around it. It should not look like a social-network profile (cover image, huge avatar, gradient) or a generic SaaS card grid.

### 6.2 Token system (existing tokens only — no new palette)

| Role | Token / utility | Value (light) | Notes |
| --- | --- | --- | --- |
| Canvas | `bg-paper-subtle` (shell) / cards `bg-white` | `#E9F1EC` / `#FFFFFF` | Provider `.ga-card` currently uses `paper` `#F4F7F5`; profile cards must be `white` + `border-paper-line` (like `clientUi.Card`) |
| Hairline | `border-paper-line` / `divide-ink-100` | `#B9D1C2` | Structure comes from rules, not shadows |
| Heading ink | `text-ink-950` | `#071710` | Name/page title |
| Body ink | `text-ink-700` / `text-ink-600` | green-tinted neutrals | Values at 14px |
| Muted | `text-ink-500` | | Field labels at 12px sentence case |
| Action | `bg-solid text-on-solid`, hover `bg-solid-hover` | forest green | One primary action per screen (provider: `Edit profile`; client/admin: none filled unless a clear primary exists) |
| Verified | `emerald-*` tokens with icon + text | | Never colour-only |
| Pending | `amber-*` tokens | | |
| Needs action/error | `rose-*` tokens | | |
| Mono meta | `font-mono` 10.5–11px uppercase `tracking-[0.08em]` | | Only status pills, dates, counts, IDs, eyebrows — never field labels on every line |

### 6.3 Type

- **Inter** for all UI/body/headings in the dashboard context (page title from `clientUi.PageHeader` at 24–30px; identity name 22–24px 600/700 tracking `-0.02em`; body 14–15px; labels 12px medium `ink-600`).
- **Geist Mono** for metadata chips and micro-labels only (max ~8 per screen). Never all-caps body copy; never a 10px uppercase label above every field (`InfoRow` pattern is the anti-pattern to remove).
- Badges: raise from `9.5px`/`10.5px` to 11px minimum, sentence-case or mono only for status; keep pill shape.

### 6.4 Layout principles

1. **Identity first, one card, compact.** 72–96px avatar (round for people; rounded-square 72–80px for providers), name, role/verified, email/contact; actions right-aligned on desktop, wrapped under title on mobile. No cover banner.
2. **Three zones with different meaning** — visually separate `Public profile` / `Private business & legal` / `Account & security` (provider); `Account details` / `Relocation profile` / `Account & security` / `Verification` (client). Do not mash them into one card of fields.
3. **One canonical place per fact.** Remove repeated role/type/verified/email/verification rows. Cross-link instead (`Verification Centre`, `Settings`, `My services`, `Onboarding`).
4. **Empty/incomplete states are the only prompts.** Profile completeness only shows actionable missing items; errors say what failed and offer retry; no fake numbers or states.
5. **Surfaces and chrome:** `rounded-2xl` cards, 1px `paper-line` border, no shadow (optional `shadow-soft` only for floating modal, not cards), 20–24px card padding, 12px gaps mobile / 16–24px desktop, 44px controls, 320px-safe (`min-w-0`, `break-words`, tables only scroll inside `overflow-x-auto`).
6. **The one bold moment:** the verification status block/seal on the identity card — green check stamp + mono label `VERIFIED` / `EMAIL VERIFIED` / `IDENTITY VERIFIED` with context (e.g. “Verified specialist · since 2026” only if dates are real; otherwise just the label + link to Verification Centre). Keep everything else quiet.

### 6.5 What to avoid (generic defaults)

- No gradient hero/cover, no large circular hero avatar with shadow, no emoji icons, no stat-card grid on the profile.
- No eight identical rounded cards; use two-zone main/aside grids and hairline-divided rows.
- No all-caps field labels repeated on every line; no `tracking-wide` micro labels as decoration.
- No secondary colours (sky/slate/indigo) for structural surfaces; converge on ink/paper/solid and semantic families.
- No new feature buttons that have no API behind them.

---

## 7. API & data contract inventory

### 7.1 Available today

| Endpoint | Method | Auth | Used by | Contract / notes |
| --- | --- | --- | --- | --- |
| `/api/auth/profile` | GET | any JWT | `ProfileContext` | Returns sanitized user: `id, firstName, lastName, dob, email, phoneNumber (currently always null — see F-18), image, isVerified, identityVerified, onboardingCompletedAt, createdAt, role, providerType, relatedType, relatedId, favorites, orders, level, unReadNotifications, providerAccess?`. `dob` serialized ISO timestamp. |
| `/api/user/profile/image` | POST | any JWT | client, admin | Multipart field `image`; returns `{ publicUrls: [{ url }] }`; validates upload size/type on server; marks previous asset unconfirmed. |
| `/api/auth/resendVerificationEmail` | POST | public | client | Body `{ email }`. |
| `/api/auth/changePassword` | PUT | any JWT | provider Settings (reusable for client) | Body `{ password, newPassword }`. Validator requires old password match complexity policy too (F-19). |
| `/api/user/onboarding` | GET/PUT | client | Onboarding page | Returns `{ completed, completedAt, answers: { background, objective, readiness, germanLevel, englishLevel, city, nationality, countryOfResidence } }`; PUT accepts any subset of enum fields + `city`; **this is the only client self-service data endpoint**. |
| `/api/verification-requests/client/profile` | GET | client | `ClientVerification` | Returns `{ success, data: [requests] }` with `type, status, adminNote, relatedId, assets, createdAt/updatedAt`. Use latest identity request for status summary. |
| `/api/serviceProvider/me/profile` | GET | provider root+rep | provider Profile | Provider row including private/legal fields + resolved `timezone` + public `badges`. |
| `/api/serviceProvider/me/badges` | GET | provider root+rep | provider Profile | `{ data: [{ id, key, name, kind, description, icon, status, awardedAt, expiresAt, metrics }] }`. |
| `/api/verification-requests/provider/profile` | GET | provider root+rep | provider Profile, DashboardSidebar | `{ success, data: [requests] }` with hash-encoded `id` and `relatedId`; mapper does not include category label (client joins `useMeta().categories` — F-05). |
| `/api/settings/provider` | GET/PUT | provider | Settings, provider Profile (GET) | `language, timezone, notificationPreferences, twoFactorEnabled, twoFactorMethod, payoutMethod`. |
| `/api/service/provider/services?limit=100&page=1` | GET | provider root+rep | provider Profile, MyServices | Provider's services regardless of status, with counts/meta; `getAllServices` in `serviceProviderApis.js`. |
| `/api/serviceProvider` | PUT | **provider root + super_admin only** | provider Edit modal | Multipart optional `profileImage`; allowed fields `name, about, description, phoneNumber, image, email, type, legalName, registrationNumber, vatId, legalAddress, city, country, timezone`; required effective `name, email, type`; empty optional → null; timezone syncs to settings via `syncProviderTimezone`; `assertCanChangeProviderType`. |
| `/api/verification-requests/provider/meta` | GET | provider | Verification Centre | Credential catalogue + category gates (reuse for badge copy/links). |

### 7.2 Gaps (Phase B — WP-07, needs product approval)

| Gap | Why it matters | Suggested contract |
| --- | --- | --- |
| No client/admin self-update endpoint | F-01/F-18: users cannot correct their name, DOB, phone, nationality, city or email; support is the only path (and currently no link). | `PATCH /api/user/me` (JWT any role): allowed `firstName, lastName, dob, phoneNumber` (and maybe `city`) with validation mirroring `User`/`UserProfile`; writes `User` + `UserProfile`; returns updated sanitized user. Email change must be separate: `POST /api/auth/change-email` → sends verification link; only commit email after verification. Avoid exposing role/verification flags as writable. |
| `/auth/profile` lacks `UserProfile` fields | `userMapper` reads `user.UserProfile?.phoneNumber` but `userRepository.getUserProfile` does not include the association; phone/nationality/city/country of residence are never available to the client UI. | Include `UserProfile` in `userRepository.getUserProfile` and expose `phoneNumber, nationality, countryOfResidence, city` on the sanitized profile. Add API test. |
| Never return `relatedType` null-derived labels | F-02 client “Account type”. | Either expose `role` only and let UI render role label; or ensure `relatedType` always populated per role. Prefer UI fix (use `role`). |
| Password-change validator treats old password as new | F-19 legacy-password lockout. | Split validators: `password` non-empty; `newPassword` full policy. Add API tests for weak old password? (old password must match stored hash; policy should not block). |
| Provider private legal fields visible to reps; public endpoint exposes `legalName` | F-24/privacy truthfulness. | Decide: either restrict `getMyProviderProfile` fields for reps and remove `legalName` from public attributes in `getServiceProviderById`, or update copy/docs to reflect reality. Do not claim “not shown publicly” while the API serves it. |
| Provider categories response lacks category labels | F-05 ghost row. | Include resolved `categoryLabel` (and maybe `categoryExists: false` filtering) from the verification mapper or server join; client stops using a hash-id join against metadata or dedupes and hides unresolved. |
| Provider profile image removal | Not currently possible; no remove-photo button. | Optional: `DELETE /api/serviceProvider/profile-image` and `DELETE /api/user/profile/image`; UI can use initials fallback. Only add if product wants it; don't fake it. |
| Verification summary for provider | Profile duplicates Verification Centre logic. | Optional consolidated `GET /api/serviceProvider/me/profile` could include resolved categories/labels to avoid 5 parallel requests; not required for MVP. |
| Cold-load 401 on `/api/auth/profile` | F-20 console error. | Investigate AuthContext/ProfileContext bootstrap; likely `refreshAccessToken` sets token after a child triggers fetch. Not blocking profile rebuild. |

---

## 8. Work packages (agent-ready)

Format: **Goal · Files · Requirements · Acceptance criteria · Tests/docs**. Every WP ends with the verification commands from AGENTS.md (`i18n:check`, eslint, build, Playwright; `node --check` on changed server files). Use Conventional Commits.

### WP-01 — Shared profile foundations, tokens and single-h1 shell fix

**Goal:** create one consistent visual/structural foundation so all three profiles read as the same product.

**Files:**
- New: `client/src/features/profile/profileUi.jsx` (or `client/src/components/profile/`) — small presentational primitives:
  - `ProfileIdentityCard` (avatar slot with optional upload button, name as `<h2>`, meta/badges, actions slot; card `rounded-2xl border border-paper-line bg-white`).
  - `ProfileFieldList` / `ProfileField` — `<dl>` grid with 12px ink-500 labels, 14px ink-900 values, `break-words`, optional icon.
  - `ProfilePhotoButton` — `input type=file` (`sr-only peer`) + label/button 44px with `Camera` icon, uploading state, inline error, accepts id prop (`profile-photo`, `provider-profile-photo`) and returns selected file/URL via callback; shared validation text keys (`*.profile.photoTypeError/photoSizeError` or unified). Used by client & admin (and provider modal photo block can reuse its visual pattern).
  - `ProfileSection` wrapper around `clientUi.Card`/`CardHeader` if helpful.
- `client/src/features/Dashboard/clientUi.jsx`: lift Badge text from `text-[9.5px]` to `text-[11px]` (check all usages visually), ensure `Field`/`Input` support `error` styling already present.
- `client/src/pages/DashboardPage.jsx:150-157`: change route label `<h1>` to `<p>`/`<div>` (keep styling) so client/admin pages own the single content `<h1>`. Add one E2E assertion per role that profile page has exactly one `h1` and it is the page title.
- `client/src/i18n/locales/{en,de,ar}/*.js`: add only shared keys if needed (EN/DE/AR).

**Acceptance criteria:**
- Client and Admin profile pages render exactly **one** `<h1>` (`Your profile` / `Profile`), Provider one (`My Profile`); identity name is `<h2>`.
- All profile cards use `bg-white`/`rounded-2xl`/`border-paper-line`; no inline hex; no gradients; no drop shadows on cards.
- New primitives have no side effects, accept `children`, and pass dark/light + RTL rendering.
- No regression in other dashboard pages due to shell `h1`→`p` change (run full Playwright).

**Tests:** add `client/e2e/profile.spec.js` (or extend existing) with heading-count test for client/provider/admin and 320px no-scroll.

---

### WP-02 — Admin & super_admin profile rebuild

**Goal:** replace the legacy admin card with a system-compliant, accessible profile page.

**Files:** `client/src/features/Dashboard/tabs/admin/AdminProfile.jsx`; `client/src/i18n/locales/{en,de,ar}/admin.js` (`admin.profile.*` — update/extend: title, description, role, verified, changePhoto, uploading, photoHint, success/error, fields, managedNote, load error); `client/src/features/documentation/adminDocs.js` + `admin.docs.profile.*` in EN/DE/AR; `client/e2e/admin-console.spec.js` (update assertions); `client/e2e/support/mocks.js` if needed.

**Requirements (from A-I1…A-I6, A-R1…A-R6):**
1. `PageHeader` with title `Profile`, description, no actions (or no fake edit).
2. Identity `Card`: 96px `Avatar` (or token circle), name `<h2>`, `Badge` for localized `roleLabel(profile.role, t)`, verified badge (icon + text), email line; `ProfilePhotoButton` (44px, Keyboard focusable, `Camera` icon, keeps upload API `POST /user/profile/image`, 5 MB, image type, notice via `InlineNotice`). Do not strip `?` from returned URL (or use shared helper from WP-01).
3. Details `Card`: `<dl>` using `ProfileFieldList` — First name, Last name, Email address, Date of birth formatted `formatDate(profile.dob)` with `—`/localized not-provided fallback, Role localized, Account verified text badge, optionally Identity verified (from `profile.identityVerified`) and Member since (`profile.createdAt`). No raw ISO, no `N/A`, no input-like boxes.
4. States: `loading && !profile` → `LoadingState`; `error && !profile` → `ErrorState` with `fetchProfile` retry; never `return null`.
5. Remove all `gray-*`, `shadow-2xl`, `hover:scale-105`, emoji, hidden display:none file input.
6. Read-only note truthfully explaining details are account-managed (no fake edit button). Optional support link only if a real route exists for admins (not `/dashboard/report`).
7. Copy EN/DE/AR; run i18n check.

**Acceptance criteria:** matches `client-light-desktop.png` cleanliness or better in both themes/mobile; workspace no horizontal scroll at 320; keyboard user can tab to Change photo and upload; accessible name on file control; admin E2E updated and passing (see section 9 for current assertions to rewrite).

**Tests/docs:** update `admin-console.spec.js` (“admin uploads a profile photo and updates the header avatar”) for new alt text/control; add admin docs section `profile` under `start` group (steps: change photo, read-only details, where to go for help — truthful), keys in EN/DE/AR; add changelog entry with final commit.

---

### WP-03 — Client profile rebuild (no backend changes)

**Goal:** turn the client profile from a read-only dump with duplicated nav into a useful account hub using existing APIs.

**Files:** `client/src/features/Dashboard/tabs/client/ClientProfile.jsx`; `client/src/api/authService.js` (add `changePassword`, optionally `fetchOnboarding` stays in `clientUserApis.js`); `client/src/i18n/locales/{en,de,ar}/client.js`; `client/e2e/client-dashboard.spec.js`; `client/e2e/support/mocks.js` if mock onboarding/verification endpoints needed; `client/e2e/translations.spec.js` should pass untouched.

**Requirements (C-I1…C-I8, C-A1…C-A4, C-R1…C-R7):**
1. Layout as in 5.1 target sketch: `PageHeader` (title `Your profile`, description; **no Refresh**); identity card (88px avatar via `clientUi.Avatar`, `Change photo` via `ProfilePhotoButton` keeping `#profile-photo` id, name `<h2>`, email with mail icon, `Badge` role = `roleLabel(profile.role)`, email verified badge once). Keep unverified amber strip with resend (keep `resendVerificationEmail`, inline notices, `client.profile.verificationSent` etc.).
2. `Account details` `<dl>`: First name, Last name, Email, Date of birth (`formatDate`), Member since (`formatDate(profile.createdAt)`), remove `Account type` row (or show “Client”) and remove duplicate Email verification row. Add read-only note + link “Contact support” → `/dashboard/report` (configurable constant).
3. `Relocation profile` card: fetch `fetchOnboarding()` alongside/after profile (handle loading/error separately via `Promise.allSettled` or parallel state; don't block identity render). Show answers with humanized labels (reuse onboarding option label keys; map enum values to EN/DE/AR existing keys e.g. `client.onboarding.background.*`, `objective`, `readiness`, German/English levels `a1…native` labels exist? check dictionary—add keys if missing). `Edit answers → /onboarding` (`LinkButton variant="secondary"`). Empty state: honest sentence + `Start onboarding` button (reuse `client.onboarding.promptAction`).
4. `Identity verification` card: fetch `fetchClientVerification()`, derive latest identity request status (`approved`, `pending`, `rejected`, `adminRequest`, none) using `client.verification.status.*` label keys; show status badge (icon + text) + one-line honest help + `Open Verification Centre → /dashboard/verification`. If fetch fails show muted “Verification status unavailable — Retry”.
5. `Account & security` card: Login email read-only field; Email verification status line + resend button when unverified (reuse); Change password form with Current password, New password, Confirm new password, show/hide toggle optional, inline validation (confirm mismatch, min 8 + upper/lower/digit/special hint), `Button loading` relabel `Saving…`, success `role=status` message and clear fields, error `role=alert`; calls `changePassword({password, newPassword})`. Server validator change is part of WP-07? Put the **validator fix** here as it is needed for this UI: edit `server/src/modules/auth/auth.validators.js` to only require non-empty old password (new password keeps policy), add server API test in `server/tests` (find existing auth e2e location) — small, safe, no new endpoint.
6. Remove Real-time extras per C-R: `Useful links`, `Saved services` preview, Refresh button, dead footer text (replaced by support link), duplicate rows, unused imports/keys. Keep uses of existing i18n keys if still referenced elsewhere (grep before deleting keys).
7. Loading: profile-shaped skeleton (identity + cards) instead of generic 3 rows; errors with retry (`fetchProfile`). Keep `LoadingState` or a new local skeleton.

**Acceptance criteria:** all client E2E (`client-dashboard.spec.js` heading `/your profile/i`, change photo success text, translations, theme, responsive, public-account-menu expectations `/dashboard/profile`) pass; new tests for: password validation mismatch inline, onboarding card renders/link to `/onboarding`, verification card status + link, no Useful links/Refresh/duplicate Account type; single h1; 320px no scroll; dark mode; DE/AR strings.

**Out of scope:** editing name/DOB/email/phone (WP-07).

**Docs:** no client guide; update i18n only; changelog entry.

---

### WP-04 — Provider profile rebuild (layout, content IA, rep state)

**Goal:** make the provider profile clear, honest, same-brand and useful for both owner and rep, while keeping existing test anchors (`My Profile`, `About you`, `Private business details — not shown publicly`, `View public profile` href, no Refresh button, `Live services` text at 320).

**Files:** `client/src/features/updatedDashboard/pages/Profile.jsx` (split subcomponents inside same folder if needed: `ProfileIdentityCard`, `ProviderEditModal`); `client/src/features/events/TimezoneSelect.jsx` (promote to `client/src/components/ui/TimezoneSelect.jsx` and update imports in events pages — or import directly; prefer promote with re-export to avoid churn); `client/src/i18n/locales/{en,de,ar}/provider.js`; `client/e2e/provider-portal.spec.js`; `client/e2e/provider-events-account.spec.js`; `client/e2e/translations.spec.js` passes; `client/src/features/documentation/providerDocs.js` + provider.docs.profile.* in section 9.

**Requirements (P-I1…P-I10, P-A1…P-A3, P-R1…P-R6):**
1. Convert Profile page to Tailwind utilities + `clientUi`/new `profileUi` primitives; no inline style objects except token values where unavoidable (prefer classes). Use white cards, 14px values, 12px labels, 44px controls.
2. Remove gradient cover; identity card compact with avatar 72–80px rounded-square (image or initials). Render the business name as a styled `<p>`/`<div>` (22–24px, 600–700 weight, `tracking-[-0.02em]`) rather than a heading, so the only `<h1>` is `My Profile` and the `CardHeader` sections remain the `<h2>` levels without skipping or nesting confusion.
3. Identity meta: `Verified` stamp badge + `Registered company` / type badge; location `city, country` + timezone + `4.8 (27 reviews)` formatted gracefully (`No reviews yet` when no rating/totalReviews); `8 live services` as link/button to `/dashboard/services` (accessible); public URL row with Copy button + toast/status; Owner/Rep chip per role.
4. About you card: bio (or placeholder with Edit CTA for owner), provider type, location (city/country if set), timezone, maybe languages? (not in data — don't add). Keep fact fields out of private card; maintain E2E split (about card must not contain business email/private fields).
5. Private business details card: business email, phone, legal name, registration number, VAT ID, registered address (show only present values or `—` in a `<dl>`; keep title string exactly containing “Private business details” and ideally `not shown publicly` for test regex; if legal fields empty, show honest empty line + Edit CTA for owner rather than a wall of em dash).
6. Remove Services tab and its list; remove `getAllServices` list fetch if count can be derived cheaply. If still needed for live count, compute from provider services endpoint response (`data.counts` or reduce) and document request. Ensure no unused `ServiceStatusKey` helper left.
7. Side cards: `Verification & badges` (or separate cards but fixed): categories resolved with real labels and link to Verification Centre; badges with lucide icons, kind badge, awarded/expires dates, empty copy with link (“No qualification badges yet. Add credentials in Verification Centre.”); failure states honest + retry. `Profile completeness` progress `X of 5` with links; hide/quiet when complete.
8. Remove `Trust & safety`; add Settings link/line (Account & security → Settings). Update `provider.profile.subtitle` copy truthfully (public business profile; private legal details; account settings in Settings).
9. Rep state: `canManageProfile` false → replace primary button with read-only notice under header, show `Team representative` chip, hide edit links in cards/progress (status-only), do not open modal. Test with mocked `service_provider_rep` profile.
10. States: skeleton; error card with retry; per-source partial errors.
11. Keep i18n keys updated EN/DE/AR; remove unused ones after rewrite.

**Acceptance criteria:** Provider live view matches target sketch in both themes; no text under 12px except intentional mono micro-labels; all actionable targets ≥44px; no “Category” ghost row; Services tab gone; mobile no huge cover; `provider-portal.spec.js` + `provider-events-account.spec.js` updated/pass; new assertions for rep notice/no edit; translations spec passes in DE/AR; 320px no scroll; no nested interactive controls (`provider-accessibility.spec.js`).

---

### WP-05 — Provider edit modal v2

**Goal:** make editing the business profile fast, robust and accessible; keep required E2E anchors.

**Files:** `client/src/features/updatedDashboard/pages/Profile.jsx` (or extracted `ProviderEditModal.jsx`), `client/src/features/updatedDashboard/ui.jsx` only if globally needed (prefer local Tailwind + existing `.ga-modal-dialog`), `client/src/i18n/locales/{en,de,ar}/provider.js`, tests.

**Requirements (F-08, F-21, P-R7, edit modal v2 section above):**
- Modal uses `.ga-modal-dialog` styles (or equivalent flex column with `max-height: calc(100dvh - 48px)`), header fixed, body `overflow-y:auto`, footer sticky with `Cancel` + `Save changes` always visible at 1280×720, 1440×1000, 320×800. Check focus trap/Escape via `useDialogA11y` still works and returns focus.
- Sections with sentence-case headings; fields as listed; bio counter; inline field errors (`Field error` prop exists in `updatedDashboard/ui.jsx:478-527` — pass error and focus first invalid); `Select` for provider type; `TimezoneSelect` for timezone (label `/^timezone/i`, hint text updated accurately: “Also used for notifications and scheduling in Settings.”); keep `Business email` label/hint assertion (`separate from the email you sign in with`).
- Photo block: keep `id="provider-profile-photo"`, visible label `Upload photo`/`Change photo`, preview of new file, type/size errors inline, remove selected photo option? optional; preserve first E2E test.
- Dirty tracking + confirm discard interaction (inline confirm state or native dialog? Use in-modal confirm panel/button toggle, not nested modal). Close while saving blocked (existing `preventClose={saving}`).
- Save flow: existing validation (name required, email regex, bio 10–600) + new phone validation mirroring server (`^\+?[0-9()\-\s]{7,20}$` optional), payload only allowed fields, timezone sync preserved, snack `provider.profile.updated`, reload + context update.
- Tests: update `provider-portal.spec.js` photo test as needed; update `provider-events-account.spec.js` timezone fill → `selectOption("America/New_York")` and keep hydration/label tests; add test for footer visibility? (Playwright can assert Save button in viewport at 1440×900/1280×720); add inline error assertion (business email existing test at ~line 340 already asserts dialog text “Enter a valid business email address.” — make sure field-level error shows inside dialog).

**Acceptance criteria:** save button never below fold in tested viewports; all fields have labels, hints, aria-invalid when invalid; keyboard-only user can complete edit; timezone options include current stored value (TimezoneSelect handles custom values).

---

### WP-06 — Provider truthfulness/privacy fixes (data + copy)

**Goal:** remove contradictions and ghost data on the provider profile, with server coverage where needed.

**Files:** `server/src/modules/verificationRequests/verificationRequest.mapper.js` or `verificationRequest.services.js` (category label resolution / filtering); `server/src/modules/serviceProvider/serviceProvider.services.js` (public attributes / legal privacy decision); `server/src/services/badge.service.js` only if badge icon mapping moves server-side (prefer client lucide mapping); optional `server/src/modules/user/user.repository.js` include UserProfile + `user.mapper.js`; `server/src/modules/auth/auth.validators.js` if not done in WP-03; tests in `server/` e2e suite; i18n keys; provider/admin docs.

**Requirements:**
1. Fix category join: either server returns `categoryLabel` on verification request mapper (join Category table) and client uses it, or client resolves against both hash and numeric ids / suppresses unresolved rows. Acceptance: live-like data with stale `relatedId` shows no literal “Category”; valid categories show correct localized label; dedupe by category id; server test for stale category request not breaking profile.
2. Badges: fix empty copy + link to Verification Centre; map badge `kind`/`key` to lucide icons in UI (no emoji); keep `description`, `awardedAt`, `expiresAt`.
3. If keeping live-services count, use a lightweight provider services call/meta rather than dumping 100 rows; test counts when >100 services (if feasible) — at minimum don't cap silently (use `counts`/total if API exposes).
4. Fix `getUserProfile` to include `UserProfile` and expose phone/nationality/city so client profile (or Phase B) can show them; add API test asserting `phoneNumber` from UserProfile. (If product chooses not to expose phone here, skip and remove the mapper line; document.)
5. Privacy decision: remove `legalName` from public provider attributes unless intentionally public (F-24); if removed, add API test that public profile omits it. Ensure public profile page unaffected (`ProviderProfilePage.jsx` does not render legalName).
6. Cold-load 401 (F-20) only if you can reproduce with a focused test; keep separate from profile work if uncertain.

**Acceptance criteria:** `npm run test:e2e --prefix server` passes including new cases; no placeholder labels; docs copy matches API behavior.

---

### WP-07 — Phase B: client/admin self-service profile editing (only if approved)

**Goal:** give clients and admins a real way to correct their own account data and change login email securely.

**Server work:**
- `PATCH /api/user/me` (all roles): allowed explicit allowlist — `firstName`, `lastName`, `dob`, `phoneNumber`; updates `User` (+ `UserProfile.phoneNumber`), validated with express-validator (name letters/hyphens, length 2–50; DOB valid past date; phone regex from model). Reject role/email/verification fields. Returns updated sanitized profile. Add tests for success, each validation error, and that forbidden fields are ignored/rejected.
- `POST /api/auth/change-email` + confirmation route: optional if product wants email change; needs token table/email template, rate limit, and verification before commit. If too large, leave email read-only with support path and document as deferred.
- Ensure `getUserProfile` returns the new fields (WP-06).
- Add API docs/README if swagger is maintained (`server/src/openapi` or `server/src/docs`).

**Client UI:**
- Replace read-only account note with `Edit details` primary/secondary triggering a small modal/section form (First name, Last name, Date of birth, Phone) via `clientUi.Field/Input`; field errors; save updates `ProfileContext` (`setProfile`) and refreshes.
- Admin UI can reuse the same `Edit details` action if endpoint allows all roles. If policy restricts admin self-edit, keep admin read-only and remove the CTA.
- Email stays read-only until change-email endpoint exists; never render a dead “Change email” button.

**Acceptance criteria:** inline validation; success updates identity card and sidebar/topbar without reload; failure keeps values and shows field/server error; API tests + Playwright tests added; no data exposure to other users.

---

### WP-08 — Documentation, i18n, changelog, QA close-out

- **Provider guide** (`providerDocs.js` `profile` section, `provider.docs.profile.*` EN/DE/AR): rewrite steps to match final UI — edit profile (photo/name/bio/type/contact/legal/timezone), View public profile/Copy link/Share, what is private, verification/badges/categories and where to act, completeness guidance, rep read-only rule, link to Settings for login email/password/2FA. Remove claims about features removed (e.g. tabs if gone).
- **Admin guide** (`adminDocs.js` + `admin.docs.profile.*` EN/DE/AR): add Profile section to `start` group: change photo; details are read-only; role/verification fields; note no self-service edit (or describe Edit details if WP-07 shipped).
- **Client:** no guide; i18n only.
- **i18n:** `npm run i18n:check --prefix client`; scan `client/src/i18n/locales/en/client.js` etc. for orphan profile keys after rewrites and remove unused keys consistently across EN/DE/AR (unless referenced elsewhere).
- **Changelog:** load `changelog` skill; add entry to `server/src/modules/changelog/changelog.json` before commit, update with deployed short SHA after first successful push, commit+push again.
- **Verification before commit:** from repo root per AGENTS.md:
  ```bash
  cd client && npm run i18n:check
  cd client && npx eslint src
  cd client && npm run build
  cd client && npx playwright test --reporter=line --workers=2
  ```
  plus `node --check` on changed server files and `npm run test:e2e --prefix server` if server touched.
- **Post-deploy verification:** `https://germany-assist.com/` + `/dashboard/profile` for each role with demo accounts in light/dark, EN/DE/AR, 1440/390/320; `/health` responds.
- **Report in delivery summary:** which guides/sections changed (or explicitly why none).

---

## 9. Tests: existing cover and required updates

All browser tests live in `client/e2e/` with mocked `/api/**` via `installApiMocks` (`client/e2e/support/mocks.js`). Current profile touchpoints (verify at implementation time — line numbers move):

| Spec | What it asserts about Profile | Impact / action |
| --- | --- | --- |
| `client-dashboard.spec.js` (~80-110) | Client heading `/your profile/i`; `#profile-photo` upload → text `/your profile photo was updated/i` | Keep heading text & input id & success copy, or update test together. |
| `provider-portal.spec.js` (~419-505) | Heading `/my profile/i`; `Edit profile` button; text `^profile photo$`; `#provider-profile-photo`; button `/save changes/i`; snack `/profile updated/i`; link `/view public profile/i` href `/service-provider/7`; `.ga-card` with heading `/about you/i` contains bio but no private fields; `.ga-card` heading `/private business details/i` contains business email/phone/legal name/reg/VAT/address; no `Refresh` button; `Live services` visible at 320 with no scroll | Preserve card headings + private separation + button names + ids; if `.ga-card` class replaced by clientUi `Card`, tests filter `.ga-card` will break → either keep `.ga-card` class on the profile cards or update locators to a stable `data-testid`/section role. Recommend keeping `.ga-card` class in test helper or update tests intentionally. |
| `provider-events-account.spec.js` (~250-400) | Timezone hydration from `/settings/provider` → profile shows `Asia/Tokyo`; edit modal timezone label `/^timezone/i` `.fill("America/New_York")`; payload timezone saved; profile shows it; settings sync round-trip; business email separation test: labels `Business email`, hint `/separate from the email you sign in with/i`, invalid error `Enter a valid business email address.` inside dialog; 320px check | Changing timezone to `TimezoneSelect` breaks `.fill()` → update to `selectOption("America/New_York")` (ensure option exists); keep those labels/hints/error strings. |
| `admin-console.spec.js` (~888-915) | `Ada Admin` text; `input[type="file"]` upload; text `/profile photo updated/i`; `img[alt="Profile"]` | Rebuild changes alt text & control → update test: expect new alt (`Ada Admin profile photo` or whatever chosen) and accessible label `/change profile photo/i`; keep success text or update key assertion. |
| `translations.spec.js` | Visits `/dashboard/profile` for client, provider, admin, super_admin in `de` and `ar`; asserts html lang/dir, no raw i18n keys, no horizontal scroll | Passes once all new copy has EN/DE/AR keys; watch RTL layout for new two-column/profile rows. |
| `theme.spec.js` | Global theme persistence + route stability (includes profile routes) | Ensure dark mode surfaces on new cards. |
| `provider-accessibility.spec.js` | Provider pages (incl. `/dashboard/profile`) have no nested interactive controls (`a button, a a[href], button a[href]`) | Keep no nested links/buttons; `Button to=` renders `<Link>` not nested button. |
| `ux-transition.spec.js` (~9-20) | Profile document title `/Profile · Germany Assist/`; route focus/scroll behaviour | Keep route handle label `Profile` in `routesConfig.js`; don't change document title format. |
| `personalization.spec.js` (~105) | Provider Home link from profile shows “back to profile” | Keep `/dashboard/profile` route & label; unchanged. |
| `public-account-menu.spec.js` | Links to `/dashboard/profile` for roles; heading `/my profile/i` for provider | Keep provider title. |
| `provider-portal-core.spec.js`, `portal-review.spec.js`, `provider-service-creation.spec.js` | Mock `/verification-requests/provider/profile` and `/requests/provider/profile` (and aliases) | Don't change the API path; if response shape adds `categoryLabel`, mocks can stay minimal (UI must tolerate missing label). |
| `responsive.spec.js` | No horizontal scroll at 320px across routes | Check new grids/URL mono text with `break-all`/`min-w-0`. |

**New browser tests to add** (suggest `client/e2e/profile.spec.js`):
- One `<h1>` per role on `/dashboard/profile` (client, provider, admin).
- Client: relocation card renders from `/user/onboarding`; link to `/onboarding`; verification card status + link; password form mismatch error; resend email visible only when unverified; `Useful links` and `Refresh` absent; `Account type` never “Not provided”.
- Provider: `Services (15)` tab absent; identity link to `/dashboard/services`; badges empty copy links to `/dashboard/verification`; stale/unresolved category request does not render “Category”; rep profile shows read-only notice and no Edit button; edit modal footer visible in 1440×900; bio counter updates; timezone select.
- Admin: change photo keyboard-accessible label; DOB formatted (not ISO); localized role (“Admin”/“Super Admin” instead of `admin`); loading/error states (mock delayed / failing `/auth/profile`).
- Security/privacy: private business email does not appear inside About card (existing assertion) and legal fields stay out of public provider page test.

**Server tests to add** (if WP-06/07 touched):
- Auth profile includes UserProfile phone/nationality/city; public provider endpoint omits `legalName`; verification profile returns resolved category labels / handles stale category; changePassword allows weak old password? (if validator changed, assert policy on new password still enforced).

---

## 10. Open product decisions (confirm before Phase B / WP-06)

1. **Can clients/admins edit their own name, DOB, phone?** Today no API exists. Default plan: ship WP-03 read-only + support link; implement WP-07 only if approved. Do not render edit buttons without the endpoint.
2. **Email change flow:** build `POST /auth/change-email` with re-verification, or keep login email read-only permanently? Default: keep read-only, point to support until built.
3. **Provider representatives' access to private legal/financial identity fields:** should reps see VAT ID, registration number, legal address, business email/phone, or only public profile + operational info? Server currently returns all. Default for this rebuild: keep data but add clear read-only state; restrict only after explicit confirmation (also touches team permissions/tests).
4. **Should `legalName` be public?** Currently returned by public provider API but not rendered; docs/UI say legal entity is private. Default: remove from public attributes.
5. **Remove provider Services tab?** Recommended yes (duplicates `/dashboard/services`, mislabels statuses). Default in this report: remove. If product wants a preview, only live services (max 3) + View all.
6. **Remove client Saved services preview?** Recommended yes (Favorite page owns it). If product wants a teaser, keep a compact single-line link in identity card.
7. **Keep provider page title “My Profile” or rename “Business profile”?** Default: keep “My Profile” to minimize test churn; clarify in subtitle and add Account & security → Settings link.
8. **Should client profile expose phone/nationality/city from UserProfile + onboarding?** Requires exposing in `/auth/profile` (WP-06 small server change). Recommended yes once the payload includes it; until then onboarding card already shows nationality/country/city/goal.
9. **Badge icons:** move to lucide on client (recommended) or also update badge catalogue strings?

---

## 11. Appendix

### 11.1 Key data fields

- **User** (`server/src/database/models/user.js`): `firstName, lastName, email, password, dob, isVerified (email), isRoot, identityVerified, identityVerifiedAt, onboardingCompletedAt, googleId`.
- **UserProfile** (`userProfile.js`): `userId, nationality, countryOfResidence, phoneNumber, dob, background, objective, readiness, germanLevel, englishLevel, city`. Exposed to clients today via `GET /api/user/onboarding` (except phone/dob).
- **ServiceProvider** (`service_provider.js`): `name, about, email, phoneNumber, image, isVerified, rating, totalReviews, type (freelancer|company|school), legalName, registrationNumber, vatId, legalAddress, city, country, timezone`.
- **ProviderSetting** (`providerSetting`): `language, timezone, notificationPreferences, twoFactorEnabled, twoFactorMethod, payoutMethod`.
- **VerificationRequest** mapped profile rows: `id (hash), type, status, adminNote, relatedId (hash), credentialKey, assets, createdAt, updatedAt`.

### 11.2 File reference index (reviewed revision `b2cd70e`)

- Client profile: `client/src/features/Dashboard/tabs/client/ClientProfile.jsx`, shell `client/src/pages/DashboardPage.jsx`, kit `client/src/features/Dashboard/clientUi.jsx`, sidebar `client/src/features/dashboard-shell/DashboardSidebar.jsx`.
- Provider profile: `client/src/features/updatedDashboard/pages/Profile.jsx`, kit `client/src/features/updatedDashboard/ui.jsx`, shell `UpdatedDashboardLayout.jsx` / `UpdatedDashboardTopbar.jsx`, CSS `.ga-*` in `client/src/index.css:367-490`, Settings `pages/Settings.jsx`, `TimezoneSelect` `client/src/features/events/TimezoneSelect.jsx`.
- Admin profile: `client/src/features/Dashboard/tabs/admin/AdminProfile.jsx`.
- Routes: `client/src/config/routesConfig.js:436-440, 499-503, 639-642`; nav `client/src/features/dashboard-shell/navConfig.js:63,76-87`.
- APIs: `client/src/api/profile.js`, `client/src/api/authService.js`, `client/src/api/clientUserApis.js`, `client/src/api/providerPortalApi.js`, `client/src/api/serviceProviderApis.js`, `client/src/api/meta.api.js`.
- Server: `server/src/modules/auth/auth.routes.js`, `auth.controller.js`, `auth.validators.js`, `auth.service.js`; `server/src/modules/user/user.routes.js`, `user.controller.js`, `user.services.js`, `user.repository.js`, `user.mapper.js`; `server/src/modules/serviceProvider/serviceProvider.routes.js`, `.controller.js`, `.services.js`, `.validators.js`; `server/src/modules/verificationRequests/verificationRequest.mapper.js`, `.services.js`; `server/src/database/models/{user,userProfile,service_provider,providerSetting}.js`; `server/src/services/badge.service.js`.
- i18n: `client/src/i18n/locales/en/{client,provider,admin}.js` and `de`/`ar` mirrors; scripts `client/scripts/check-i18n.mjs`.
- Docs: `client/src/features/documentation/providerDocs.js:468-496`, `adminDocs.js`, `ActionDocs.jsx`.
- Tests: list in section 9; mocks `client/e2e/support/mocks.js` (profile/settings/verification mocks around lines 1550-1650, 1710-1735, 1910-1935, 2229-2236, 3144-3165 at reviewed revision).

### 11.3 Copy starter (EN; add DE/AR in same change)

- Client page title: `Your profile` · description: `Your account, relocation preferences and security.`
- Client read-only note: `Need to change your legal details? Contact support.` (link `/dashboard/report`)
- Relocation card: `Relocation profile` · empty: `Answer six quick questions so your dashboard can suggest the right next steps.` · CTA `Start onboarding` / `Edit answers`
- Verification card: `Identity verification` · none: `Not started` + `Open Verification Centre`
- Account & security: `Account & security` · `Login email` · `Change password` · fields `Current password`, `New password`, `Confirm new password` · `Update password` · success `Password updated.`
- Provider title/subtitle: `My Profile` · `Your public business profile and the private details Germany Assist uses for invoices and payouts. Account, password and notifications live in Settings.`
- Provider read-only notice (rep): `You are signed in as a team representative. Only the owner account can edit this business profile.`
- Provider badges empty: `No qualification badges yet. Add credentials in Verification Centre to earn qualification badges.`
- Provider completeness: `Profile setup` + `{done} of {total} complete`
- Provider copy link: `Copy public profile link` · copied `Profile link copied.`
- Admin title: `Profile` · description: `Your admin account details and profile photo.` · note: `Name, email and date of birth are managed on your account record.`
