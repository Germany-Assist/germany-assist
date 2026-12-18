---
name: site-design
description: Load when designing, building, restyling, or extending any Germany Assist page or component — the public site, auth flows, service catalog, booking path, or role-aware dashboard. Covers layout, navigation, design tokens, page patterns, responsive behaviour, accessibility, and the UX review pass on the React 19 + Vite + Tailwind v3 stack.
---

# Designing Germany Assist

> **Pair this with the global `frontend-design` skill.** Before planning any
> page, component or restyle, load `frontend-design` (installed in
> `~/.agents/skills/frontend-design/`, from `anthropics/skills`). It decides the
> aesthetic direction; this playbook decides the product constraints — tokens,
> stack, light/dark, i18n and accessibility. See `AGENTS.md` → "Frontend work".

This is the design playbook for the product: a relocation and service
marketplace where people moving to Germany find verified specialists for visas,
housing, jobs, and the administrative steps around them.

It mirrors `client/tailwind.config.cjs` and `client/src/index.css`; when they
disagree, the live code wins and both the code and this file get corrected.

## Stack (fixed)

- **Monorepo:** `client/` (React 19 + Vite 8) and `server/` (Express,
  Sequelize/PostgreSQL, Redis, Socket.io, S3 via LocalStack). Docker Compose
  runs the infrastructure.
- **Routing:** React Router v7. Every route is declared in
  `client/src/config/routesConfig.js` with a `handle` label, optional role
  restrictions, and lazy-loaded page components. Role filtering happens in
  `client/src/utils/routeUtils.js`; `App.jsx` renders the filtered tree.
- **Styling:** Tailwind CSS v3. Runtime theme tokens live in
  `client/src/theme-tokens.css`; utilities map to them in
  `client/tailwind.config.cjs`; global animations and the `@layer components`
  helpers live in `client/src/index.css`. There is no CSS-in-JS. **The product
  ships complete light and dark themes.** Colours resolve through CSS custom
  properties, so every `ink-*`/`paper-*`/`white` utility (and every semantic
  colour family such as `red-*` or `emerald-*`) flips with the `.dark` class on
  `<html>`. The choice is managed by `contexts/ThemeContext.jsx` (persisted in
  `localStorage` as `ga_theme`, defaulting to the OS `prefers-color-scheme`),
  applied before first paint by the boot script in `client/index.html`, and
  exposed through `components/ui/ThemeToggle.jsx` in the public header, auth
  headers and both dashboard shells. Do not add a second theme store or
  per-route theme classes. Any new surface must look correct in both modes; the
  browser E2E suite (`e2e/theme.spec.js`) covers persistence and route
  stability.
- **Data:** all HTTP calls go through `client/src/api/*` (axios), never from a
  presentational component. Cross-page state lives in `client/src/contexts/`
  (`AuthContext`, `ProfileContext`, `MetadataContext`, `NotificationContext`,
  `SocketContext`).
- **Language:** `client/src/i18n/index.jsx` exports `LanguageProvider`,
  `useLanguage()` and `useT()`. EN/DE/AR dictionaries live in that file; the
  selected language is persisted in `localStorage` (`ga_language`) and applied
  to `<html lang/dir>`. The global control is
  `components/ui/LanguageSwitcher.jsx`; it appears in the public header (and
  mobile menu), auth headers, both dashboard topbars and both dashboard
  sidebars. Add new copy through keys, not hard-coded strings, on
  public/auth/legal/home surfaces. **Every new string needs EN, DE and AR in
  the same change — follow `.agents/skills/translations/SKILL.md` and run
  `npm run i18n:check --prefix client` before committing.**
- **Auth guard:** `components/auth/RequireAuth.jsx` wraps every route with
  `roles`. A missing session redirects to `/signin?next=<path>`; the sign-in
  page passes that `next` back to `AuthContext.login` / `complete2faLogin`.
  `AuthContext` hydrates `user` after a refresh and commits the session
  synchronously before navigating. Do not add a second route guard or a second
  auth store.
- **UI libraries already installed:** `lucide-react` (primary icon set),
  `@heroicons/react` and `react-icons` (legacy), `framer-motion` (sparingly),
  `react-modal`, `react-toastify`, `react-select`, `chart.js`/`react-chartjs-2`,
  `@stripe/react-stripe-js`.
- **Commands (from repo root):**
  - `npm run dev` — server + client together.
  - `npm run build` — client production build (`vite build`).
  - `npm run lint --prefix client` — ESLint.
  - `npm run dbInit` — migrate and seed the database.
  - `npm run test:e2e --prefix server` — API end-to-end suite (real
    PostgreSQL test DB, `node:test` + `supertest`).
  - `npm run test:e2e:ui --prefix client` — browser end-to-end suite
    (Playwright, mocked `/api/**`; run `npm run build --prefix client` first
    because it serves the production build).
  - `npm run lint --prefix client` — ESLint.
  - Verify changes with lint, build, the API E2E suite, and the browser E2E
    suite. The API suite is the source of truth for backend contracts; the
    browser suite is the source of truth for public/client/provider journeys.

## Design language

**"Green-forward editorial on sage paper."** Resend (resend.com) remains the
typographic lineage — one sans voice for the interface, a high-contrast display
serif for big statements — but the light mode is a deliberate botanical world:
a deep sage canvas, chalk cards, visible green-tinted rules, and one forest
green action voice with disciplined ochre and river-blue support. Whitespace,
type scale, surface steps and hairline rules do most of the work — colour is
intentional, not decorative confetti. The product should feel like a precise,
expensive editorial product that happens to handle relocation.

- **Three typefaces, three jobs (hard ceiling):**
  - **Instrument Sans** (`font-sans`) for every piece of UI: body copy,
    labels, buttons, tables, forms, eyebrows, metadata and dashboard content.
    Weights 400–700 only.
  - **Instrument Serif** (`font-display`) — the sibling display face — for hero
    headlines and page statements only. **Hard floor 28px at every breakpoint;
    prefer ≥32px** for new or resized display statements. Italic is only the
    secondary clause of a display headline, coloured `brand-700`, not body copy.
    Never used for card/spotlight titles, legal subsection headings, prices or
    anything below 28px.
  - **Geist Mono** (`font-mono`) — **data only**: IDs, reference/order numbers,
    timestamps, durations, file names, keyboard keys, inline code, compact
    numeric data at 12–13px. Never for navigation, buttons, eyebrows, footer
    prose, generic card labels, form labels or body copy. No uppercase tracked
    micro-labels; sentence-case sans labels at 11–12px are the default.
  - Numeric tables/KPIs use Instrument Sans with `tabular-nums`.
- **Identity motifs (use sparingly — they make the product ours):**
  - The **relocation plan card** is a product panel, not a marketing card: a
    mono top bar (`relocation.plan`), three dots, a hairline divider system, a
    thin progress bar, green check circles, and a quiet mono status. It appears
    in the hero and can be reused wherever progress is the point.
  - **Verification signals** — a green check in a white circle or a hairline
    pill reading "Verified specialist". Only show a verification signal when
    the backend actually says the account is verified.
  - The **provider chip over imagery** on service cards: forest-green/95 pill
    with fixed-white text in sentence case (11px semibold sans), never mono
    uppercase.
  - **Status labels** — a small dot plus a sentence-case sans label. Colour is
    always paired with text, never the only signal.
  - A **masked dot grid** behind the hero only. The rest of the page is sage
    `paper` or the `paper-subtle` band; raised cards and controls are chalk
    `white`, never literal `#FFFFFF`.
  - **Trust strip** on the guest home: three hairline-divided columns on a
    `paper-subtle` band with green sans `01 / 02 / 03` numbers (12px
    semibold) and green icon circles. No floating cards, no logos we do not have.
- **Shape:** `rounded-2xl` cards and panels, `rounded-lg` inputs and app
  controls, `rounded-full` for marketing buttons, pills and avatars. Structural
  edges are 1px `border-paper-line`; unfilled controls use `border-ink-300`;
  quiet non-interactive chrome uses `border-ink-200`. Shadows are nearly
  absent: deep-green-black `shadow-soft`/`shadow-lift` are allowed only on the
  floating hero product panel, popovers, account menu, consent banner and
  modals — never on ordinary grid cards, never coloured, never glassmorphism,
  never a 2px hover lift.
- **Type behaviour:** headings are tight (`tracking-[-0.01em]`) and deep
  green-black; body is `text-[15px]`/`16px` with `leading-relaxed` in
  `ink-600` (muted `ink-500`); sentence-case labels replace uppercase tracked
  micro-labels. **Type floor:** no functional or content-bearing UI text below
  **11px** — badges/eyebrows may be `11px` semibold sentence case,
  helper/metadata labels are `12px` where practical, form labels ≥13px, body
  public 15–16px / dashboard dense 13–14px. Compose sections as
  `eyebrow → display heading → one paragraph → action`, separated by
  `border-paper-line`.
- **Colour:**
  - Primary action: **forest green** (`bg-solid text-on-solid`, `#14532D` on
    light / leaf green on dark) with hover `solid-hover`. Secondary: chalk
    `bg-white` with an `ink-300` control border. Links and eyebrows are green
    (`brand-700`/`brand-800`), not blue or black.
  - Page: deep sage `paper` (`#DCE6D7`) so chalk cards read as raised without
    shadows; cards/inputs/popovers/header/sidebar/topbar are chalk `white`
    (`#FBFCF6`, **not literal white**). Section band/footer/provider canvas is
    `paper-subtle` (`#CBDAC8`); hover/inset is `paper-muted` (`#BACEBC`);
    structural border `paper-line` (`#6C8C77`); control border `ink-300`
    (`#627F6C`). Headings `ink-950`/`ink-900`; body `ink-600`; muted
    `ink-400`/`ink-500` (`ink-400` never on `paper-subtle`; use `ink-500`).
    `ink-300`/`ink-200`/`ink-100`/`ink-50` are never text colours. Pure
    `#FFFFFF` only via `fixed-white` on photography or fixed dark brand panels.
  - Dark mode: unchanged palette — true black page (`#000000`), raised
    surfaces `white` (`#0B0F0D`), leaf-green primary actions with dark labels,
    and the same green-tinted ink scale inverted. New tokens carry explicit
    dark values; existing dark values stay frozen.
  - `accent` (`#1C657F`, soft `#DCE9F0`) is **river blue** for info callouts,
    informational badges and the service spotlight card. `accent-warm`
    (`#8A4E0E`, soft `#F7EAD2`) is **warm ochre** for ratings/new/path sample
    and pending/warnings. Both are supporting roles only — never a filled
    primary button and at most one supporting accent moment per region.
  - Semantic states: green = verified/approved/live/success, amber =
    pending/rating, red/rose = rejected/refunded/error/destructive, blue =
    informational. Tints are visible (retuned 50/100/200 ramps), never white.
  - Gradients are still out of brand surfaces. The only exceptions are
    functional overlays (image scrims) and the masked dot grid. No glassmorphism
    or blurred chrome: the public header is solid `bg-white` with
    `border-b border-ink-200`. `sky-*` and `slate-*` classes are migration
    debt: converge on `ink-*`, `paper-*`, `brand-*` and the semantic families
    whenever you touch a file.
- **Layout:** public pages use `max-w-[1240px] mx-auto px-4 sm:px-6` with
  `py-16 sm:py-24` section rhythm. The guest hero is a two-column grid from
  `lg` with the headline on the left and the plan panel on the right, stacking
  to one column on phones. Auth uses a black brand panel (serif statement +
  numbered sans feature list) from `lg` and a 400px form column. Dashboards use
  a white sidebar with a hairline border, a white topbar, and a pale-mint
  `paper-subtle` canvas.
- **Tone of copy:** plain, confident English for an international audience.
  Gloss German administrative terms on first use (Anmeldung, Blue Card,
  Sperrkonto) instead of assuming knowledge. Be precise about what is
  included, who does it, and how long it takes. No invented statistics,
  approval guarantees, response times, or review counts — if the number is not
  in the data, it does not ship.
- **One primary action per screen:** on the guest home that is "Explore
  services" (green pill); "Get started free" is a green underlined text link.
  On a service profile it is "Book" / "Request". On auth it is the submit
  button. Destructive actions (cancel, refund, delete, dispute) use red and
  never appear as the filled primary next to a neutral action.

## Design tokens (`client/src/theme-tokens.css`, `client/tailwind.config.cjs`)

Token values are **space-separated RGB channels** so Tailwind can compose
alpha (`rgb(var(--ink-900) / 0.10)`). `:root` declares light, `.dark` declares
dark; both are loaded before the app mounts.

- **Ink scale** (`ink-50` … `ink-950`): green-tinted neutrals. Light roles:
  `ink-950` display heading, `ink-900` heading/primary, `ink-800` body default,
  `ink-700` strong body, `ink-600` body, `ink-500` muted/meta on subtle,
  `ink-400` quietest text on paper/chalk (`#4A6554`; never on subtle),
  `ink-300` interactive control borders/icons only (`#627F6C`),
  `ink-200` quiet chrome/icons only (`#8CA792`), `ink-100` inset line/progress
  track, `ink-50` quiet wash/disabled surface (not text). The dark theme
  reflects the scale (`ink-900` → near-white, `ink-50` → near-black).
- **Action tokens:** `solid` / `solid-hover` / `solid-strong` /
  `on-solid` are the primary-action family (light: `#14532D` / `#0F3F22` /
  `#052E16`; dark leaf green). `brand-50…950` is the green accent ramp for
  links, eyebrows, active nav and tinted panels (light `brand-700 #155A36`,
  `brand-800 #124D2A`).
- **Paper scale:** light: `paper` sage canvas `#DCE6D7` (L*≈90 — intentionally
  deeper than benchmark near-whites, do not lighten back toward `#F4F7F5`),
  `paper-subtle` band/footer/provider canvas `#CBDAC8`, `paper-muted`
  hover/inset `#BACEBC`, `paper-line` structural hairline `#6C8C77`, and
  `white` chalk raised surface `#FBFCF6`. Canvas → chalk is **1.25:1**,
  subtle → paper **1.13:1**, `paper-line` on paper **2.89:1** / on chalk
  **3.60:1**; `ink-300` control borders are **3.43:1** on paper / **4.27:1**
  on chalk / **3.02:1** on subtle. Dark: true black canvas, charcoal raised
  surface (`#0B0F0D`).
- **Literal tokens:** `fixed-white`/`fixed-black` stay the same in both themes.
  Use them only for chrome that sits on photography or a fixed dark brand
  panel (lightbox controls, media scrims, `SigninLeftPanel`). `black` is also
  literal so overlays stay dark.
- **Semantic families:** `red-*`, `amber-*`, `emerald-*`, `zinc-*`, etc. are
  backed by variables and reflected in dark mode: tints (`50`–`200`) become
  dark surfaces, labels (`600`–`950`) become light, and `400`–`500` stay mid so
  muted text remains legible.
- **Legacy aliases:** `light-*` and `dark-*` now resolve to the paper/ink
  tokens so older screens follow the theme instead of pinning a light palette.
- **Never hard-code a hex value in a component.** Inline styles must use
  `rgb(var(--token))` (and `rgb(var(--token) / 0.1)` for alpha). Canvas
  libraries (Chart.js) cannot resolve variables, so read the computed token
  values at render time and recompute when `resolvedTheme` changes — see
  `features/analytics/components/AnalyticsChart.jsx`.
- `accent` / `accent-soft` (river blue `#1C657F` / `#DCE9F0`) and `accent-warm`
  / `accent-warm-soft` (ochre `#8A4E0E` / `#F7EAD2`) follow the role map above;
  they are supporting accents, never primary actions or decorative confetti.
- Fonts: `font-sans` (Instrument Sans), `font-display` (Instrument Serif),
  `font-mono` (Geist Mono, data only). CSS variables `--font-sans`,
  `--font-display`, `--font-mono` live in `:root`; `font-outfit` is a legacy
  alias for Instrument Sans. Loaded in `client/index.html` from Google Fonts.
  Inter is retired.
- Motion: `animate-float`, `animate-shimmer`, `animate-marquee`,
  `animate-pulse-ring`, `animate-loading-bar`, plus the page-level
  `animate-fade-up`, `animate-fade-in`, `animate-slide-in-left`,
  `animate-alert-in`, `animate-count-up`, `animate-feat-in`, `animate-pop`,
  `animate-shake`, `stagger-1…8`, and `ease-elegant`. Respect
  `prefers-reduced-motion` (the global stylesheet already disables the named
  animations; use `motion-reduce:` for anything new).
- **Component classes** (use these before re-deriving utilities):
  - `eyebrow`, `display`, `display-xl`, `display-lg`
  - `btn`, `btn-primary`, `btn-secondary`, `btn-ghost`, `btn-danger`,
    `btn-square`
  - `link-underline`, `surface`, `surface-quiet`, `field`, `meta`, `rule`
  - `spinner`, `custom-scrollbar`, `no-scrollbar`, `ga-page-enter`,
    `ga-modal-dialog`, `ga-modal-body`
- Do not add raw hex values in new components. The remaining `#024CEE`-era
  values are migration debt; the `sky-*`/`slate-*` scales are no longer the
  brand. Use `ink-*` and `paper-*` for new work, and migrate legacy classes in
  the file you are already editing.

## UX rules (product-wide, non-negotiable)

1. **One primary action per screen.** A secondary CTA is an outline or a text
   link. Do not render "Sign up" and "Get started" and "Create account" as
   three filled buttons on the same view.
2. **Say it once.** Navigation belongs in `NavigationBar`; legal/company links
   belong in `FooterSection`; an explanation belongs on the page that owns the
   feature. Never repeat the same promise in the hero and again in a body
   section, and never print the nav links as a second chip row.
3. **Cap the guest home at three sections:** hero, trust strip, service
   discovery. A new home idea either replaces one of these or lives one level
   deeper (e.g. a category page). Signed-in users are routed to the dashboard
   (`/dashboard`), which has its own shell — do not stack the marketing hero on
   top of it.
4. **Every public destination is one decision away.** Home, Services, Jobs,
   About, Sign in, and Sign up are reachable from the header (and from the
   footer where appropriate). New top-level pages update `NavigationBar`,
   `FooterSection`, and `routesConfig.js` together — no orphans.
5. **Auth is a page, not a modal.** `/signin`, `/signup` (one-screen role
   chooser), `/signup/client`, `/signup/freelancer`, `/signup/company`, and
   `/forgot-password` are the canonical entries; `/signup/individual` and
   `/signup/provider?subRole=freelancer|company` stay as working aliases.
   Signup is account details → verify email → finish profile in the dashboard.
   Password signups create **no session** before email verification (ADR 0016):
   after verifying, the user is handed off to `/signin?next=<postVerifyPath>&verified=1`
   and signs in; Google signups are verified at creation and keep their session,
   continuing directly. Sign-in shows a verify-your-email state with a resend
   action for unverified accounts (coded `EMAIL_NOT_VERIFIED`), and RequireAuth
   redirects authenticated-but-unverified users to it. Preserve role-aware
   redirects and the return path after sign-in.
   The nav shows "Log in / Sign up" when signed out and the
   avatar/notifications when signed in.
6. **Progressive disclosure for catalogs.** Services are searched and filtered
   before they are paginated (9 per page, debounced search, category and price
   filters, sort). Dashboards reveal detail through tabs and expandable rows,
   not by showing every panel at once. When a filter is active, say what is
   showing and how many matched.
7. **A card answers one question.** A service card answers "is this the right
   provider for my problem?" — image, provider, title, short description,
   rating, price range, and one action. Do not turn it into a finance table.
   Dashboard metric cards answer "how much / how many, and is that good?"
8. **No horizontal scroll at 320px.** `document.documentElement.scrollWidth`
   must not exceed the viewport. The global `overflow-x-hidden` on `body`
   hides bugs; find the widening element and fix it. Watch `whitespace-nowrap`
   / `truncate` inside flex rows, long emails and IDs, wide tables, and
   dashboard grids. Tables and icon rows may scroll only inside a
   `min-w-0 overflow-x-auto` wrapper.
9. **Target sizes:** buttons, icon buttons, and chips are at least 44px tall
   (`h-11`/`min-h-11`); standalone text links used as actions get
   `inline-flex items-center min-h-9`. Inline links inside a sentence are
   exempt. Keep the visible `focus-visible` outline on every interactive
   element (`outline-2 outline-offset-2 outline-ink-900`).
10. **Feedback in place.** Every async action renders its result where the
    action was: `role="status"` for progress/success, `role="alert"` for
    failure, and a disabled, relabelled button while pending ("Saving…",
    "Sending…"). Page-level confirmations may use `react-toastify`, but form
    errors belong next to the field. Confirmations name the email or record
    that changed.
11. **Empty states must earn their space.** One honest sentence plus the
    action that fills the space ("No services match these filters — clear
    filters"). Never render a decorative empty card when the page already says
    the same thing. Loading uses skeletons that match the final layout, not a
    full-page spinner on a content page.
12. **The mobile header stays learnable.** On the public header the permanent
    desktop nav starts at **`xl` (1280px)**; below `xl` the nav is a sticky
    `h-16` white bar with a 44px menu button that has `aria-expanded`,
    `aria-controls`, and a changing `aria-label`. Dashboard shells keep their
    own breakpoints. The account entry (avatar or Log in / Sign up) is always
    visible and never scrolls away. The open menu closes on link click, Escape,
    and outside interaction. The header is a three-part flex/grid row (logo,
    nav centered in the space in between, controls) — never absolutely center
    the nav over the controls, and check 1024/1180/1280/1440 in EN/DE/AR for
    overlap. The guest header "Get started" is a quiet underlined link with a
    44px hit area, not a second filled primary; on the guest home only
    "Explore services" is filled. Logo links (header and footer), the theme
    toggle, language select, guest CTA and footer links are all at least 44px
    tall (44×44 for icon/logo controls).
13. **Role-aware means honest.** Never show an action the current role cannot
    perform. Hide role tabs and route guards together. A client should not see
    "Manage timelines", and an unverified provider should see the verification
    step, not a working payout form: email-unverified accounts are gated to the
    sign-in verification-pending state with its resend action (ADR 0016), while
    identity-unverified providers see the setup card and Verification Centre —
    never a working payout form. Empty admin panels say "No records yet",
    not a fake number.
14. **Money and status are literal.** Use EUR formatting with the data's real
    currency. Order, payment, dispute, and verification labels map to backend
    enum values; do not invent intermediate states. Never claim escrow,
    instant approval, or guaranteed timelines that the system does not
    implement. Funds settle to the platform Stripe balance and provider payouts
    are an internal ledger plus manual admin transfer, so guest-facing copy
    says the payment is **protected until delivery is confirmed** (released
    after the 14-day review window if no dispute is raised) — never "escrow",
    "Treuhand" or custody wording. Public/legal copy beyond the guest home is a
    separate product/legal follow-up.
15. **Accessibility floor:** one `<h1>` per page, a skip link on long pages,
    landmark elements (`header`/`nav`/`main`/`footer`), labelled form controls,
    `aria-hidden` on decorative icons, `aria-live` for dynamic counts,
    colour never as the only signal (pair status dots with text), and visible
    focus order that matches reading order. Logo/icon links, theme toggle,
    language select, consent buttons and footer links meet the 44px target
    floor; no functional UI text is below 11px.
16. **First-visit consent stays out of the way.** The analytics consent surface
    is a compact card inset 12px from the bottom and sides on phones and a
    24rem bottom-right card from `sm`; it must not intersect the hero primary
    CTA or the hero signup link at 320×780 / 390×844 and must clear the plan
    card at 1440×900. On `/service/:serviceId` below `lg` it is offset above
    the sticky booking bar (71px + 12px + safe-area) so both stay reachable;
    the offset is scoped to that route only. On `/dashboard` routes the
    persistent Privacy settings entry lives in the shared `DashboardSidebar`
    footer (44px, opens the same dialog) for every role; the consent component
    renders no floating trigger there so it never covers sidebar or page
    controls. Accept, Decline and Close stay ≥44px and equally reachable;
    Privacy is linked; tracking remains off until acceptance and the decision
    persists in `ga:analytics:consent:v1`.

## Verified product rules (November 2026)

These were implemented and covered by the API and browser E2E suites; keep them
true in new work.

- **Money is EUR end-to-end.** Stripe uses `currency: "eur"`, client/payout
  defaults are `eur`, and UI formatting uses `Intl.NumberFormat("de-DE", {
  style: "currency", currency: "EUR" })` (e.g. `49,00 €`). Never show `$`.
- **No fabricated screen data.** Verification Centre, Finance payout details,
  active sessions, provider profiles and dashboards read real APIs or show an
  honest empty/unavailable state. Do not restore the old mock documents,
  "Deutsche Bank ···4821" placeholder, fake rejection alerts or invented
  partner logos.
- **Roles are complete.** `service_provider_root` **and**
  `service_provider_rep` can use the provider portal. Route `roles` arrays must
  include both. Guests hitting a private route go to `/signin?next=…`, not a
  blank shell or 404.
- **2FA is real TOTP.** Providers enrol through `/settings/provider/2fa/setup`
  → `/enable` → `/disable`; password login returns
  `{ requires2fa, challengeToken }` and completes through `/auth/login/2fa`.
  Challenge tokens must never be accepted as normal bearer tokens.
- **Booking requires a session.** `Book Now` and the favourite control route
  guests to `/signin?next=<current path>`; authenticated actions show inline
  `role="alert"` errors and refresh purchased state after success.
- **Two themes, persisted, no flicker.** `ThemeContext` resolves
  `light` / `dark` / `system`, writes `ga_theme`, toggles `.dark` on `<html>`,
  updates `color-scheme` and the `theme-color` meta tag, and follows OS changes
  while on `system`. The boot script in `index.html` reads the same key before
  first paint so no route flashes the wrong theme. Every shell, dashboard,
  modal, form and chart must be checked in both modes; `ThemeToggle` lives in
  the public header, auth headers, both dashboard topbars and both dashboard
  sidebars. Add a browser test when a new surface introduces theme-specific
  styling.
- **Theme is not colour-only.** A status, error or verification signal must
  still pair colour with text or an icon in both themes; the reflected palette
  changes the hue lightness, not the meaning.
- **Language is always reachable.** The `LanguageSwitcher` must be present in
  the public header, auth headers, and both dashboard shells. Switching updates
  `<html lang>` and `dir`, persists in `ga_language`, and must not introduce
  horizontal scroll in RTL at 320px.
- **Signed-in home is personal.** Query the role's real APIs and show that
  user's orders, balances, approvals, unread chats or next actions. The guest
  hero and signup CTA must not appear to a logged-in visitor, and the public
  service grid only appears for guests and clients — providers and admins work
  from their own listings.
- **Every shell has an exit.** Both dashboard shells live under `/dashboard`
  (role-aware routing) and expose a visible "Home" link in the topbar and
  sidebar footer, leading to the role-aware Home (`/`).
- **One account menu everywhere.** The signed-in avatar in the public header
  and in the top-right of both dashboard shells (client/admin and provider)
  opens the same shared `AccountMenu` with Profile (`/dashboard/profile`),
  Dashboard (`/dashboard`), Home (`/`) and Sign out, for every role including
  `service_provider_root` and `service_provider_rep`. Never replace it with a
  one-off profile link or button in a shell.
- **Mobile is a first-class layout.** Every page must pass 320px with no
  horizontal scroll; both dashboards use an accessible off-canvas drawer with
  Escape/outside close; auth headers and OTP rows must fit 320px.
- **Provider search/pagination are server-backed.** Orders pass `search` to the
  API; services use API `total`/`totalPages`; notification/client lists state
  when they are page-scoped.
- **Legal routes exist and are linked.** Terms, Privacy and Imprint are real
  pages with template placeholders; the footer and sign-up consent link to them.
- **Tests are part of the feature.** Add API coverage for new endpoints and
  permissions, and a browser spec for every new public/client/provider journey.

## Navigation and product model

Keep this mental map; new features fit inside it rather than becoming a new
top-level tab.

**Public site**

- **Home** (`/`) — guests get the marketing hero, trust strip and the
  discovery section: category rail, compact latest/offer/event spotlights and a
  filtered service grid. Signed-in clients get `ClientServicesSection` plus the
  same discovery section — a compact "Your current services" row first, then
  categories and services; they do not get the dashboard-style greeting,
  quick links or recent-orders panels. Providers and admins get
  `features/home/SignedInHome.jsx` instead: a personalised greeting, role
  label, live stats from their APIs, next actions, quick links and recent
  orders. Unread conversations come first for providers. The public catalogue
  is for guests and clients choosing a service; providers and admins do not see
  it. Clients land here after sign-in; providers and admins land on
  `/dashboard`. Never show the guest signup CTA to a signed-in user. Signed-in
  header nav drops About and the Jobs placeholder and adds Dashboard.
- **Signed-in header** — Home, Services, Events and Dashboard for providers
  and admins; clients also get Relocation Plans. Guests keep Home, Services,
  Relocation Plans, Events, About and the "Soon" Jobs link. Both signed-in
  dashboard shells keep a visible "Home" exit in the topbar and a labelled Home
  row in the sidebar footer. The account avatar opens the same shared
  `AccountMenu` in the public header and in both dashboard topbars.
- **Services** (`/services`) — the catalog: search, category and rating
  filters, sort, result count, active-filter chips, three-column card grid,
  API-meta pagination, empty/error/skeleton states. Deep links use `?category=`.
  Do not offer a price filter until the service list API supports price
  filtering; the current API orders by service columns only.
- **Service profile** (`/service/:serviceId`) — provider, gallery, description,
  format/specialisation/requirements when present, variants or timelines,
  reviews, and the booking sidebar, with `FooterSection` below main. Actions
  are role-aware: guests and clients get Book now / Ask / Favourite; a client
  who owns an option sees its real order status, next step and `View order` /
  `Open timeline` (provider card says `Message about your order`); a provider
  owner sees an owner bar (`You're viewing your public listing`, Back to
  workspace, Edit service only when permitted) and no buyer actions; another
  provider sees a client-only note; admins see `Admin preview` + Open admin
  view; all roles keep Share. Do not render buyer CTAs while the profile is
  hydrating. Guest booking and favourites redirect to `/signin?next=…` and
  preserve the selected `?option=` query; prices are EUR; payment is an
  accessible dialog. The booking panel carries the compact "How booking
  works" payment-protection/3-day acceptance/14-day review block and a terms
  link. On phones the sticky bottom bar shows the selected option label and
  price with a `Change` button opening an accessible option sheet (focus trap,
  Escape, focus restore); it is the single filled primary action on mobile
  (in-flow primary is desktop-only, URL tracks `?option=`). Reviews show an
  explicit h2 heading, use the real `totalReviews` count, show an honest
  unavailable + retry state when the count is positive but the list is empty,
  never "No reviews yet" with a positive count, and use an outline review
  prompt. Page chrome stays visible during loading (layout-matched skeleton)
  and for in-page error/404 states with retry/browse; do not refetch the
  service on language switch. Titles include the service name and localized
  category; category and subcategory labels are localized, delivery days use
  Intl unit formatting, and RTL flips forward arrows, uses logical spacing and
  `<bdi dir="ltr">` around EUR amounts. Role variants exist at
  `/admin/service/:id` (admin) and `/dashboard/services/:serviceId` (provider
  service console). The legacy `/provider/service/:id` URL is a permanent
  redirect into the console.
- **Provider profile** (`/service-provider/:providerId`) — public bio,
  conditional verified badge, rating/reviews, services, share, and
  client-only "Message provider". Do not expose private contact fields unless
  the provider has opted in.
- **Legal** (`/legal/terms`, `/legal/privacy`, `/legal/imprint`) — shared
  header/footer, one `<h1>`, visible "Last updated", and clearly marked
  template placeholders for company/legal review. Never invent registration
  numbers or addresses.
- **Jobs** (`/jobs`) — currently a `MaintenancePage` placeholder and labelled
  "Soon" in the nav. Keep that label until the feature is real; do not
  deep-link it from marketing copy.
- **About** (`/about`) — founders, values, contact CTA.
- **Auth** — `/signin`, `/signup/role`-chooser entry, `/signup/client`,
  `/signup/freelancer`, `/signup/company` (legacy aliases `/signup/individual`,
  `/signup/provider?subRole=`) and `/forgot-password`. Sign-in uses the
  split-panel layout and supports a TOTP second step; signup uses the
  progress-shell layout described under Auth pages.
- **Footer** — Company (About, Services, Events, Jobs), Legal (Terms, Privacy,
  Imprint). Add new legal/contact pages here, not in the header.

**Signed-in surfaces**

- `/dashboard` — the role-aware dashboard shell. Client tabs are real:
  General (live overview), Orders (list + `/dashboard/orders/:orderId` detail),
  Disputes, Messages, Favourites, Notifications, Events, Profile. Admin has a
  live General overview plus users, services, orders, finance, providers,
  verification, notifications, profile. Provider legacy tabs remain for
  compatibility; do not add new provider features here. The topbar always
  exposes a "Home" link and the sidebar footer repeats it.
- `/dashboard` — shared by the client/admin shell and the service-provider
  shell; role-based route filtering picks the correct tree. Providers get the
  mobile drawer + desktop sidebar, topbar, and grouped nav: Overview, Work,
  Finance, Account, Help. Real features: Dashboard, Messages, Notifications,
  Orders (+ `/orders/:orderId`), My Services (+ `/services/new`,
  `/services/:id/edit`), Disputes, Events (My events and Past sessions tabs),
  Clients, Finance,
  Profile, Verification Centre, Settings, Guide. `service_provider_root` and
  `service_provider_rep` both have access. The topbar and sidebar footer both
  link to Home (`/`); keep a visible escape hatch from every dashboard shell.
- `/timeline/:timelineId` — the client timeline feed: provider updates are
  highlighted with a provider badge, sorted newest first, with inline comment
  threads and replies. `/provider/timeline/:id` resolves the owning service and
  redirects into the provider timeline workspace below.
- `/admin/service/:id` — admin service review.
- `/dashboard/services/:serviceId` — provider service console: compact
  thumbnail, enrollments/active/revenue/rating metrics, enrolled-people table
  with message and order links, tier cards with seats and an Open timeline
  action, plus `Current timelines` / `Previous timelines` buttons, and listing
  actions (edit, pause, submit for review, share, public page).
  `/provider/service/:id` redirects here.
- `/dashboard/services/:serviceId/timelines` — timeline index with Current and
  Previous tabs; ended and archived timelines land in Previous.
- `/dashboard/services/:serviceId/timelines/:timelineId` — Patreon-style
  timeline workspace: tier header and capacity, Updates and Members tabs, a
  post composer with pinning, the update feed (newest first, provider posts
  highlighted) with inline comment threads the provider can reply to, and a
  member table with message/order actions.

Rules for new pages:

1. Add the route to `client/src/config/routesConfig.js` with a `handle` label
   and `roles` when it is not public. Wire lazy loading and `Suspense` the same
   way as its neighbours.
2. Add the nav entry in the right shell (public header/footer, dashboard tab
   group, or provider portal section) before styling the page.
3. Match the closest existing page pattern; do not invent a new shell for one
   screen.
4. Keep query-param deep links (`?category=`) working and shareable.

## Page patterns

- **Guest home (`/`)** — three sections. Hero: sans sentence-case eyebrow pill,
  a `display-xl` serif headline with an italic `brand-700` clause (fluid
  `clamp(...)` sizing so the German headline keeps the primary CTA inside
  1440×900), one-sentence explanation, green pill CTA + green underlined text
  link, a sans proof row, and the chalk relocation plan panel on the right over
  a masked dot grid. On phones the hero and plan card use compact spacing (plan
  footer hidden below `sm`) to keep discovery within reach. Then the trust
  strip (three hairline-divided numbered columns: reviewed services, protected
  payments, free live events). Then the discovery section: a horizontal
  category rail (real catalogue categories plus All and Events; fixed ~100px
  tiles whose labels wrap onto two lines, 4px inset so focus rings are not
  clipped, and visible 44px prev/next chevrons only when the rail overflows),
  a compact three-card spotlight row (latest/new listing, **service
  spotlight** — neutral wording, never "service offer" — and next live
  session; a swipeable rail on phones, three-up from `md`), the filtered
  service or event grid, and the path spotlight below it. The event spotlight
  renders a skeleton while events load and an explicit "Events unavailable" +
  Retry / Browse events state on failure; "No sessions scheduled" appears only
  after a successful empty response. Service counts report the unique rendered
  cards (spotlights + grid, never duplicated); the discovery header link keeps
  the active category (`/services?category=<title>`) and the Events view links
  "View all events" to `/events`. The services error status line is "Services
  unavailable" while the alert panel owns the title/body/retry. On phones
  (`<sm`) the grid is capped at **4 unique cards** followed by a full-width
  "View all {count} services" CTA (filtered variant keeps the category); tablet
  and desktop keep up to 8. Category selection updates `?category=<title>` on
  `/`; `?category=events` switches the grid to upcoming events. The path
  spotlight uses condensed select labels (profession, country, goal short
  labels) with the goal description rendered as helper text linked through
  `aria-describedby`. Keep the hero honest and scannable; no autoplay carousel,
  no video, no second marketing section. Hero, trust strip and discovery copy
  use payment-protection wording from the copy contract — no escrow, no
  "library" for guests; event-card accessible names come from visible card
  content (title, date/time, Free, host), not a title-only `aria-label`.
- **Client home (`/`)** — no dashboard panels. It opens with
  `ClientServicesSection`: a compact "Your current services" row of active
  orders (title, status, amount, booked date) with a "View all orders" link and
  an honest empty state. The discovery section follows, with the same category
  rail, spotlights and grid; the "Browse services" action scrolls to the
  discovery heading. The page has one `<h1>` ("Your current services").
- **Services (`/services`)** — editorial page header (`eyebrow → display
  heading → paragraph`, bottom hairline), a hairline filter bar with a search
  field and pill filters (black when active), 9 cards, pagination, dimmed grid
  while re-fetching, skeleton cards on first load, and an empty state with a
  clear-filters action. Filters reset pagination to page 1.
- **Service card** — chalk card with `border-paper-line`, compact image (144px
  tall) with fixed-white provider chip (sentence-case sans), 15px medium title,
  two-line description, amber rating stars with `tabular-nums`, hairline footer
  with tabular price + arrow circle. The home discovery grid is four-up from
  `xl`, three-up from `lg`, and two-up from `sm`; the services catalogue stays
  three-up. Hover darkens the border; no lift, no coloured shadow.
- **Service profile (`/service/:serviceId`)** — breadcrumb bar under the main
  header, a left-aligned `display-lg` title and provider sans meta line, then a
  two-column layout: a content column with the media, description and reviews,
  plus a 380px sticky booking panel on `lg`. The gallery is adaptive (one
  image fills the slot; extra images sit in two side tiles; no empty tiles),
  is capped around 380px tall, and disappears entirely when the service has no
  media. Keep vertical spacing above the gallery tight enough that at 1440×900
  the booking panel starts at or above 420px and the full `Book now` button
  bottom stays at or below 900px in EN/DE/AR without shrinking the `display-lg`
  H1. On phones the sticky bottom bar is the single filled primary purchase
  action: it shows the selected option label and price (with `<bdi dir="ltr">`
  around EUR amounts) and a ≥44px `Change` control opening a focus-trapped
  option sheet; the in-flow primary is desktop-only, URL `?option=` keeps the
  selection through sign-in, and loading/access-error states never show
  `Book now`. The price shown must match the selected variant or timeline.
  Booking CTA is a full-width green pill; secondary actions are hairline pills.
  Keep the payment-protection block, localized format/specialisation/
  requirements facts (omit empty ones), visible provider-profile link, footer
  legal links, `main#main-content`, and the accessible booking panel label.
- **Service creation wizard** — numbered steps with `WizardProgress` (basics,
  type & pricing, media, preview, review), a live preview beside the form on
  `lg`, back/next with validation per step, and a truthful summary before
  submit. Never lose entered data on step change.
- **Auth pages** — Sign-in uses a split layout: a fixed dark-green brand panel
  (`SigninLeftPanel`) with a fixed-white serif statement, one-sentence
  explanation and a numbered sans feature list; alongside a 400px form column
  on sage `paper` with chalk inputs. One submit action per page, inline field
  errors, disabled pending state, and a clear link back to sign-in. Use
  `field` for inputs and `btn-primary` (full width) for submit.
- **Signup pages (`/signup`, `/signup/client|freelancer|company`)** — one role
  card chooser (`Client`, `Freelancer`, `Company or organisation`) routes
  straight to a three-step progress shell: Account details → Verify email →
  Finish profile (completed from the dashboard). The shell is a 64px header
  with 44px logo and sign-in targets, a pale-mint progress `<nav>` sidebar on
  `lg+` (`ol` with `aria-current="step"` and role-specific trust items), and a
  compact persistent progress bar with a 44px drawer trigger at the top of
  `<main>` on mobile — never a floating action button. The mobile drawer is a
  focus-trapped dialog that closes on Escape/overlay, restores focus, and is
  `invisible` + `inert` off-screen in both LTR and RTL. Each step has one serif
  `<h1>` (`clamp(32px, 4vw, 40px)`) with a `Signing up as {role} · Change role`
  chip, `field` controls with `placeholder:text-ink-500`, and one primary
  action. Account creation posts firstName/lastName/email/phone/nationality/
  countryOfResidence (+ companyName) with the password and consent, then
  navigates to `?step=verify`; no
  email/password confirmation field, no sensitive document upload, and no
  interview or "Almost there" interstitial. Non-sensitive fields persist in
  `sessionStorage` under `ga:signup-draft:v1` (passwords are never stored and
  trigger a beforeunload guard), the verify step accepts a pasted 32-hex code
  or verification link (`?token=`) and — for password signups, which hold no
  session (ADR 0016) — hands off to `/signin?next=/onboarding&verified=1`
  (client) or `/signin?next=/dashboard&verified=1` (provider); Google signups
  adopt their returned session and continue directly to `/onboarding`
  (client) or `/dashboard` (provider). Verification email uses brand green
  `#166534` with a readable code line and 24-hour expiry.
- **Dashboards** — sidebar + topbar (`bg-white`) + sage `paper` canvas (provider
  portal keeps `paper-subtle` canvas with chalk `.ga-card` panels). All three
  roles share one rail (`features/dashboard-shell/DashboardSidebar.jsx`, rows
  from `navConfig.js`): the signed-in account switcher at the top, icon + label
  rows in unlabelled groups divided by hairlines, the active row a rounded
  `paper-muted`/`brand-50` pill, and a quiet icon footer (home, help, Privacy
  settings, sign out, language, theme). Privacy settings opens the analytics
  consent dialog; never render a floating consent trigger over dashboard
  chrome. Both dashboard topbars mount the shared `AccountMenu` on the
  right for every role. The Messages and Notifications rows show their unread
  count as a compact solid pill at the row end only while above zero (capped at
  `99+`, labelled "{count} unread"), updated from the shared notification and
  message contexts and cleared when alerts or threads are marked read.
  There is no collapse control; the mobile drawer keeps
  labels, closes on link click, Escape and overlay, and the language switcher
  stays reachable. Tables use `MultiUseTable`/`DynamicTable` with a sticky header, a
  scroll container on phones, and status badges; filters live in
  `FilterContainer`. Metric cards lead with the number and one label in
  Instrument Sans 600 with `tabular-nums`, not the display serif.
- **Timeline** (order journey) — vertical steps with dates, owner, state, and
  documents. Completed, current, and upcoming states are distinct without
  relying on colour alone.
- **Legal pages** — `max-w-2xl`, sans "Last updated" meta, `display-lg` title,
  a `paper-subtle` table of contents, Instrument Sans 600 18–20px subsection
  headings (never serif below 28px), and body copy in `ink-600`. No cards around
  every section.
- **Maintenance / 404 / Forbidden** — `display-lg` serif statement, one
  explanation, one way back (home or services), and the same header/footer as
  the rest of the public site. No decorative illustration.

## Component conventions

- **Folder shape:** routable pages in `src/pages/` or
  `src/features/<area>/pages/`; feature pieces in `src/features/<area>/`;
  shared primitives in `src/components/ui/`; tests next to the code when a test
  runner is configured (none on `main` yet).
- **Server state:** fetch in the page/container through `src/api/*`, pass data
  down as props. Presentational components stay pure. Global/shared state goes
  through the existing contexts; do not add a second auth or profile store.
- **Styling:** Tailwind utility classes in JSX. Reuse `eyebrow`, `display-*`,
  `btn-primary`/`btn-secondary`, `field`, `meta`, `surface`, `animate-*`, and
  the `ink-*`/`paper-*`/semantic colour scales instead of re-deriving them.
  New global helpers go into `@layer components` in `client/src/index.css`;
  new theme values go into `client/src/theme-tokens.css` and
  `client/tailwind.config.cjs`. Scoped one-off CSS is a last resort. When a
  component must sit on an image or a fixed dark panel, use `fixed-white` /
  `fixed-black`; otherwise a literal colour is a bug because it will not flip.
- **Type & colour:** `font-sans` (Instrument Sans) for all UI, body, labels,
  buttons, eyebrows and metadata, sentence case; `font-display` (Instrument
  Serif) only for hero/page statements at 28px+ (prefer ≥32px), italic clause
  `brand-700`; `font-mono` (Geist Mono) for genuine data only at 12–13px.
  Numeric columns use `tabular-nums`. No `font-black`, no uppercase tracked
  micro-labels, no gradients, no cyan/sky primary. Do not use emoji as icons —
  use `lucide-react` (`strokeWidth={1.5}` on editorial surfaces).
- **Icons:** `lucide-react` first, `size`/`strokeWidth` explicit (1.5 on
  editorial surfaces, 2 in dense app chrome), decorative icons
  `aria-hidden="true"`. No emoji in UI chrome. Every icon-only button needs an
  `aria-label` and a `title` is not a substitute. Forward-navigation
  `ArrowRight` icons flip in RTL (`rtl:rotate-180`); diagonal `ArrowUpRight`
  icons stay deliberate. Use logical `ms-`/`me-`/`ps-`/`pe-`/`start-`/`end-`
  utilities instead of physical left/right margins and paddings.
- **Money in RTL:** format with the single canonical helper
  `serviceCatalogUtils.formatEuro` (`Intl.NumberFormat("de-DE", { style:
  "currency", currency: "EUR" })`, e.g. `49,00 €`) everywhere — spotlights,
  cards and catalogue — with no separate `EUR` suffix appended. Wrap formatted
  amounts in `<bdi dir="ltr">` when they sit in RTL copy and use logical
  spacing around them.
- **Links and buttons:** React Router `Link` for internal navigation; anchors
  with `rel="noopener noreferrer"` for external. Do not use a clickable `div`
  for navigation — the service card currently does and should be fixed when
  touched (wrap the card in a `Link`, keep the favorite button outside the
  link or stop propagation).
- **Error fallback recovery links (`error-fallback-clean-remount`):** inside
  the app-wide ErrorBoundary fallback
  (`client/src/components/ErrorBoundary/FallbackUI.jsx`), every link home must
  trigger a full document load — `Link` with `reloadDocument` or a plain
  anchor without a click handler. Client-side navigation keeps the boundary's
  error state mounted, so the URL would change while the error page stayed on
  screen; recovery must remount the app from a clean state (ADR 0019), and
  `ErrorBoundary.jsx` must never reset state into the crashed tree. Enforced
  by the `error-fallback-clean-remount` eval check.
- **Text separation inside flex containers:** when two text runs must stay
  apart inside a `flex`/`inline-flex` container (question + action links,
  label + value rows), separate them with a `gap-*` or logical margin utility
  on the container — never with a trailing `{" "}` inside a child element.
  Flex items are blockified and their trailing whitespace collapses, so the
  runs touch and read as an overlap (auth-header incident 2026-12-18). Enforced
  by the `flex-item-text-spacing` eval standard and
  `client/e2e/auth-header-layout.spec.js`.
- **Modals:** render dialogs through `components/ui/ModalPortal.jsx` (portal to
  `document.body`) so `position: fixed` always anchors to the viewport, with a
  labelled title, focus trap, Escape to close, and focus returned to the
  trigger. Lock background scroll, constrain the dialog to the viewport
  (`max-height: calc(100dvh - …)`), and make its body scroll internally; never
  rely on the page scrolling. Do not nest a second modal inside a modal; use a
  step or a separate page.
- **Motion:** page entrance animations (`ga-page-enter`, `animate-fade-up`, …)
  must not keep a final `transform` (avoid `animation-fill-mode: both` on page
  wrappers). A retained transform becomes the containing block for fixed
  children and breaks dialogs and overlays.
- **Feedback:** inline `role="status"`/`role="alert"` for forms; toasts for
  background confirmations only; never toast an error the user must act on.
- **Motion:** CSS transitions by default, `framer-motion` only for genuinely
  spatial transitions (modals, sheets, wizard steps). Everything respects
  `prefers-reduced-motion`.
- **Images:** local fallback (`assets/placeholders/placeholder.png`) on error;
  `loading="lazy"` below the fold; `alt` describes the person/service, not
  "image".
- **Tests:** there is no test runner on `main` yet. When one is added, cover
  components that own logic (filtering, formatting, guard behaviour) and every
  bug fix; keep tests colocated.

## Designing a new feature

1. Read the closest existing page/component pair first — for example
   `pages/ServicesPage.jsx` + `features/service/ServiceGrid.jsx` +
   `features/service/ServiceCard.jsx`, or
   `features/service/creation/ServiceWizard.jsx` + its steps.
2. Place it in the navigation model **before** styling it: which shell, which
   nav group, which role, which URL.
3. Reuse tokens, `ink-*`/`paper-*` surfaces, and the component classes above.
   If a new token is genuinely needed, add it to the Tailwind config and
   document it here.
4. Wire real data through `src/api/*` and the existing contexts; do not
   hard-code counts, prices, or statuses.
5. Handle loading, empty, error, and permission-denied states before calling
   the happy path done.
6. Verify with `npm run lint --prefix client` and `npm run build --prefix client`
   (there is no test runner on `main`), plus a visual pass in `npm run dev`.
7. Record durable design/UX decisions in the local `docs/adr/design/` folder
   (untracked, never committed); update existing design ADRs when rules change.

## UX review before shipping

There is no automated UX audit script in this repo; the review is manual.
Run the app (`npm run dev`) and check:

1. **North-star check** — does the page read like the same product as the
   sage-paper editorial surfaces? Instrument Sans body and sentence-case
   labels, Instrument Serif display only ≥28px where it belongs, green primary
   action, visible `paper-line`/`ink-300` borders, chalk cards on sage canvas,
   disciplined ochre/river-blue accents, generous space.
2. **Squint test** — the primary action is the first thing you see; the page
   has one clear entry point and one clear next step.
3. **Say it once** — no sentence, CTA, or nav row appears twice on the screen.
4. **320px** — no page scrolls sideways; the header keeps the account entry
   visible; the booking/checkout action is reachable; tables scroll inside
   their container, not the page.
5. **390px and 768px** — the grid reflows without orphaned cards, the filter
   HUD does not cover content, and the mobile menu is not trapped.
6. **Type pass** — Instrument Serif never renders below 28px, no UI label is
   set in the display face, body copy is never mono, mono text share is ≤10%
   on public pages and ≤8% in dashboards, and no UI text is below 11px. Check
   the loaded fonts (Instrument Sans, Instrument Serif, Geist Mono) in
   DevTools; a fallback serif/grotesque means the Google Fonts request failed.
7. **Tab pass** — visible focus, logical order, no trap, Escape closes menus
   and modals and returns focus to the trigger.
8. **Role pass** — sign in as client, provider, and admin (or use the seeded
   dev accounts); each sees only its routes, tabs, and actions, and every
   empty/denied state offers a way forward.
9. **Truth pass** — prices, counts, statuses, verification badges, and time
   claims match the data; remove anything invented.
10. **Async pass** — slow the network in DevTools: skeletons match the final
    layout, buttons disable and relabel, errors appear where the action was,
    and a refresh does not repeat a one-shot message.
11. **Theme pass** — toggle light/dark in the header, then walk every page the
    change touches (public, auth, both dashboards, modals, charts, media
    lightbox, legal). Persist by reloading and navigating between routes. No
    light island in dark mode, no dark text on a dark surface, no image overlay
    whose white text has inverted, and no horizontal scroll introduced by the
    extra header control at 320px. Light mode must pass the rendered audit in
    `e2e/light-mode.spec.js`: AA text/placeholder contrast, ≥3:1 unfilled
    control borders, ≥2.5:1 structural borders, no text <11px, and the dark
    token block stays unchanged.

### Light-mode benchmark guardrails (binding)

Comparable light-mode products (Notion, Vercel, Stripe, GitHub, Apple, Granola)
keep canvases near L*96–98 with 1.04–1.10:1 canvas→card steps and whisper
hairlines. Germany Assist deliberately goes deeper because the product is
card-dense and has no shadows on grid cards: `paper` stays at L*≈90, `white`
chalk at L*98–99, canvas→chalk ≥1.20:1, subtle→paper ≥1.10:1. Do not copy
near-white canvases, 1.0–1.5:1 control hairlines, more than four neutral
surfaces, extra typefaces, or decorative gradients/glass/coloured shadows.
Exactly four neutral surfaces (`paper`, `paper-subtle`, `paper-muted`,
`white`) plus `paper-line`; structural borders ≥2.5:1, unfilled control
borders `ink-300` ≥3:1; placeholders count as text (≥4.5:1); forest green is
the only action voice; every interactive state (focus, hover, active,
selected, disabled, error, placeholder) is designed against these surfaces.

## Automated checks

- **API E2E:** `npm run test:e2e --prefix server`. Add a test for every new
  route, permission boundary, and money/currency change. Never weaken an
  existing assertion to make a new feature pass.
- **Browser E2E:** `npm run test:e2e:ui --prefix client`. The suite mocks
  `/api/**` so it is deterministic; cover the guest home, services discovery,
  service profile booking gate, sign-in/sign-up, client dashboard, provider
  dashboard, mobile navigation, legal pages, and 404. Run both desktop and
  mobile projects.
- **Role pass is automated:** at minimum assert that a guest is redirected to
  `/signin?next=…` from `/dashboard`, and that the mobile menu opens and exposes
  Services/About.
- **Theme pass is automated:** `e2e/theme.spec.js` asserts the toggle flips
  `<html class="dark">` and `data-theme`, persists `ga_theme` across a reload
  and a route change, resets to light, and follows `prefers-color-scheme` when
  no choice is stored.
- **No fake data in tests:** fixtures must be clearly named as fixtures, but
  production screens must only render API data or honest empty states.

When the review changes a rule, update this file in the same change — it is
part of the product, not an afterthought.
