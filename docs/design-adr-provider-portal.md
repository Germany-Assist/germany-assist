# Design ADR — Provider Portal UX Hardening & Accessibility Pass

- **ADR ID:** ADR-DESIGN-PROVIDER-01
- **Date:** 2026-12-16
- **Status:** Accepted for execution — ready for an agent swarm
- **Decision source:** Read-only provider-portal design critique (Assessment A against the design rubric + Assessment B deterministic scans + authenticated Playwright inspection on production/staging)
- **Evidence revision:** production `a3d00a9` / staging `a849023`; repository `main` at authoring `10b94f4` (later commits are docs/changelog-only relative to the audited UI)
- **Scope:** Service-provider portal (`/dashboard/*` for `service_provider_root` and `service_provider_rep`) — all 14 provider routes plus order detail, service workspace/editor/new, notifications preferences, create-event and withdraw modals, and the provider operations guide copy that describes them.
- **Out of scope (documented as follow-ups in §7):** client portal, admin portal, public marketing / auth pages, legal pages (`TermsPage`, `PrivacyPage`), backend schema changes beyond the chat serializer fix, and any new product capability.
- **Deliverable type:** Architecture decision record + executable, swarm-ready implementation backlog. No product code was changed by the review that produced this ADR.
- **Authoritative product truth:** `PRODUCT.md` (untracked in the worktree at authoring — read it, do not commit it).

---

## 0. How to use this ADR (read first — every agent)

### 0.1 The one-sentence diagnosis

The provider portal has a credible, calm identity and genuinely good flows (guided service editor, withdrawal modal, searchable operations guide), but it fails on **truthfulness (escrow claims, 100× order amount), accessibility floors (tiny text, sub-44px targets, off-screen focusable drawer) and information hierarchy (duplicated shell chrome, repeated stat walls)**.

### 0.2 Mandatory reading & hard rules

Load these skills before planning or editing:

1. `frontend-design` — aesthetic direction (AGENTS.md requires it for any `client/` UI change).
2. `site-design` — Germany Assist tokens, routes, light/dark, RTL, accessibility, page patterns.
3. `changelog` — **before pushing to `main`**; every push needs a release/maintenance entry in `server/src/modules/changelog/changelog.json`.
4. `deployment` — only if you need live accounts, SSH or deploy monitoring.

Rules that apply to every work package:

- **Stack:** React 19 + Vite, Tailwind v3 mapped to CSS variables in `client/src/theme-tokens.css`. Never hard-code hex values; no gradients, coloured shadows, glassmorphism or 2px hover lifts. The provider portal's legacy inline-style kit (`client/src/features/updatedDashboard/ui.jsx`) must use the same tokens.
- **Truthfulness binding (`PRODUCT.md`):** funds settle to the platform Stripe balance; provider payouts are an internal ledger plus manual admin transfer. **Never claim segregated escrow, Stripe Connect custody, a spendable wallet, automatic payouts, invented limits/timelines.** Do not add states, metrics or actions the backend does not enforce.
- **One `<h1>` per page.** The shell topbar title is a label, not a content `<h1>`; keep one content heading per route and make topbar label and H1 agree on the canonical page name (see D8).
- **Accessibility floor (`PRODUCT.md` §Accessibility):** no horizontal page scroll at 320px; buttons, icon buttons, chips, tabs and standalone text actions ≥ 44px tall (or 44px hit area for inline links); visible `focus-visible` outline; semantic roles, labels and `aria-live` for async feedback; `prefers-reduced-motion` respected; dark mode and RTL Arabic stay intact.
- **Type floor (this ADR — D3):** body text ≥ 13px, metadata/helper/table headers ≥ 12px, badges/eyebrows ≥ 11px and bold enough for their contrast; never ship 9–10.5px informational text.
- **No new fetch layer / store:** use existing API modules (`client/src/api/*`, `providerPortalApi`) and context providers.
- **i18n:** every new or changed user-facing string needs EN, DE and AR keys in `client/src/i18n/locales/{en,de,ar}/`. Run `npm run i18n:check --prefix client`. No `(s)` pseudo-plurals (D8). The `t()` function only interpolates `{param}` — there is no plural engine.
- **Copy rules:** sentence case; plain provider language (no "API", "endpoint", "simulated", "returned by…"); no "escrow"/"Treuhand"/"الضمان"/"GA Wallet" user-facing strings (D1 + §5).
- **Documentation is part of the feature:** `client/src/features/documentation/providerDocs.js` and the `provider.docs.*` locale keys must describe what the UI actually does. All doc edits are owned by WP-14 in this swarm (see §3); each WP supplies the exact manual notes required.
- **Tests:** existing E2E specs assert the current provider DOM heavily. Do not silently delete assertions — update them intentionally in the same commit. Each WP adds a focused new spec file (see §3.4) to avoid test-file collisions.
- **Worktree caveat:** at authoring, `.impeccable/`, `PRODUCT.md` and `dump.rdb` were untracked. Never commit audit artifacts, local DB dumps or unrelated working-tree changes. Re-read files before editing; line references below are anchors from the reviewed revision and may move.

### 0.3 Verification commands (every merged delivery)

```bash
cd client && npm run i18n:check
cd client && npx eslint src
cd client && npm run build
cd client && npx playwright test --reporter=line --workers=2
# server: for changed server files
node --check server/src/modules/chat/chat.services.js
cd server && npm run test:e2e
# repo root
npm run eval:changelog
```

For UI-facing slices also re-run the rendered-page detector/contrast checks described in §6.2 and walk the affected routes in light, dark, DE, AR (RTL), 1440×900 and 390×844, plus the 320px overflow sweep.

### 0.4 Delivery policy

Follow `AGENTS.md`: verify → Conventional Commit → push `main` → watch `gh run list --branch main` until `staging` and `deploy-droplet` are green → verify production → add the deployed short SHA to the changelog entry → push that changelog update. If any step is blocked, report the exact step and error.

---

## 1. Decisions (ADR log)

### D1 — Retire "escrow" from provider-portal copy; describe the literal payment-protection model

- **Context:** Product truth (`PRODUCT.md:34,56,72,105`): funds settle to the platform's Stripe balance; payouts are ledger bookkeeping plus manual admin transfers; segregated escrow and Stripe Connect custody are not implemented. Provider Finance, Orders, Order Detail, Dashboard hints and the DE (`Treuhandkonto`) / AR (`الضمان`) translations currently claim "escrow". The same flaw exists in public/client/admin/legal copy (see §7 follow-up).
- **Decision:** No user-facing provider string may say "escrow", "Treuhand", "Treuhandkonto", "الضمان", "segregated", "custody account" or "GA Wallet". Use "payment protection" / "protected payment" language and literal lifecycle wording:
  - Canonical EN: **"Payment is protected until the client confirms delivery. If no dispute is raised, it is released after the 14-day review window."**
  - Canonical DE: **"Die Zahlung ist bis zur Bestätigung der Lieferung geschützt. Wird kein Streitfall eröffnet, wird sie nach der 14-tägigen Prüfungsfrist freigegeben."**
  - Canonical AR: **"تبقى الدفعة محمية حتى يؤكد العميل التسليم. وإذا لم يُفتح نزاع، تُفرج عنها بعد فترة المراجعة البالغة 14 يومًا."**
  - "Wallet at a glance" / "GA Wallet" → **"Earnings & payouts"** / **"Guthaben & Auszahlungen"** / **"الأرباح والمدفوعات"**. Available balance = "available balance" / "Verfügbares Guthaben" / "الرصيد المتاح". Do not imply a spendable stored-value wallet.
  - Keep existing backend/API field names (e.g. `finance.escrow`) and existing locale **key names** to bound churn; only user-visible values and inline fallbacks change. New keys must use protection terminology.
- **Consequences:** Copy edits across all provider namespaces (EN/DE/AR), inline fallback strings in provider pages, guide copy (`provider.docs.*`), and `readme.md` mentions in provider instructions. Provider translation audit must have zero visible "escrow-design" claims. Legal/public/client/admin copy remains a flagged product/legal follow-up (§7).

### D2 — Fix order-context money at the serializer; one unit convention (euros) for UI money

- **Context:** `server/src/modules/chat/chat.services.js:134` (`serializeOrderContext`) returns `amount: Number(plain.amount || 0)` in raw cents, while the order mapper converts to euros and `Messages.jsx:151` formats `order.amount` with `money()`. A €20.00 order renders as `2.000,00 €` in the thread order card.
- **Decision:** Normalize in `serializeOrderContext` (divide by 100 / reuse the canonical order serialization) so chat order context returns major units consistent with every other order API. Do not add a compensating `/100` in the UI. Audit sibling money fields in the same payload (`optionPrice`, line 132) for the same unit bug.
- **Consequences:** Server test must assert chat order context, order detail and finance agree for the same order (`20` not `2000`). Frontend `Messages.jsx` stays on `money(value, currency)`.

### D3 — One provider-portal type scale, contrast floor and 44px target floor

- **Context:** Deterministic scan of 10 rendered authenticated provider pages produced **191 warnings** (124 `undersized-ui-text`, 57 `tiny-text`, 10 `nested-cards`): 10px × 67, 10.5px × 71, 11px × 20, 11.5px × 23. The source currently has 264 inline `fontSize` declarations below 13px across `client/src/features/updatedDashboard`. Low-contrast small status labels: green 3.49:1 (10.5px), amber 2.95:1 (10.5px), blue 3.8:1 (9.5px), guide eyebrows 3.0:1. Measured touch-target failures: filter chips 31px tall, switches 34×19, theme toggle 40×40, order ID links 38×16, guide TOC 36px.
- **Decision:**
  - Centralize the scale in `ui.jsx` primitives and shared controls (WP-01): body 13–14px; helper/meta/table headers ≥ 12px; badges/eyebrows ≥ 11px bold; no informational text below 12px; badge text never below 11px. Line-height ≥ 1.4 for body/meta.
  - Fix semantic status foregrounds to ≥ 4.5:1 on their backgrounds at the rendered size in light and dark mode (green/amber/blue/red badge tones).
  - Flatten nested cards: at most one bordered card level per surface; use hairline dividers/section headers inside cards.
  - All interactive targets ≥ 44×44px hit area: chips/tabs `min-h-11`, switches enlarged, icon buttons 44px, inline text/ID links via padding/pseudo-element; preserve visual compactness only through hit-area expansion.
  - Rendered detector budget for audited provider pages: 0 `undersized-ui-text`, 0 `tiny-text`, 0 page-level overflow; nested-card warning only where semantically a real nested panel (or 0 after flattening). The known false positive to ignore in `Finance.jsx` print CSS (`font-family: Arial`) is not an issue once print styles are scoped.
- **Consequences:** WP-01 ships primitives first; every page WP replaces ad-hoc pixel font sizes and undersized controls with the shared tokens/components. QA re-runs detector at 1440 and 390 in EN/DE/AR.

### D4 — One responsive data pattern: no clipped tables on mobile

- **Context:** Finance "Orders by state" overflows inside `.ga-scroll` at 390px (`scrollWidth 400` vs `clientWidth 332`; German 510px) with NET/NET TO YOU clipped and no visible scroll cue.
- **Decision:** Below the `sm`/`md` breakpoint, tables with operational/financial data render as stacked definition rows/cards (label → value), not horizontally clipped tables. If a table must keep horizontal layout (e.g. dense comparison), wrap it in a labelled, keyboard-focusable scroll region with a visible scroll affordance and sticky first column, and add a Playwright assertion that no cell is clipped at 320/390px. Desktop keeps the table.
- **Consequences:** Applies to Finance state table, withdrawals/transactions lists, Orders list, Order Detail summaries and Notifications lists where relevant. Verify `document.documentElement.scrollWidth <= clientWidth` at 320px and per-table scroll containers at 390px in EN/DE/AR.

### D5 — One shared filter/control pattern; no 8-pill tab walls

- **Context:** Orders has 8 status tabs wrapping into 3 rows on mobile; Notifications stacks 4 control rows + 7 category chips (~590px desktop / ~700px mobile) before the first card; Events has 6 stat cards + 2 filter rows; Services/Disputes/Events have 31px-tall chips.
- **Decision:** Build one shared provider `FilterBar` (search + a single primary status control + overflow/more control) and `StatusTabs` (one-row, horizontally scrollable with accessible labels, or collapses to a select on narrow screens) in WP-01. Pages keep at most **one control row above the data** plus the page header: search, status, filters (in a disclosure/popover if needed). Selected filter state must be reflected in the URL query where it already is (`?status=` etc.), and counts stay accurate.
- **Consequences:** Orders, Finance, Notifications, Events, Services, Disputes adopt the primitive. P3 enhancements (sortable columns, bulk actions, saved filters) attach where listed in §3.

### D6 — One shell chrome instance per viewport; accessible mobile drawer

- **Context:** Desktop currently shows language ×2, theme ×2, Home ×2, notification badge ×2 (topbar + sidebar footer), icon-only Help/Log out in the sidebar footer; topbar avatar falls back to hardcoded "GA" for every user because `profile?.name` is absent while the sidebar builds initials from first+last; closed mobile drawer remains focusable off-screen (`x=-264`, first 8+ Tab stops invisible) and opens focused on the profile link.
- **Decision:**
  - **Exactly one instance** of language, theme, Home and notifications per viewport:
    - Desktop (≥1024px): topbar keeps notifications bell + profile avatar; sidebar footer keeps language, theme, labelled Help ("Help / Guide") and labelled Log out; remove the duplicate Home link from either the topbar or sidebar (keep the labelled sidebar Home link; topbar keeps a single back-to-main affordance only if the sidebar Home is removed — pick one, no duplicates).
    - Mobile (<1024px): topbar keeps hamburger, page title, notifications bell, avatar; drawer holds language, theme, Help, Log out, Home; no duplicated hidden controls in the DOM that can receive focus.
  - **Avatar:** derive initials from `profile.firstName + profile.lastName` (same logic as sidebar) falling back to `profile.name`, then email, and only finally "GA" for a truly nameless user. Use shared helper; both topbar and sidebar display the same initials.
  - **Mobile drawer a11y:** when closed, mark the `<aside>` `inert` (and `aria-hidden="true"` / `visibility:hidden` on mobile) so its links are not tabbable; when open, trap focus inside the drawer, focus the close button (or drawer heading/first item) on open, close on Escape/overlay/route change, and restore focus to the hamburger button that opened it. Desktop persistent sidebar remains in the tab order.
  - **Footer actions:** Help and Log out get visible text labels alongside icons (not icon-only).
- **Consequences:** Provider shell spec tests keyboard traversal, duplicate-count assertions, and avatar initials. Admin/client shells are untouched.

### D7 — Errors and constraints live next to the control they affect

- **Context:** Disabled Withdraw Funds has no local reason or `aria-describedby`; password form errors are 3.2s transient toasts only with no `aria-invalid`/`aria-describedby`/focus move; an already-approved identity still shows an enabled submission form.
- **Decision:**
  - Disabled actions show an adjacent persistent explanation (e.g. "Minimum withdrawal €50 — €34 to go") connected via `aria-describedby`; if the disabled control has focusability semantics turned off, the reason is still readable text in DOM order immediately before/after.
  - Form validation errors render inline next to the field, persist until the value changes, set `aria-invalid` and `aria-describedby`, move focus to the first invalid field on submit, and announce via `aria-live`. Transient success toasts remain fine for success.
  - Terminal/approved states replace impossible forms with a truthful summary + next step; never show an enabled form for an already-approved request type. Contextual guide links where help is needed (e.g. verification rules, withdrawal rules).
- **Consequences:** Applies to Finance withdrawal, Settings password/2FA forms, Verification Centre, and any other form touched by the swarm.

### D8 — Copy discipline: canonical names, neutral plurals, provider language

- **Context:** Inconsistent page naming (topbar "My Services" on Service workspace; topbar "Order details" vs H1 "Order #…"), "(s)" pseudo-plurals ("1 order(s)", "1 request(s) on record", "1 team member(s)", "1 reviews", "3 open dispute(s)"), mixed casing, and developer jargon ("Search is sent to the orders API", "Contact details returned by the orders API", "Nothing is simulated.").
- **Decision:**
  - **No `(s)` strings.** Since `t()` has no plural engine, use neutral label/value phrasing that works in all three languages (e.g. "Orders needing attention: {count}", "Open disputes: {count}", "Requests on record: {count}", "Team members: {count}") or add a small keyed plural helper (`_one`/`_other` + zero if needed) — decide once in WP-01; do not invent ad-hoc grammar per page.
  - **Canonical page names:** H1 is the source of truth; topbar label must use the same name for detail/workspace routes (e.g. Order Detail H1 `Order #<id>` and topbar `Order #<id>`, or both generic "Order details" — pick one and apply consistently; Services workspace H1/topbar agree). Update `pageTitles` in `UpdatedDashboardTopbar.jsx`.
  - **Provider language:** sentence case for headings/labels except proper nouns and established statuses rendered from backend enums; avoid API/implementation phrases; remove "GA Wallet".
  - **Pluralization/casing audit** covers all provider namespaces, including docs keys.
- **Consequences:** Copy steward (WP-02) owns locale edits and a copy checklist; page WPs own inline fallbacks and JSX labels. `common` keys used by provider pages (e.g. notification categories) fall under WP-09/WP-02 coordination.

---

## 2. Findings register (20 findings: P0 0 · P1 6 · P2 13 · P3 1)

### 2.1 Master table

| ID | P | H | Where | What | Fix | Work package |
|---|---|---|---|---|---|---|
| F1 | P1 | H2 | Finance, Orders, Order Detail, Dashboard hints, provider locale keys EN/DE/AR | "Escrow"/"Treuhandkonto" claims contradict the platform-balance model | Rewrite keys/fallbacks to literal payment-protection wording per D1; remove "escrow" and "GA Wallet" shorthand; audit DE/AR | WP-02 + inline in WP-03/05/06/07/08 |
| F2 | P1 | H2 | Messages thread order context (`Messages.jsx:151`; `server/src/modules/chat/chat.services.js:117-156`, amount at `:134`) | Shows `2.000,00 €` for a `20,00 €` order (raw cents rendered as euros) | Normalize to euros in `serializeOrderContext`/reuse order mapper; check `optionPrice` too; add parity test | WP-03 |
| F3 | P1 | H8 | Whole provider portal | 191 rendered detector warnings (124 undersized + 57 tiny text + 10 nested cards); 9.5–11.5px labels/badges/table headers; low-contrast small status colors | Raise type scale (body 13–14, meta ≥12, badges ≥11 bold), fix contrast, flatten nested cards; re-run detector + contrast at 390/1440 | WP-01 + all page WPs; audit WP-14 |
| F4 | P1 | H8 | Finance "Orders by state" table on mobile (`Finance.jsx:844-970`) | Table clipped inside `.ga-scroll` (400/510px vs 332px) with hidden scrollbar; NET columns cut | Stacked rows/cards below breakpoint or clearly cued scroll region; test 320/390 and DE | WP-05 |
| F5 | P1 | H5 | Mobile filter chips, switches, icon controls, TOC links | Targets below 44px floor: chips 31px, switches 34×19, theme toggle 40×40, order links 38×16, TOC 36px | Enforce ≥44px hit areas via padding/pseudo-element; re-audit mobile targets | WP-01 utilities + WP-04/05/06/09/10/11/12/13 |
| F6 | P2 | H4 | UpdatedDashboardTopbar avatar (`UpdatedDashboardTopbar.jsx:56-64,221-236`) | Always "GA" for every user (sidebar shows AT/LS from first+last) because `profile?.name` absent | Build displayName from firstName+lastName like sidebar; shared initials helper | WP-04 |
| F7 | P2 | H8 | Desktop shell (`UpdatedDashboardTopbar.jsx:139-237`, `DashboardSidebar.jsx:347-392`) | Language ×2, theme ×2, Home ×2, notification badge ×2; footer Help/Log out icon-only | One instance of each per viewport; labelled footer actions | WP-04 |
| F8 | P2 | H4 | Provider copy/page titles across pages | "(s)" pseudo-plurals; mixed Title/sentence case; topbar title mismatches H1 on service workspace and order detail | Neutral plural copy/helper; sentence case; aligned canonical names in `pageTitles` | WP-02 + WP-04/06/11/13 |
| F9 | P2 | H2 | Orders header, Order Detail client card, Verification intro, Finance | Developer jargon: "Search is sent to the orders API", "Contact details returned by the orders API", "Nothing is simulated.", "GA Wallet" | Rewrite in provider language ("Search by client, service or order ID"; "Client contact details"; drop internal phrasing) | WP-02 + WP-06/07/12 + WP-05 |
| F10 | P2 | H4 | Notifications page (`SPNotifications.jsx` category/formatting) | Category badge "SERVICE CREATED" on "Order completed"; raw "ABrIL" ID inconsistent with "#e98tg"; "available to checkout shortly" | Fix category→notification mapping; format order refs as `#<id>`; rewrite copy | WP-09 |
| F11 | P2 | H8 | Notifications desktop/mobile | Four control rows + 7 category chips before first card (~590px desktop/~700px mobile); giant cards; Mark all read without confirm/undo | One filter row + overflow; preferences in popover/modal; compact cards; undo toast for mark-all | WP-09 |
| F12 | P2 | H8 | Dashboard prod + staging (`Dashboard.jsx:137,675,863-984`) | Dispute status inside Events card; "Your services" and "Your listings" duplicate service stats; Quick actions duplicates header/nav; mobile "All services →" wraps beside active-students pill; action-needed titles truncate and list 5 of 8 | Move disputes to Action needed/Finance; merge listing summaries; remove/demote quick actions; fix header wrapping/truncation | WP-08 |
| F13 | P2 | H8 | Finance desktop/mobile (`Finance.jsx:698-1129`) | Same money repeated in top KPI cards, 4 state cards, 6-row table and Wallet at a glance; mobile shows 8 stat cards before filters/table | Collapse to one summary strip + one table; trim/merge Wallet/earnings block; move transaction filters above table | WP-05 |
| F14 | P2 | H1 | Finance header — disabled Withdraw Funds (`Finance.jsx:698-701`, min key `provider.finance.minimum`) | Disabled (opacity .45) with no title/aria-describedby/tooltip/local reason; "Minimum withdrawal €50" only lower in Payout schedule card | Local helper ("Minimum €50 — €34 to go") with `aria-describedby`, or let click open informative modal | WP-05 |
| F15 | P2 | H9 | Settings → Account & Security password form (`Settings.jsx:234-248,384-416`) | Empty submit shows only 3.2s toast; no field errors, `aria-invalid`, `aria-describedby`; focus stays on submit | Inline errors tied to fields, focus first invalid, persist until fixed, visible requirements checklist | WP-12 |
| F16 | P2 | H5 | Verification Centre (`VerificationCentre.jsx:173-444,547-562`) | Already-approved identity still shows enabled form defaulting to approved type; native "Choose Files" control; mojibake filename; duplicate status cards | Replace form with approved summary/next step; restrict select to pending request types; custom file dropzone; sanitize filename; fix counts | WP-12 |
| F17 | P2 | H8 | Orders rows (`Orders.jsx:462-512`, rich staging data) | Filled red Cancel order/Decline beside filled green Deliver/Accept plus ghost links; wrapped dates; 10px IDs; mobile cards dominated by pills; 8 tabs wrap 3 rows | One primary action per state; cancel/decline in overflow menu with confirmation; neutral secondary actions; stacked mobile cards; collapse tabs | WP-06 |
| F18 | P2 | H8 | Events page (`MyEvents.jsx`) | 6 stat cards (3 "Your events" zeros for new providers) + Events/Past sessions tabs + host filter + 5 status chips; oversized empty camera-icon thumbnails; zero-only blocks for new providers | Compact "your events" strip; hide zero-only blocks until relevant; single filter row; compact thumbnails/list rows; clarify Register action | WP-10 |
| F19 | P3 | H7 | Orders/Services/Finance/Notifications tables | No sorting, bulk selection, saved filters or keyboard shortcuts; 15 orders require manual scan | Sortable columns, bulk actions for order states/notifications, persisted filters, shortcuts | WP-06 + WP-09 (+ WP-05/11 opportunistic) |
| F20 | P1 | H3 | Mobile drawer/sidebar (`DashboardSidebar.jsx:115-175`, `UpdatedDashboardLayout.jsx`) | Closed drawer focusable off-screen (`x=-264`); first 8+ Tab stops invisible; opening focuses profile link; no inert/aria-hidden | Inert/aria-hidden closed state, focus trap, focus close/first nav on open, restore focus to hamburger | WP-04 |

### 2.2 Expanded detail for P1 findings

#### F1 · P1 · Money-protection copy claims "escrow" when no segregated escrow exists
- **What:** Finance, Orders, Order Detail, Dashboard stat hints and DE ("Treuhandkonto") / AR ("الضمان") strings state funds are held "in escrow" / "escrow protects every payment" / "Escrow funds stay protected"; "GA Wallet" appears in the Finance header and locale keys. `PRODUCT.md` explicitly forbids claiming segregated escrow or Stripe custody.
- **Evidence anchors:** `client/src/i18n/locales/en/provider.js:127,305-314,346-347,484,513-537,984,1227-1246,1560`; DE mirror lines ~127,315-324,357-358,501,531-554,1006,1097,1253-1272,1586; AR mirror lines ~127,307-316,348-349,485-521,530-538,751,1072-1083,1225-1244; inline fallbacks in `client/src/features/updatedDashboard/pages/OrderDetail.jsx:508,901,952,974`; `provider.finance.walletTitle`/`walletHint` and EN line 482 "GA Wallet".
- **Why it matters:** Core trust promise; inaccurate wording creates legal/trust risk on the payout screens.
- **Fix (decision D1):** Rewrite all provider locale values and inline fallbacks using literal platform-balance/payment-protection semantics; approved terminology table in §5. Audit provider keys for remaining "escrow|Treuhand|الضمان|GA Wallet". Also update provider guide `provider.docs.*` strings (`provider.docs.dashboard.s2Text` etc.) so the manual matches the UI.
- **Acceptance criteria:**
  - `grep -Ei "escrow|treuhand|GA Wallet|الضمان" client/src/i18n/locales/{en,de,ar}/provider.js` returns no user-facing values claiming escrow (key names may remain if unchanged; interim key-name hits must be verified as key-only, or rename keys in the same pass if simpler).
  - No inline provider JSX fallback contains banned terms.
  - Finance/Orders/OrderDetail/Dashboard visually state payment protection, availability, release/refund rules literally in EN/DE/AR.
  - Guide copy and locale docs keys describe the same terminology.

#### F2 · P1 · Messages displays 100× the order amount
- **What:** Messages thread order card shows **2.000,00 €** while Orders, Order Detail and Finance show **20,00 €**. `serializeOrderContext` at `server/src/modules/chat/chat.services.js:134` returns raw cents; UI `money()` formats euros.
- **Fix (decision D2):** Normalize in serializer (and verify `optionPrice` at line 132 and any other money field). Add server E2E/API test asserting chat order context equals order detail/finance amount for the same order. UI keeps formatting as-is.
- **Acceptance criteria:** Thread card, order detail and finance agree for EUR 20.00/322.20-style orders; test fails before fix and passes after; no UI-side `/100` workaround; existing chat tests stay green.

#### F3 · P1 · Pervasive tiny text / low contrast / nested cards
- **What:** 191 warnings on 10 rendered production pages: 124 undersized + 57 tiny text (10px × 67, 10.5px × 71, 11px × 20, 11.5px × 23) + 10 nested-cards. Table headers, status badges, metadata, helper copy and order IDs sit at 9.5–11.5px; badge contrast failures: green 3.49:1, amber 2.95:1, blue 3.8:1, guide eyebrows 3.0:1. Source: 264 inline `fontSize` declarations <13px in `client/src/features/updatedDashboard`.
- **Fix (decision D3):** Central primitives/tokens in WP-01, adopted by every page WP; flatten nested cards; fix semantic colors; re-scan.
- **Acceptance criteria:** Detector reports 0 `undersized-ui-text`, 0 `tiny-text` on audited provider pages at 1440×900 & 390×844 (light; spot-check dark); computed contrast of visible status/meta text ≥4.5:1 (≥3:1 only if large text ≥18.66px bold / 24px regular); nested-card count ≤ agreed semantic panels or 0; no page overflow at 320px.

#### F4 · P1 · Mobile Finance table clips money columns
- **What:** "Orders by state" table inside `.ga-scroll` at 390px: `scrollWidth 400` vs `clientWidth 332`, German 510px; NET/NET TO YOU columns clipped, scrollbar hidden.
- **Fix (decision D4):** Stacked rows/cards below breakpoint (state label, orders count, gross, fee, net) or clearly cued labelled scroll region with sticky first column. Verify DE (long words).
- **Acceptance criteria:** At 320/390 in EN/DE/AR every state/amount is visible without horizontal clipping; no page-level horizontal scroll; if any scroll region remains it is focusable with accessible name and visible cue.

#### F5 · P1 · Touch targets under 44px
- **What:** Chips 31px; settings/preferences switches 34×19; theme toggle 40×40; order ID links 38×16; guide TOC links 36px — against the explicit 44px target floor (also stated in PRODUCT.md and prior review docs).
- **Fix:** WP-01 shared hit-area rules; page WPs fix their controls (chips/tabs/switch/toggle/links/TOC); verify with DOM measurements on mobile viewport.
- **Acceptance criteria:** Automated check over each touched route at 390px: every visible interactive element (buttons, links, inputs, switches, chips/tabs, summary controls) has effective hit box ≥44px height (and width for icon-only); no overlapping hit areas breaking taps; focus ring remains visible.

#### F20 · P1 · Closed mobile drawer retains focus off-screen
- **What:** When `mobileOpen` is false the `<aside>` is translated off-screen (`-translate-x-full`) but stays focusable; first 8+ Tab stops at `x=-264`; opening focuses the profile link rather than the close button; next/prev Tab escapes drawer.
- **Fix (decision D6):** Closed state `inert`/`aria-hidden="true"` + non-focusable; open state focus trap, initial focus close button/first nav, Escape closes and restores focus to hamburger; route change closes; resume normal flow on desktop persistent sidebar.
- **Acceptance criteria:** Playwright keyboard test at 390px: from page top, first Tab reaches visible topbar/skip link, never the hidden drawer; opening drawer moves focus inside; Tab cycles within drawer; Escape closes and returns focus to hamburger; desktop ≥1024px sidebar links remain tabbable.

### 2.3 Expanded detail for P2/P3 findings

#### F6 · Topbar avatar initials
- **What:** `UpdatedDashboardTopbar.jsx:56-64,221-236` uses `profile?.name`; `/api/auth/profile` doesn't provide `name`, so every user sees "GA" while sidebar shows true initials ("AT", "LS"). `UpdatedDashboardSidebar` builds `displayName` from `firstName + lastName`.
- **Fix:** Shared initials/display-name helper used by both topbar and sidebar; test asserts provider "Lena Schneider" → "LS", rep "Jonas Richter" → "JR".

#### F7 · Shell duplication
- **What:** Language ×2 (`UpdatedDashboardTopbar.jsx:139` + `DashboardSidebar.jsx:388`), theme ×2 (+389), Home ×2 (topbar `:141-170` + sidebar footer `:348-359`), notification badge ×2 (topbar `:179-201` + sidebar nav badge), footer Help/Log out icon-only (`DashboardSidebar.jsx:362-385`).
- **Fix (D6):** one instance per visible viewport; labelled Help/Log out; add duplicate-count test; check mobile topbar language presence (drawer owns it on mobile).

#### F8 · Pluralization, casing, page names
- **What:** `provider.dashboard.actionNeededCount` "{count} order(s) need attention"; `provider.dashboard.disputesUnderReview` "…dispute(s)…"; `provider.orders.count` "{count} order(s)"; `provider.finance.orderCount`; `provider.finance.disputesReview`; `provider.verification.requestsOnRecord` "{count} request(s) on record"; `provider.verification.credentialsOnRecord` "{count} credential(s) across {requests} request(s)"; `provider.team.statsMembers` "{count} team member(s)"; "+1 reviews". Mixed Title Case/sentence case; topbar title "My Services" on service workspace (`UpdatedDashboardTopbar.jsx:41-42,16-44`); "Order details" vs H1 "Order #…"; "Guide" nav vs H1 "Provider operations".
- **Fix (D8):** WP-01 decision/helper + WP-02 locale sweep; page WPs update usages; WP-04 aligns `pageTitles` with canonical H1 names.

#### F9 · Developer jargon
- **What:** "Search is sent to the orders API" (`provider.orders.escrowHint` EN/DE line 305/315); "Contact details returned by the orders API" (Order Detail client card); "Nothing is simulated." (Verification intro); "GA Wallet".
- **Fix:** Replace with provider-facing copy: "Search by client, service or order ID."; "Client contact details"; remove "Nothing is simulated." (state what verification does instead); "Earnings & payouts". Audit provider namespaces for "API", "endpoint", "simulated", "payload", "wallet".

#### F10 · Notifications content bugs
- **What:** "SERVICE CREATED" category badge on an "Order completed" notification (category mapping in `SPNotifications.jsx:124-216` + server notification payload); raw ID "ABrIL" inconsistent with "#e98tg"; copy "available to checkout shortly".
- **Fix:** Correct type→category mapping with safe fallback; format order references as `#<id>` consistently; rewrite copy ("Available for checkout" or remove). Add a notification render test/fixture covering order-completed + service-created.

#### F11 · Notifications controls overload
- **What:** Desktop ~590px / mobile ~700px of controls before first card: Unread/All tabs, Filters, Preferences (expands inline), Mark all read, 7 category chips, "8 shown"; giant cards; "Mark all read" is a one-click bulk state change without confirm or undo.
- **Fix:** One filter row (search/unread toggle + category select or horizontal chips inside shared `FilterBar`), preferences moved to a popover/modal, compact cards, undo toast (with timeout) or confirm for mark-all. Add undo action that reverses only the just-marked notifications (restore previous read state).

#### F12 · Dashboard clutter/duplication
- **What:** Dispute status rendered inside the Events card (`Dashboard.jsx` ~line 958 area / `events` section); "Your services" and "Your listings" both summarize service stats; Quick actions (`Dashboard.jsx:137,983-995`) repeats header/nav; mobile "All services →" wraps next to active-students pill; Action needed shows count 8 but only five rows and truncates titles on mobile ("Visa Application As…").
- **Fix:** Move dispute status into Action needed (or Finance summary); merge service summaries into one; remove/demote Quick actions (bottom or delete redundant links); let Action needed show all items or honest "+N more" link, with titles wrapping/2-line clamp and tooltips/full accessible name; fix mobile header wrapping; zero-only cards hide or compact. Keep one top next-action queue answering "what needs me now". Confirm actions reflect actual pending order count vs displayed slice.

#### F13 · Finance repetition
- **What:** Same money repeated across top KPI cards, 4 "Orders by state" mini-cards, a 6-row state table (`Finance.jsx:844-970`), and Wallet at a glance; mobile stacks 8 stat cards before filters/table.
- **Fix:** One summary strip (available balance, pending clearance/protection, total earned/paid out as truthful fields) + state breakdown (table desktop → stacked mobile) + transactions/withdrawals; trim/merge Wallet/earnings block into the summary; move transaction filters above table; keep detail progressive (secondary sections collapsed/clean). Do not drop truthful data without replacement — no invented totals.

#### F14 · Disabled Withdraw Funds has no explanation
- **What:** `Finance.jsx:698-701` disabled button opacity .45, no local reason/tooltip/aria-describedby; min withdrawal key only in Payout schedule card further down.
- **Fix:** Local helper text "Minimum withdrawal €50 — €34 to go" (based on `canWithdraw`/available balance) wired with `aria-describedby`; alternatively/also let click open informative modal; keep guide link. Handle loading/zero balance/disabled destinations truthfully.

#### F15 · Settings password errors transient-only
- **What:** `Settings.jsx:234-248` empty/mismatch/API errors only via `showSnack` (3.2s); no inline errors/aria-invalid/aria-describedby/focus move.
- **Fix:** Per-field inline errors + visible password requirements; `aria-invalid`, `aria-describedby`, `aria-live`; focus first invalid; persist until corrected; clear on success; remains truthful to backend validator rules. Apply same pattern to any other Settings forms touched.

#### F16 · Verification Centre approved-state + upload UX
- **What:** Already-approved identity still renders enabled form defaulting to approved type; native file input ("Choose Files"); mojibake filename ("Screenshot 2026-12-10 at 8.53.17â€¯am.png"); duplicate status cards; counts inconsistent.
- **Fix:** When a request type is approved, show approved summary + next step instead of submission form; restrict type select to non-approved/pending-allowed types; custom accessible dropzone/label wrapping a styled input; sanitize/display filename safely (UTF-8 normalization) including mojibake guard; dedupe status cards; accurate counts. Clarify re-verification path only if backend supports it (do not add fake actions).

#### F17 · Orders row action hierarchy
- **What:** Order rows put filled red "Cancel order"/"Decline" next to filled green "Deliver"/"Accept order" plus ghost links; wrapped dates; 10px IDs; mobile cards dominated by pills; 8 tabs wrap 3 rows.
- **Fix:** Per state exactly one primary action (e.g. Accept as primary for `pending_acceptance`; Deliver/Mark delivered primary for `active`; Review/Confirm contextual; no destructive primary); Cancel/Decline in overflow menu with confirmation modal; neutral secondary links; mobile stacked card layout with readable IDs/dates (http-style link hit area 44px); collapse status tabs via shared `StatusTabs` (single-line scroll or select). Keep all real backend actions; do not remove cancel/decline capability.

#### F18 · Events page clutter
- **What:** Events page stacks 6 stat cards (3 "Your events" zeros for new providers — verify exact set at implementation), Events/Past sessions tabs + host filter + 5 status chips; oversized empty camera-icon thumbnails; "Register" action unclear.
- **Fix:** Compact "your events" strip; hide zero-only blocks until relevant; single consolidated filter row from shared `FilterBar`; compact list rows/thumbnails (smaller media or placeholder icon tile); clarify Register vs Manage actions based on real backend semantics; preserve status/cancelled/archived behavior/tests. (Note: `EventLibrary.jsx` is a 10-line wrapper; check if `/dashboard/event-library` redirects — do not regress events-unified behavior.)

#### F19 · Efficiency gaps (P3)
- **What:** No column sorting, bulk selection, saved filters or keyboard shortcuts in Orders/Services/Finance/Notifications.
- **Fix:** Add sorting to Orders (and Finance tables where columns make sense), bulk actions for order states where backend allows, notifications bulk/undo, persisted filters via URL/local state. Keep scope realistic: implement sort + bulk where backend supports; note deferred enhancements explicitly rather than faking.

#### F20 · Mobile drawer keyboard trap (detailed in §2.2)

### 2.4 Additional verified strengths (preserve — do not regress)
- **Guided service creation (`New service` / `Edit service`):** 3-step progress (Listing Type → Details → Review), plain-language option cards for Service vs Course, persistent LIVE PREVIEW panel.
- **Withdrawal modal (staging, owner with balance):** "Available balance: 322,20 € · Minimum withdrawal €50", destination account, amount/fee/receive breakdown, "Processing takes 1–3 business days. You can cancel while the request is still pending."
- **Provider operations guide and theme/RTL foundations:** 16 guides / 68 steps with search, print, copy-link anchors, mobile contents accordion; dark mode 0 measured contrast failures; RTL Arabic no horizontal page scroll at 320/390 across audited routes.
- **Accessibility positives:** focus-visible 2px outlines on nav rows; every tested button/input had an accessible name; skip-to-content link exists in provider layout.

### 2.5 Persona red flags (context for prioritization)
- **Alex (impatient power user):** 15-order staging list requires scanning 8 pill tabs + competing pills; Notifications 4 control rows before first card; avatar says "GA".
- **Sam (accessibility-dependent):** closed drawer adds 18+ off-screen tab stops; small status badges fail contrast/readability; switches 34×19; password errors toast-only with no ARIA/focus.
- **Lena (provider owner):** pending order titles truncated in Action needed (count 8, five shown); Orders default interaction dominated by red Cancel / green Deliver; Messages shows 2.000,00 € vs 20,00 € order; Withdraw Funds disabled with explanation far away; Finance calls balance "escrow".
- **Jonas (provider rep, operations-only):** role-aware nav correctly hides Team/Finance (strength), but topbar shows "GA" instead of "JR" next to shared company identity; Order Detail still shows "Escrow & delivery" and API-facing copy.

### 2.6 Minor observations (fold into relevant WPs or defer as noted)
- Mobile topbar removes language switcher entirely (drawer has it); desktop shows it twice — resolved by D6.
- Guide/nav label "Guide" vs H1 "Provider operations"; service workspace highlights "My services" in topbar while H1 is service title — D8/WP-04/WP-11.
- Verification Centre mojibake filename + native "Choose Files" beside custom inputs — WP-12.
- Arabic tooltip bubble computes `right=433` at 390px viewport (hidden until opened); verify RTL clipping when triggered — add RTL tooltip check in WP-14 QA / shared tooltip if found broken.
- "Mark all read" no confirmation/undo — WP-09.
- 68-step provider guide is a very long single page (search/print work well); collapse sections beyond current guide to reduce scan burden — WP-13 (Guide) if low-risk, else flag.

---

## 3. Swarm execution plan

### 3.1 Waves, dependencies, parallelism

```
Wave 0 (serial-blocking, parallel to each other, disjoint files):
  WP-01 Foundation primitives & tokens      (owns ui.jsx + new shared provider controls)
  WP-02 Copy steward & terminology sweep    (owns provider locale files EN/DE/AR)

Wave 1 (parallel, once WP-01 + WP-02 merged; disjoint feature files):
  WP-03 Chat amount parity (server + Messages)
  WP-04 Shell, topbar & mobile drawer
  WP-05 Finance
  WP-06 Orders list
  WP-07 Order Detail
  WP-08 Dashboard
  WP-09 Notifications
  WP-10 Events
  WP-11 Services workspace
  WP-12 Settings & Verification Centre
  WP-13 Residual provider routes (Disputes, Team, Profile, Guide/TOC, Messages UI/ServiceTimelines/TimelineWorkspace)

Wave 2 (serial integration):
  WP-14 Docs, changelog, integration QA & cross-page audit
```

**Rules for the orchestrator:**
- Start WP-01 and WP-02 first; freeze their exported interfaces/keys before launching Wave 1.
- Each Wave-1 agent works in its own worktree/branch off the latest integration tip, touches only its listed owned files + its new spec file. Never edit `ui.jsx`, `UpdatedDashboardTopbar.jsx`, `DashboardSidebar.jsx`, `UpdatedDashboardLayout.jsx` unless it is WP-01/WP-04.
- Locale files are a shared hotspot: Wave 1 agents may append only the keys they own (same keys in EN/DE/AR) and must rebase before merge; WP-14 resolves final ordering/conflicts. Do not reformat/reorder locale files.
- Shared existing E2E specs: only edit an assertion if your change intentionally alters that behavior; otherwise add new assertions in your own new `client/e2e/provider-<area>-a11y.spec.js`. WP-14 runs the full suite and fixes regressions.
- Merge order: WP-01 → WP-02 → Wave 1 (one at a time rebased on tip) → WP-14. Prefer one integration push per wave (changelog once per push); if shipping WPs independently, each push needs its own changelog maintenance/improvement entry per `changelog` skill.
- Definition of Done per WP: acceptance criteria checked; i18n EN/DE/AR parity passes; touched routes walked at 1440×900 + 390×844 in light/dark and EN/DE/AR (or at minimum the language of changed copy + EN); existing tests updated intentionally and new spec green; no unrelated files touched; report which manual section needs updating (for WP-14).

### 3.2 Work-package overview

| WP | Wave | Title | Findings | Owns (primary files) | Depends on |
|---|---|---|---|---|---|
| WP-01 | 0 | Foundation: type scale, targets, shared filter/data primitives | F3, F5 (base), F8 (plural policy), F15/F14 primitives | `client/src/features/updatedDashboard/ui.jsx`, new `client/src/features/updatedDashboard/providerControls.jsx` (name TBD), `client/src/theme-tokens.css` only if token contrast fix needed | — |
| WP-02 | 0 | Copy steward: terminology, plurals, jargon, page-title strings | F1 (locale sweep), F8 (copy), F9 (copy) | `client/src/i18n/locales/{en,de,ar}/provider.js`; copy contract §5 | — |
| WP-03 | 1 | Chat order-context amount parity | F2 | `server/src/modules/chat/chat.services.js`; `server/tests/routes/*` new/owned test; `client/src/features/updatedDashboard/pages/Messages.jsx` only if display formatting needs adjustment | WP-01/02 for tests optionally |
| WP-04 | 1 | Shell chrome, avatar, mobile drawer a11y | F6, F7, F20, F5 (topbar), F8 (page titles) | `UpdatedDashboardLayout.jsx`, `UpdatedDashboardTopbar.jsx`, `client/src/features/dashboard-shell/DashboardSidebar.jsx`, `navConfig.js` (labels only if needed) | WP-01, WP-02 |
| WP-05 | 1 | Finance declutter, mobile table, withdrawal reason | F4, F13, F14, F1 (inline), F9 (wallet), F5, F3, F19 (sort) | `pages/Finance.jsx` | WP-01, WP-02 |
| WP-06 | 1 | Orders list action hierarchy, filters, sort/bulk | F17, F19, F5, F8 (usage), F9 (search helper), F3 | `pages/Orders.jsx` | WP-01, WP-02 |
| WP-07 | 1 | Order Detail copy/labels/layout | F1 (inline), F9, F8, F3, F5 | `pages/OrderDetail.jsx` | WP-01, WP-02 |
| WP-08 | 1 | Dashboard next-action queue & dedupe | F12, F1 (inline), F8, F3, F5 | `pages/Dashboard.jsx` | WP-01, WP-02 |
| WP-09 | 1 | Notifications mapping, compact controls, undo | F10, F11, F19 (bulk/undo), F5, F8, F3 | `pages/SPNotifications.jsx` (+ server notification serializer only if category bug is server-side; confirm first) | WP-01, WP-02 |
| WP-10 | 1 | Events page compaction | F18, F5, F8, F3 | `pages/MyEvents.jsx` (`EventLibrary.jsx` only if needed) | WP-01, WP-02 |
| WP-11 | 1 | Services workspace consistency | F8 (title/H1), F5, F3, F19 (services filter/sort if in scope) | `pages/MyServices.jsx`, `pages/ServiceWorkspace.jsx` | WP-01, WP-02 |
| WP-12 | 1 | Settings errors & Verification Centre states/upload | F15, F16, F5, F8 (counts), F9 (intro), F3 | `pages/Settings.jsx`, `pages/VerificationCentre.jsx` | WP-01, WP-02 |
| WP-13 | 1 | Residual routes polish (Disputes, Team, Profile, Guide/TOC, Messages UI, timelines/editor) | F3, F5, F8 (plurals/casing), minor observations | `pages/Disputes.jsx`, `pages/Team.jsx`, `pages/Profile.jsx`, `pages/Guide.jsx`, `pages/Messages.jsx` (UI only if not conflicting with WP-03), `pages/ServiceEditor.jsx`, `pages/ServiceTimelines.jsx`, `pages/TimelineWorkspace.jsx`, `client/src/features/documentation/ActionDocs.jsx` (shared with admin — test admin too) | WP-01, WP-02 |
| WP-14 | 2 | Docs, changelog, integration QA, cross-page audit | All acceptance verification; guide updates | `client/src/features/documentation/providerDocs.js` (plus providerDocs locale docs keys if not in WP-02 sweep), `server/src/modules/changelog/changelog.json`, integration fixes | All WPs |

### 3.3 Detailed work packages

#### WP-01 — Foundation: provider type scale, contrast, targets, shared controls
- **Findings:** F3, F5 (shared utilities), F8 (plural policy), primitives enabling F14/F15/F4.
- **Owned files:** `client/src/features/updatedDashboard/ui.jsx`; new shared provider controls file(s) under `client/src/features/updatedDashboard/` (e.g. `providerControls.jsx`); `client/src/theme-tokens.css` only if semantic foreground tokens need dark/light contrast adjustment; optional `client/src/i18n` plural helper only if the team chooses helper over neutral copy (coordinate with WP-02).
- **Required changes:**
  1. Define/export canonical typography constants/components: page title, section title, stat value, body, meta ≥12px, badge ≥11px bold; update `Badge`, `StatCard`, `EmptyState`, `Section`/card primitives in `ui.jsx` to the new scale; flatten nested card chrome where `ui.jsx` controls it; fix `Badge` tone foregrounds (`TONES`) for AA contrast in light/dark.
  2. Add shared hit-area helpers for inline links/ID links (44px min), switches, chips; ensure focus-visible ring tokens.
  3. Build shared `FilterBar` (search input ≥44px + primary status control + overflow/disclosure) and `StatusTabs` (single-line scrollable or select below breakpoint, full ARIA labels/counts), plus a responsive data list/table pattern helper if useful for Finance/Orders. Keep API small and documented in-code so Wave 1 can consume without editing `ui.jsx`.
  4. Decide the plural policy per D8 (neutral label/value copy vs keyed `_one`/`_other` helper); if helper, add it to i18n and document usage in the WP report; WP-02 applies strings.
  5. Do not rewrite page layouts in this WP; update shared components existing pages already use, and run the provider page smoke specs to catch breakage.
- **Acceptance criteria:**
  - `ui.jsx` exports usable primitives with default sizes matching D3; existing pages using `Badge`/`StatCard`/`EmptyState` visibly improve without page edits.
  - Badge contrast measured ≥4.5:1 in light and dark for green/blue/amber/red tones at 11px bold.
  - Shared controls are keyboard/focus accessible, ≥44px targets, RTL-safe (`ms/me` logical spacing), no horizontal page scroll at 320px.
  - New `client/e2e/provider-primitives-a11y.spec.js` (or component test) covers keyboard/target/contrast expectations; existing provider DOM tests pass (intentional snapshot/text updates only if expected).
- **Deliverable notes for WP-14:** exported component names + usage snippet; any token changes; plural decision.

#### WP-02 — Copy steward: terminology, plurals, jargon
- **Findings:** F1 (locale values), F8 (locale copy), F9 (locale copy).
- **Owned files:** `client/src/i18n/locales/en/provider.js`, `client/src/i18n/locales/de/provider.js`, `client/src/i18n/locales/ar/provider.js`. (Do not touch non-provider locale files; `common` keys only if listed in §5 and coordinated.)

- **Required changes:**
  1. Apply §5 terminology contract to every provider locale value: remove escrow/Treuhand/الضمان/GA Wallet claims; rewrite affected Finance, Orders, Order Detail, Dashboard, Messages, docs keys (`provider.docs.*`) in all three languages with natural, literal translations.
  2. Remove all `(s)` pseudo-plurals using the WP-01 plural decision; fix "1 reviews", sentence case and any stale developer-facing copy in provider values (e.g. "sent to the orders API", "Nothing is simulated", "wallet").
  3. Keep key names stable unless a key must be renamed (if renamed, update all three locales and note the keys for page WPs; avoid unnecessary churn).
  4. Produce a machine-readable/greppable audit result: no banned visible strings remain in provider locales.
- **Acceptance criteria:**
  - `npm run i18n:check --prefix client` passes with EN/DE/AR parity.
  - `grep` audit for `escrow|Treuhand|Treuhandkonto|GA Wallet|الضمان|\(s\)|orders API|simulated` across provider locale values returns zero user-visible hits.
  - German/Arabic translations are grammatical and mirror the literal lifecycle wording; Arabic avoids implying escrow custody while correctly saying payment is protected/held until confirmation (use the canonical sentence in §5).
  - No keys removed or left only in one language.
- **Deliverable notes for WP-14:** list of changed keys grouped by page; any new keys; any key renames; any copy needing page JSX fallback updates (cross-reference for WP-05/06/07/08/12).

#### WP-03 — Chat order-context amount parity
- **Findings:** F2.
- **Owned files:** `server/src/modules/chat/chat.services.js`; new/extended server E2E/API test under `server/tests/routes/` (own file to avoid collisions); `client/src/features/updatedDashboard/pages/Messages.jsx` only if necessary for display/fallback (do not restyle Messages here — WP-13 handles UI polish).
- **Required changes:**
  1. Fix `serializeOrderContext` to emit euros consistent with order APIs (`Order` mapper reference); audit `amount`, `optionPrice`, and any option/timeline price fields for unit consistency; don't change field names.
  2. Add a server E2E assertion that for a €20.00 (or seeded) order, chat context amount equals order detail and finance figures; also cover decimal amounts like 322.20.
  3. Visually verify thread order card shows `20,00 €` and matches Orders/Order Detail/Finance.
- **Acceptance criteria:** new server test fails before fix/passes after; `npm run test:e2e --prefix server` passes; `node --check server/src/modules/chat/chat.services.js`; client money display unchanged except correct value.

#### WP-04 — Shell chrome, avatar, mobile drawer
- **Findings:** F6, F7, F20, F5 (topbar/toggle), F8 (page titles).
- **Owned files:** `client/src/features/updatedDashboard/UpdatedDashboardLayout.jsx`, `UpdatedDashboardTopbar.jsx`, `client/src/features/dashboard-shell/DashboardSidebar.jsx`, `client/src/features/dashboard-shell/navConfig.js`; new `client/e2e/provider-shell-a11y.spec.js`.
- **Required changes:**
  1. **D6 layout:** keep exactly one language switcher, theme toggle, Home link and notification indicator/badge visible per viewport. Remove duplicates from topbar/sidebar as decided (topbar: bell + avatar; sidebar footer: language, theme, labelled Help, labelled Log out; single Home). Make Help/Log out text-labelled controls ≥44px. Ensure hidden responsive duplicates are not both accessible/focusable (use conditional render or `inert`/`hidden` appropriately, not just CSS hidden with focusable children).
  2. **Avatar:** derive initials from `firstName`+`lastName` → fallback `name` → email → "GA"; reuse shared helper; verify owner "Lena Schneider" shows "LS" in topbar; rep too.
  3. **Drawer a11y:** closed mobile drawer `inert`/`aria-hidden` and not tabbable; open drawer traps Tab/Shift+Tab, initial focus on close button (or heading/first nav — choose close button for predictability), Escape/overlay/route close, restore focus to hamburger on close. Desktop persistent sidebar remains normal; `aria-expanded`/`aria-controls` stay correct.
  4. **Page titles (D8):** align topbar `pageTitles` with canonical H1 names where this WP controls the map (e.g. `/dashboard/orders/:id` and `/dashboard/guide` naming rules — coordinate with WP-11/WP-13 for service workspace and guide title; pick a consistent convention and document it).
  5. Add Playwright tests: keyboard tab order at 390px never reaches hidden drawer; drawer trap/escape/focus restore; desktop duplicate counts (one language/theme/home/badge); initials for provider owner/rep; 320px no scroll.
- **Acceptance criteria:** all above tests green; visual check desktop/mobile light/dark/AR RTL; no role-based regressions for finance-access vs operations-only reps (rep still hides Team/Finance).

#### WP-05 — Finance
- **Findings:** F4, F13, F14, F1 (inline fallback strings), F9 ("GA Wallet"), F5, F3, F19 (sort).
- **Owned files:** `client/src/features/updatedDashboard/pages/Finance.jsx`; new `client/e2e/provider-finance-a11y.spec.js`.
- **Required changes:**
  1. **Summary consolidation:** collapse repeated money displays to one summary strip (available balance, protected/pending amounts, paid out — only fields the API provides; keep truthful labels per D1) + one state breakdown + transactions/withdrawals tables. Trim/merge "Wallet at a glance"/earnings block into the summary or a compact secondary section; keep the honest processing/window copy. Mobile: summary compacts instead of 8 stat cards before data.
  2. **Mobile table (F4):** "Orders by state" table renders as stacked rows/definition lists below `sm` (label/value per state including orders, gross, fee, net to you); desktop table intact; ensure DE works at 390/320.
  3. **Withdraw Funds (F14):** always show the local reason when disabled ("Minimum withdrawal €50 — €34 to go" computed from available balance; also handle loading, no payout destination, role without permission truthfully); `aria-describedby` links button to helper; optionally clicking/activating info opens the withdraw modal explaining requirements (only if it doesn't bypass validation); keep min in Payout schedule card or consolidate.
  4. **Copy:** replace inline escrow strings with payment-protection wording; "GA Wallet" removed; use WP-02 keys.
  5. **Targets/type:** chips/tabs/filter controls from WP-01; links/buttons ≥44px; type sizes per D3; flatten nested cards (KPI cards inside cards).
  6. **Filters/sort (F19 opportunistic):** move transaction filters above the table; add sorting where low-risk (date/amount) using shared pattern; do not overbuild.
  7. Keep withdraw/cancel withdrawal flows and tests intact; verify pending/processing/paid/cancelled statuses and cancel-while-pending.
- **Acceptance criteria:** mobile 320/390 EN/DE/AR has no clipped money/table; disabled-button explanation read by screen readers; no duplicate finance stat walls; detector budgets pass on this page; existing finance/withdrawal tests updated intentionally + new spec green.

#### WP-06 — Orders list
- **Findings:** F17, F19 (orders), F5, F8 (use neutral counts), F9 (search helper), F3.
- **Owned files:** `client/src/features/updatedDashboard/pages/Orders.jsx`; new `client/e2e/provider-orders-a11y.spec.js`.
- **Required changes:**
  1. **Tabs/filters (D5):** replace 8 wrapping pill tabs with shared `StatusTabs`/`FilterBar` (single-line scrollable or select on mobile), keep counts accurate and URL query `?status=` behavior compatible with existing routes/tests; one control row above list.
  2. **Row actions (F17):** one visually primary action per order state using real backend transitions (pending acceptance → Accept primary; active → Deliver/Mark delivered primary; completed/pending completion → contextual Review/Confirm if present; etc.). Move destructive Cancel/Decline into an overflow menu with confirmation dialog; secondary actions neutral (ghost/text); no red+green filled pills side by side. Ensure every action has accessible name + ≥44px hit area.
  3. **Mobile cards:** stacked rows with readable order ID/date/client, 44px link hit areas, non-wrapping dates, no pill-dominated layout.
  4. **Search helper text:** "Search by client, service or order ID." with no API jargon; pluralized counts neutral per D8.
  5. **Sorting/bulk (F19):** add sort control for orders (date/status/amount where client-side/server-supported) and bulk selection only where bulk endpoint/actions exist; otherwise document deferral. Do not fake bulk mutations.
  6. Typography/contrast per WP-01 primitives; touch targets ≥44px.
- **Acceptance criteria:** mobile screenshot/DOM at 390px shows one primary action + overflow; cancel/decline still work with confirmation; tabs single row; sorting works/persists as designed; new spec covers action hierarchy + hidden overflow + keyboard/labels; existing order specs green.

#### WP-07 — Order Detail
- **Findings:** F1 (inline fallbacks), F9, F8, F3, F5.
- **Owned files:** `client/src/features/updatedDashboard/pages/OrderDetail.jsx`; new `client/e2e/provider-order-detail-a11y.spec.js` (or extend new file owned).
- **Required changes:**
  1. Replace all escrow wording in JSX/t() fallbacks ("Escrow & delivery" → "Payment protection & delivery"; cancel/decline confirmation strings → "refund/return the client's payment"; "releases the escrow back" → "returns the payment to the client") using §5 terms.
  2. Remove developer-facing phrasing in client card ("Contact details returned by the orders API" → "Client contact details" or similar truthful label); remove "GA Wallet"/escrow notes for rep role while staying truthful about what reps can see (reps can see Order Detail but not Finance — don't reference finance-only features).
  3. Align topbar/H1 naming with WP-04 canonical convention; headings sentence case; neutral counts; typography/targets per WP-01; mobile layout no clipped content at 320/390; long titles wrap.
  4. Keep all order transitions/actions intact; do not remove real actions; verify states: pending acceptance, active, pending completion, completed, cancelled, refunded, dispute-open.
- **Acceptance criteria:** no banned copy in rendered DOM/source; detector/type/target checks pass on desktop/mobile; all action flows and existing order-detail tests green.

#### WP-08 — Dashboard
- **Findings:** F12, F1 (inline), F8, F3, F5.
- **Owned files:** `client/src/features/updatedDashboard/pages/Dashboard.jsx`; new `client/e2e/provider-dashboard-a11y.spec.js`.
- **Required changes:**
  1. **Next-action queue:** Action needed shows all items or an explicit truthful "+N more" link (count matches source data; no count 8 vs 5 mismatch); titles wrap/2-line clamp with full accessible name (no truncated "Visa Application As…" without access to full title); each row one primary action ≥44px.
  2. **Move dispute status** out of the Events card into Action needed or a Finance/payouts link/section (no dispute status inside events card); keep dispute link functional.
  3. **Merge service summaries:** remove duplicate "Your services"/"Your listings" stat repetition — one combined service summary card/section with real counts and action links; fix mobile header wrapping ("All services →" doesn't collide with active-students pill).
  4. **Quick actions:** remove or demote; if kept, ensure they don't duplicate header/nav and each links to a real action.
  5. Copy: escrow stat hints → D1 payment-protection wording; plural/type/target fixes per WP-01/02.
  6. Keep role-aware behavior: operations-only reps see non-finance cards correctly; owners with finance access see balance/protection as before (with truthful labels).
- **Acceptance criteria:** dashboard desktop/mobile EN/DE/AR light/dark walked; no duplicated service stat blocks; action-needed count/list consistent; events card no longer contains dispute status; detector/targets pass; existing dashboard specs updated intentionally + new spec green.

#### WP-09 — Notifications
- **Findings:** F10, F11, F19 (notifications bulk/undo), F5, F8, F3.
- **Owned files:** `client/src/features/updatedDashboard/pages/SPNotifications.jsx`; server notification serializer/mapper only if the category bug originates server-side (confirm by inspecting payload; if so, coordinate owning server file + test); new `client/e2e/provider-notifications-a11y.spec.js`.
- **Required changes:**
  1. **F10:** fix type→category mapping so an order-completed notification does not get "SERVICE CREATED"; add safe fallback category; format order references consistently as `#<id>` (not raw random IDs); rewrite "available to checkout shortly" to literal copy; verify category label keys in EN/DE/AR (if keys live in `common`, note WP-02/14).
  2. **F11:** consolidate top controls to one row via shared `FilterBar`: unread/all toggle + category filter (select/chips in one scrollable line) + overflow for actions; move Preferences into a modal/popover instead of inline expansion pushing feed; compact card layout (smaller padding/typography per D3); "Mark all read" gets undo toast (restores previous read/unread states) or confirmation; ensure controls/first card visible much earlier at 1440 and 390.
  3. **Bulk/undo (F19):** if easy, extend selection/undo pattern safely; at minimum mark-all undo.
  4. Targets ≥44px (chips/toggles), previews/tabs accessible, dark mode/AR RTL intact.
- **Acceptance criteria:** fixture/test proves correct category on order-completed; control stack height reduced (measure first card top < ~300px desktop / compact mobile); mark-all undo works and is keyboard/screen-reader accessible; existing notification/unread badge tests stay green; detector/targets pass.

#### WP-10 — Events
- **Findings:** F18, F5, F8, F3.
- **Owned files:** `client/src/features/updatedDashboard/pages/MyEvents.jsx` (`EventLibrary.jsx` only if wrapping needs sync); new `client/e2e/provider-events-a11y.spec.js`.
- **Required changes:**
  1. Replace 6-card stat wall (3 zero "Your events" cards for new providers) with compact "Your events" strip/summary; hide zero-only blocks until meaningful.
  2. Consolidate Events/Past sessions tabs + host filter + 5 status chips into one filter row (shared `FilterBar`/`StatusTabs`), preserving existing behavior and `?view=library` redirect.
  3. Compact empty camera-icon thumbnails into appropriate list rows/compact cards; clarify Register vs owned-event management actions literally (no fake actions); keep create/edit/status confirmation flows and calendar/Past sessions untouched functionally.
  4. Type/targets per WP-01; plural/casing per WP-02.
- **Acceptance criteria:** desktop/mobile EN/DE/AR; existing `provider-events*.spec.js` / events-unified green; detector/targets pass; no missing functionality (tabs, filters, create/edit/cancel/restore, registration links).

#### WP-11 — Services workspace consistency
- **Findings:** F8 (topbar title/H1), F5, F3, F19 (services filter/sort if low-risk).
- **Owned files:** `client/src/features/updatedDashboard/pages/MyServices.jsx`, `client/src/features/updatedDashboard/pages/ServiceWorkspace.jsx`; new `client/e2e/provider-services-a11y.spec.js`.
- **Required changes:**
  1. Make topbar label and H1/canonical name agree for `/dashboard/services/:id` (coordinate with WP-04 convention — either show service title/workspace name consistently or use a stable canonical label; keep page H1 truthful).
  2. Adopt shared `FilterBar`/filters on MyServices if it currently has multi-row chips; enforce 44px chips/tabs/links; raise type sizes per WP-01; flatten nested cards if flagged.
  3. Do not regress the guided 3-step ServiceEditor flow/live preview (strength) — ServiceEditor untouched except if shared primitives require minimal adoption; verify editing/new-service tests.
  4. Optional F19: sort/filter services if straightforward using shared pattern.
- **Acceptance criteria:** title/H1 consistency test; chip/action targets ≥44px; detector warnings reduced/zero on these routes; existing service/editor specs green.

#### WP-12 — Settings & Verification Centre
- **Findings:** F15, F16, F5, F8 (counts), F9 (intro), F3.
- **Owned files:** `client/src/features/updatedDashboard/pages/Settings.jsx`, `client/src/features/updatedDashboard/pages/VerificationCentre.jsx`; new `client/e2e/provider-settings-verification-a11y.spec.js`.
- **Required changes:**
  1. **Settings password (F15):** inline field errors for required/mismatch/API errors; `aria-invalid` + `aria-describedby` linked to visible error/requirements text; focus first invalid on submit; errors persist until user edits/re-submits; `aria-live` feedback; keep success snack. Apply consistent field error pattern to other Settings forms you touch (2FA, profile/preferences) without inventing backend rules.
  2. **Switches/toggles (F5):** enlarge to ≥44px hit area including settings/preference switches; visible labels, keyboard togglable, `role="switch"`/`aria-checked` or native checkbox semantics.
  3. **Verification Centre (F16):** if identity/category is already approved, render an approved summary card + next step instead of an enabled submission form; restrict request-type selector to types that can actually be submitted (not approved); dedupe status cards; fix counts per D8; rewrite verification intro to remove "Nothing is simulated" (explain manual admin review plainly).
  4. **Upload UX:** accessible custom dropzone/file label (styled input, keyboard focusable, shows chosen filename); sanitize/display filenames (normalize mojibake, truncate long names safely); keep accepted file types/size validation truthful (PDF/JPG/PNG ≤5MB per PRODUCT.md).
  5. Type/targets/dark/RTL per WP-01.
- **Acceptance criteria:** empty password submit shows inline errors tied to fields and focus moves; no toast-only errors; approved identity renders no enabled resubmit form; upload control reachable by keyboard and shows clean filename; existing settings/verification specs updated intentionally + new spec green.

#### WP-13 — Residual routes polish (Disputes, Team, Profile, Guide/TOC, Messages UI, timelines/editor)
- **Findings:** F3 (page sweep), F5 (targets incl. guide TOC 36px, order links etc.), F8 (plurals/casing), minor observations (guide label/H1, long guide section collapse, Arabic tooltip check noted to WP-14).
- **Owned files:** `pages/Disputes.jsx`, `pages/Team.jsx`, `pages/Profile.jsx`, `pages/Guide.jsx`, `pages/Messages.jsx` (UI only; coordinate with WP-03 which owns Messages money logic), `pages/ServiceEditor.jsx`, `pages/ServiceTimelines.jsx`, `pages/TimelineWorkspace.jsx`, `client/src/features/documentation/ActionDocs.jsx` (shared with admin docs — run admin-docs tests too); new `client/e2e/provider-residual-a11y.spec.js`.
- **Required changes:**
  1. Apply WP-01 type scale/primitives and ≥44px targets across these routes (notably guide TOC links 36px, timeline/editor buttons, message rows/links); replace ad-hoc sub-12px font sizes left after WP-01.
  2. Fix `(s)`/casing usages in these pages/keys (coordinate with WP-02; WP-02 handles locale values, this WP handles any inline JSX strings/fallbacks and component labels).
  3. Guide: align nav "Guide" vs H1 "Provider operations" (or canonical label), consider collapsing non-active guide sections for scan length (if implemented, keep search/print/copy-link/deep-link behavior + existing provider-guide tests; ActionDocs changes must not regress admin documentation).
  4. Do not regress guided service editor, timelines, disputes workflows; keep admin docs E2E green.
- **Acceptance criteria:** detector/target sweeps pass on these routes desktop/mobile; guide/admin-docs/provider-guide/editor specs green; no new warnings; changed copy in EN/DE/AR.

#### WP-14 — Docs, changelog, integration QA & cross-page audit
- **Findings:** All acceptance verification; AGENTS documentation/changelog requirements.
- **Owned files:** `client/src/features/documentation/providerDocs.js`, relevant `provider.docs.*` keys if not already covered by WP-02 (coordinate; WP-02 already sweeps values), `server/src/modules/changelog/changelog.json`, integration fixes across files as needed to resolve conflicts/test breakage.
- **Required changes:**
  1. **Merge & integrate:** rebase/merge WP-01→02→Wave 1→this WP; resolve locale/conflict edits; run full verification commands (client i18n/eslint/build/Playwright; server node --check + test:e2e; `npm run eval:changelog`).
  2. **Cross-page rendered audit:** re-run detector + custom contrast scan on all 14 provider routes desktop 1440×900 & mobile 390×844 in EN/DE/AR, light/dark spot-check; verify 0 undersized/tiny text warnings, 0 horizontal page overflow at 320px, all targets ≥44px, keyboard drawer behavior, no console errors; verify Arabic tooltip at 390px doesn't clip offscreen (if broken, fix/flag).
  3. **Provider guide updates:** update `providerDocs.js` sections for changed workflows — verify terminology (no escrow), page control explanations (Finance summary/withdrawal rules, Orders actions/overflow, Notifications controls/undo, Verification approved state, Dashboard next-action queue, guide/TOC); add/adjust sections only for features/actions that exist. Update EN/DE/AR docs copy via WP-02 or same commit; run i18n check.
  4. **Changelog:** load `changelog` skill; add release entry/entries for the provider UX hardening (plain-language title, outcome summary, concrete highlights, real `where` routes, `actors` including provider roles, `sourceLinks` to real changed files). After push, set `commit` to deployed short SHA and push the changelog update; verify deploy green.
  5. **Verification report:** capture before/after metrics (detector warnings 191→?, target failures→0, contrast pass, tests counts) and include in the PR/summary; confirm production `/` + `/health` + provider routes; walk affected provider route with demo account.
- **Acceptance criteria:** all verification commands pass; production deploy green; docs truthful and complete; changelog entry present and linked to deployed commit; no unrelated untracked files committed.

---

## 4. Findings → Work package traceability

| Finding | Primary WP | Secondary / coordination |
|---|---|---|
| F1 escrow copy | WP-02 (locale sweep) | WP-03/05/06/07/08 inline fallbacks; WP-14 guide audit |
| F2 amount parity | WP-03 | WP-14 cross-check Orders/Order Detail/Finance |
| F3 tiny text/contrast | WP-01 | All page WPs adopt; WP-14 detector audit |
| F4 mobile Finance table | WP-05 | WP-14 320/390 DE check |
| F5 44px targets | WP-01 (helpers) | WP-04 (shell), WP-05/06/07/08/09/10/11/12/13 |
| F6 avatar "GA" | WP-04 | — |
| F7 shell duplication | WP-04 | — |
| F8 plurals/casing/titles | WP-02 (locale) | WP-04 (pageTitles), WP-06/07/11/12/13 usages |
| F9 jargon | WP-02 + WP-07 | WP-05 (wallet/search), WP-06 (orders hint), WP-12 (verification intro) |
| F10 notification category/IDs | WP-09 | WP-14 server-side check if mapping lives in notification service |
| F11 notifications controls | WP-09 | WP-01 FilterBar |
| F12 dashboard clutter | WP-08 | — |
| F13 finance repetition | WP-05 | — |
| F14 disabled withdraw reason | WP-05 | WP-02 copy keys |
| F15 password errors | WP-12 | WP-01 inline error pattern if shared |
| F16 verification approved/upload | WP-12 | — |
| F17 order rows | WP-06 | WP-01 StatusTabs/controls |
| F18 events clutter | WP-10 | WP-01 FilterBar |
| F19 sorting/bulk/shortcuts | WP-06 + WP-09 | WP-05/11 opportunistic; document deferrals |
| F20 drawer focus | WP-04 | WP-14 keyboard regression sweep |

---

## 5. Copy contract (source of truth for WP-02 and all inline fallbacks)

### 5.1 Banned in user-facing provider copy
`escrow`, `escrow-protected`, `Escrow & delivery`, `Treuhand`, `Treuhandkonto`, `treuhandgeschützt`, `الضمان`, `مبلغ الضمان`, `أموال الضمان`, `GA Wallet`, `Wallet at a glance` (replace with earnings/payouts), `segregated`, `custody account`, `Stripe Connect`, `spendable wallet`, `(s)` pseudo-plurals, `orders API`, `API`, `endpoint`, `payload`, `simulated` in provider instructions/copy.

### 5.2 Canonical wording patterns (use as meaning, adapt grammar natural to each locale)
| Concept | EN | DE | AR |
|---|---|---|---|
| Payment protection status | "Payment is protected until the client confirms delivery. If no dispute is raised, it is released after the 14-day review window." | "Die Zahlung ist bis zur Bestätigung der Lieferung geschützt. Wird kein Streitfall eröffnet, wird sie nach der 14-tägigen Prüfungsfrist freigegeben." | "تبقى الدفعة محمية حتى يؤكد العميل التسليم. وإذا لم يُفتح نزاع، تُفرج عنها بعد فترة المراجعة البالغة 14 يومًا." |
| Short status/hint | "Protected until delivery" / "Protected until completion" | "Geschützt bis zur Lieferung" / "Geschützt bis zum Abschluss" | "محمية حتى التسليم" / "محمية حتى الإكمال" |
| Order detail section | "Payment protection & delivery" | "Zahlungsschutz & Lieferung" | "حماية الدفع والتسليم" |
| Release to provider | "released to your available balance after the review window" | "nach der Prüfungsfrist Ihrem verfügbaren Guthaben gutgeschrieben" | "تُفرج إلى رصيدك المتاح بعد فترة المراجعة" |
| Refund wording | "refund the client's payment" / "returns the payment to the client" | "Zahlung des Kunden erstatten" / "Zahlung an den Kunden zurückgeben" | "استرداد دفعة العميل" / "إعادة الدفعة إلى العميل" |
| Finance header | "Earnings & payouts" (replaces "GA Wallet") | "Guthaben & Auszahlungen" | "الأرباح والمدفوعات" |
| Finance wallet block | "Earnings & payouts at a glance" / "How your money moves" | "Guthaben & Auszahlungen im Überblick" / "So fließt Ihr Geld" | "الأرباح والمدفوعات في لمحة" / "كيف تتحرك أموالك" |
| Dispute note | "Disputes under review: {count}. Protected payments stay on hold until the resolution is final." | "Streitfälle in Prüfung: {count}. Geschützte Zahlungen bleiben bis zur endgültigen Entscheidung zurückgehalten." | "نزاعات قيد المراجعة: {count}. تبقى الدفعات المحمية محتجزة حتى يصبح القرار نهائيًا." |
| Search helper | "Search by client, service or order ID." | "Suche nach Kunde, Leistung oder Bestellnummer." | "ابحث حسب العميل أو الخدمة أو رقم الطلب." |
| Wallet pill stat | "Protected until delivery" | "Geschützt bis zur Lieferung" | "محمية حتى التسليم" |
| Plurals | Use neutral `Label: {count}` or keyed plural helper — never "(s)" | same | same |

*(Notes: "held by Germany Assist" is acceptable only where the surrounding sentence makes clear it is protected payment/received funds, not a segregated escrow account. Payouts are manual admin transfers; do not claim automatic bank payouts or fees that aren't real. "Available balance" means the provider's withdrawable ledger balance. Keep the actual 14-day window and 3-day acceptance constant from PRODUCT.md unless backend config exposes otherwise.)*

### 5.3 Copy-specific key anchors (not exhaustive — WP-02 greps all provider values)
- Finance: `provider.finance.*` (header line ~482, `pendingNetHint`, `escrowHint`, disputes review, `walletTitle`, `walletHint`, wallet explanation keys ~521-537 EN / DE 536-554 / AR 520-538).
- Orders: `provider.orders.escrowHint` (EN 305 / DE 315 / AR 307), empty-copy line ~314/324/316.
- Order Detail: `provider.orderDetail.escrowTitle`, `escrowText` (EN 346-347 / DE 357-358 / AR 348-349) + inline fallbacks at `OrderDetail.jsx:508,901,952,974`.
- Dashboard: `provider.stat.inEscrowUntilDelivery` (EN 127 / DE 127 / AR 127), dashboard dispute count/key ~162.
- Docs: `provider.docs.dashboard.s2Text` (EN 984 / DE 1006 / AR ~), finance docs keys (~1097 DE / 1072 AR), cancellation keys (`provider.orders.cancelOwnIntro` etc).
- Plural keys: `provider.dashboard.actionNeededCount`, `provider.dashboard.disputesUnderReview`, `provider.orders.count`, `provider.finance.orderCount`, `provider.finance.disputesReview`, `provider.verification.requestsOnRecord`, `provider.verification.credentialsOnRecord`, `provider.team.statsMembers`, plus "1 reviews" wherever it lives.
- Jargon: `provider.orders.escrowHint`, Order Detail client card, Verification intro, Finance header.

---

## 6. Verification & QA matrix

### 6.1 Functional/E2E gates
| Gate | Command | Pass condition |
|---|---|---|
| i18n parity | `cd client && npm run i18n:check` | EN/DE/AR parity; static t() calls resolve |
| Lint | `cd client && npx eslint src` | 0 errors (pre-existing warnings not worsened) |
| Build | `cd client && npm run build` | Success |
| Client E2E | `cd client && npx playwright test --reporter=line --workers=2` | Full suite green (new + updated specs included) |
| Server syntax | `node --check <changed server js>` | Pass |
| Server E2E | `cd server && npm run test:e2e` | Full suite green incl. chat parity + notifications mapping if server-side |
| Changelog | `npm run eval:changelog` | Pass |

### 6.2 Rendered UI audit (WP-14 + each page WP spot-checks)
- **Pages:** all 14 provider routes + order detail + service workspace/new/edit + notifications preferences + create-event modal + withdraw modal (staging/demo data for rich states).
- **Viewports:** 1440×900 desktop, 390×844 mobile, 320px overflow sweep; light + dark; EN + DE + AR (RTL) for changed surfaces.
- **Detector budget:** rendered HTML scans of audited provider pages — 0 `undersized-ui-text`, 0 `tiny-text`, nested-cards only semantic/0; source scan of `updatedDashboard`/`dashboard-shell` should not introduce new warnings (known false positive: `Arial` in Finance print CSS).
- **Contrast:** computed foreground/background ≥4.5:1 for normal text (≥3:1 large), including status badges and dark mode.
- **Targets:** measure visible interactive elements at 390px — effective hit box ≥44px height (and width for icon-only).
- **Keyboard:** Tab order from top of page at 390px never lands off-screen; drawer trap/escape/focus restore; all actions reachable; focus-visible ring visible; modals trap focus/return focus.
- **Content:** Messages/Orders/Order Detail/Finance amounts agree; no banned copy in rendered provider DOM/locale values; plural/casing checks.
- **RTL:** Arabic no horizontal overflow/clipping; tooltip/popover placement verified.
- **Roles:** walk as `service_provider_root` (owner with finance access) and `service_provider_rep` (operations-only) — no finance-only controls visible to reps, no fake actions; manual transfer/withdrawal rules remain literal.

---

## 7. Open product decisions & follow-ups (not in this swarm)

1. **Systemic escrow copy outside provider portal:** Public (`public.hero.escrow`, `public.trust.escrowTitle/Body`, legal Terms section 7 "Payments, fees and escrow", auth, client order copy), client portal (`client.orderDetail.escrow*`, dispute notes), admin (`admin.general.heldInEscrow*`, disputes/escrow hints/docs), legal pages (`TermsPage.jsx`, `PrivacyPage.jsx`), `readme.md`, `docs/payments-test-runbook.md`, analytics keys. `PRODUCT.md` says claims must be literal everywhere; legal/public changes require product/legal approval and are explicitly out of scope for this provider-portal swarm. Recommend a follow-up ADR/ticket.
2. **Client/admin portal a11y/UX:** same tiny-text/target issues exist on dashboard surfaces outside provider scope; `docs/profile-ux-review.md` context shows legacy migration debt.
3. **Public `/signin` detector findings** (13 desktop / 6 mobile warning) out of scope.
4. **Production demo provider deactivated:** `provider@germanyassist.dev` sign-in fails because `user_roles.is_active=false`; verify live with an active provider owner account or seed/test data locally/staging. Do not modify production user data. Staging demo provider (`Lena Schneider`) has rich populated states; production and staging UI differs only by docs/changelog commits.
5. **F19 richer features:** keyboard shortcuts, saved filters and backend-dependent bulk order actions should only ship if backend supports them; otherwise track as enhancements.
6. **Guide structure:** 68-step single page; collapsing non-active guide sections is nice-to-have and must preserve search/print/copy-link/deep-link behavior.
7. **Staging seed anomaly** (resolved dispute date before opened date) is data-only, not a UI finding; do not count.

---

## 8. Evidence & method appendix

- **Method:** Assessment A inline against `critique-rubric.md`; Assessment B `impeccable detect` source + rendered authenticated HTML scans; authenticated headless Playwright inspection on production/staging; no repo files changed by the review.
- **Scores (Design Health):** 24/40 (60%, Acceptable) — Visibility of System Status 3, Match System/Real World 2, User Control & Freedom 3, Consistency & Standards 2, Error Prevention 2, Recognition Rather Than Recall 3, Flexibility & Efficiency 2, Aesthetic & Minimalist Design 2, Error Recovery 2, Help & Documentation 3. Target is to move the 2s and 3s toward 4 through the decisions above.
- **Strongest points to preserve:** guided 3-step service creation with live preview; withdrawal modal summary; 16-guide/68-step searchable provider manual with print/copy-link/mobile contents accordion; dark mode and RTL Arabic foundations with no horizontal overflow at 320/390 across audited routes; focus-visible outlines and accessible names on tested controls.
- **Detector counts:** Source scans updatedDashboard + dashboard-shell = 1 warning (false positive: `font-family: Arial` in print receipt template `Finance.jsx:~123`); LanguageSwitcher/ThemeToggle/ActionDocs = 0. Rendered authenticated provider HTML scans (10 production pages: dashboard, orders, finance, notifications, services, settings, events desktop; dashboard, orders, finance mobile) = **191 warnings**: 124 `undersized-ui-text`, 57 `tiny-text`, 10 `nested-cards` (10px: 67; 10.5px: 71; 11px: 20; 11.5px: 23). Unauthenticated scans only reached `/signin` (13 desktop / 6 mobile; out of scope).
- **Visual/evidence coverage:** active owner account (Testing company: 2 approved services, 1 order, 8 unread notifications, approved verification, event data) at 1440×900 & 390×844 across 14 provider routes plus order detail, service workspace/edit/new, notifications preferences, create-event modal; staging demo provider for rich states (15 orders, 7 open/active, 3 disputes, 14 services, 322.20 € balance, withdraw modal); dark mode; AR/DE dashboard/orders/finance; 320px overflow sweep (no horizontal page scroll found at 320px on any route); dark mode 0 measured contrast failures. Wrapper components not separately routable (e.g., `TimelineWorkspace`, `ServiceTimelines`) were covered via their routes/service surfaces during audits.
- **Known noise/limitations:** no axe-core package installed — contrast measured with custom computed-style scan + detector; no live-server/overlay injection; transient `401 /api/auth/profile` hydration request observed on navigation and recovered automatically (not counted); staging seed anomalies not counted; evidence screenshots/temp artifacts were deleted and no repo files were changed by the critique.
- **Rubric answers/questions for design direction (carry into implementation decisions):**
  - What should the single accurate payment-protection sentence be everywhere (ANSWERED D1/§5: canonical sentence; "escrow" banned from provider copy).
  - Collapse Dashboard "Your services"/"Your listings"/"Quick actions" into one next-action queue (ANSWERED D6/F12 → WP-08).
  - Design mobile dashboard/orders/finance around three tasks first: accept/deliver, read a client thread, check/withdraw money (Guiding principle for WP-05/06/08/13).
  - Share one filter component across Orders/Services/Notifications/Events instead of 2–8 pill tabs per page (ANSWERED D5/WP-01).
  - Move help content inline next to confusing states (disabled withdrawal, approved verification, acceptance window) instead of only in the long guide (ANSWERED D7/WP-05/WP-12; add contextual guide links using provider docs anchors).
