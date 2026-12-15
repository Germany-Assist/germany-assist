# Events & Event Library — UX/UI and Implementation Review

- **Date:** 2026-12-15
- **Scope:** Public events (`/events`), client events (`/dashboard/events`), provider My Events (`/dashboard/events`), provider Event Library (`/dashboard/event-library`), admin Events (`/dashboard/events`), event registration/comments/emails, and the in-app guides/README that describe them.
- **Out of scope:** Unrelated working-tree changes present during the review (`FooterSection`, `NavigationBar`, path pages, i18n base/service keys, changelog, etc.). Do not touch or fold those into event work packages.
- **Deliverable type:** Review + executable implementation backlog. No product code was changed by this review.

## 0. Implementation status — 2026-12-15

The backlog below has been implemented (WP-01 through WP-11) with the explicit product decision that **Events and Event Library live under one Events umbrella**:

- **Provider:** one `/dashboard/events` page with **Events** and **Past sessions** tabs. The separate Event Library sidebar entry is removed; `/dashboard/event-library` redirects to `/dashboard/events?view=library`.
- **Client:** `/dashboard/events` has **Upcoming**, **My registrations** and **Past & recordings** tabs, including self-cancel and calendar links.
- **Public:** `/events` has **Upcoming events** and **Past sessions** (searchable), every session has a canonical `/events/:id` page with share, `.ics` calendar, recording, host and comments, and home discovery cards deep-link to that page.

| Work package | Status | What shipped |
| --- | --- | --- |
| WP-01 | Implemented | `Germany Assist` host constant, truthful recording states/copy, no Google Meet/library claims, generic session-link email copy, accurate duplicate-registration flags, truthful seed/doc copy |
| WP-02 | Implemented | Local-calendar `parseDateOnly`/`formatDateOnly` in both dashboard date helpers; date-only values no longer shift a day in western timezones |
| WP-03 | Implemented | Past-session queries exclude cancelled/archived unless explicitly requested; recording warnings only for eligible events; `recordingPublishedAt` preserved on unchanged edits; accurate completed-stat hints; error states hide empty states |
| WP-04 | Implemented | Server-backed admin search/pagination/counts, confirmation modal for status changes, shared timezone control preserving stored IANA zones, recording warning/status, thumbnail preview, no nested interactives |
| WP-05 | Implemented | `endTime` model/migration/validation/serialization (legacy rows derive +60 min), shared `TimezoneSelect` and `EventFormFields`, validated IANA timezones, registration deadlines close at 23:59 in the event timezone, local-date public filtering |
| WP-06 | Implemented | `/events/:id` public detail page, public active/recorded visibility rules and 404 for hidden events, Past sessions tab/search, add-to-calendar ICS, share fallback, shared `EventCard`/`EventLibraryCard`/`EventComments`, home deep links, signed-in hero CTA |
| WP-07 | Implemented | RFC 5545 `.ics` endpoint, generic confirmation template with calendar link, cancellation/update/recording-available/reminder templates, lifecycle triggers, 24h/1h idempotent reminder service and cron, admin/provider docs updated |
| WP-08 | Implemented | Provider/admin registrant list (search/status/pagination), cancel/restore with transactional capacity updates, CSV export, client registration list and self-cancel, provider/admin detail registrant UI, client My registrations UI |
| WP-09 | Implemented | Past sessions search (title/description), recording-status and host filters, skip-stats library queries, redesigned concise cards, responsive states/error handling, no nested links/buttons, docs updated |
| WP-10 | Implemented | Time-based “Live soon” (≤24h) vs Upcoming, scope filter (`All hosts`/`My events`/`Platform`), owner detail links/recording actions, shared create/edit form with inline field errors/char counters/thumbnail preview, empty-state create CTA |
| WP-11 | Implemented | Comment visibility rules (active or completed-with-recording only), server pagination and sort, masking notice, Load more UI, provider/admin moderation UI with confirmation, tests |
| WP-12 | Deferred roadmap | Waitlist, unique join redirect/tracking, advanced discovery, transcript/content library and analytics funnel remain planned epics; not part of this implementation |

### Verification evidence for this implementation

| Check | Result |
| --- | --- |
| `npm run i18n:check --prefix client` | Passed — 4,877 keys in EN/DE/AR, 3,298 static `t()` calls resolved |
| `npx eslint src` (`client`) | Passed — 0 errors (4 pre-existing warnings outside event code) |
| `npm run build --prefix client` | Passed |
| `node --check` on changed/new server event files | Passed |
| `npm run test:e2e --prefix server` | **176 passed, 0 failed** (including new `eventsUnified.e2e.test.js` with 16 cases) |
| `npx playwright test --reporter=line --workers=2` (`client`) | **447 passed, 1 skipped** (including new `events-unified.spec.js` 20 cases across desktop/mobile) |

Unrelated concurrent working-tree changes for provider team access remain outside this event delivery and were not folded into the event commit.

## 1. Verification performed

| Check | Result |
| --- | --- |
| `npm run i18n:check --prefix client` | Passed — 4,645 keys in EN/DE/AR, 3,171 static `t()` calls resolved |
| `npm run build --prefix client` | Passed (`vite build`, 2,238 modules) |
| `node --check` on `event.services.js`, `event.controller.js`, `event.validator.js`, `eventComment.service.js` | Passed |
| Relevant existing Playwright specs (`public`, `provider-events`, `provider-events-account`, `provider-review`) | 47 passed, 1 skipped (both desktop and mobile Chromium projects) |
| Temporary Playwright audit (created, run, then removed) | Reproduced the bugs below: public “Recorded” badge on an unreleased upcoming event, `Germany Assists` typo leaking to UI, date-only event rendering one day early in `America/New_York`, “Live soon” on a future event, full-length library description, nested `a > button`, missing admin search/pagination, one-click admin cancellation, and admin timezone select showing `Europe/Berlin` for a stored `Asia/Tokyo` event |

All line references below are to files at the reviewed revision. The existing event tests are useful but mostly mock the API; the defects in section 3 are gaps in both code and assertions.

## 2. Current experience map

| Surface | Who | What exists today |
| --- | --- | --- |
| `/events` — `client/src/pages/EventsPage.jsx` | Guests, clients, providers | Hero, “Upcoming events” grid from `GET /events`, detail modal, public comments, registration modal. No dedicated event page/URL, no search/filter, no past/recordings section. |
| `/dashboard/events` (client) — `ClientEvents.jsx` | Clients | Duplicate of public upcoming cards with a details modal but **no comments**, no registrations list, no library/recordings. |
| `/dashboard/events` (provider) — `MyEvents.jsx` | Providers | Tabs by status, six stat cards (own + platform), cards mixing owned and platform events, create/edit modals, status confirm modal, registration modal for platform events. No attendee list. |
| `/dashboard/event-library` — `EventLibrary.jsx` | Providers | Server-paginated list of `past=true` events (own + platform) with thumbnail, recording/pending badge, host, full description, external recording link. |
| `/dashboard/events` (admin) — `AdminEvents.jsx` | Admins | Stat cards, status tabs, table limited to first 100 events, create/edit modal, detail modal with status actions (no confirmation). No attendee list, search, pagination, or comment moderation UI. |
| Emails / guides | Registered attendees, providers, admins | Registration confirmation email only. Provider/admin docs and README describe recordings and event library inconsistently with what clients can access. |

## 3. Findings register

### P0 — Truthfulness, broken logic, and small high-impact defects

| ID | Finding | Evidence |
| --- | --- | --- |
| F-01 | **Platform host name typo leaks to every platform event.** API falls back to `Germany Assists`; public/client helper only normalizes exact `Germany Assist`. | `server/src/modules/events/event.services.js:46,94`; `client/src/pages/EventsPage.jsx:29-33`; `client/src/features/home/discoveryUtils.js:70-73`; `client/e2e/support/mocks.js:1760` |
| F-02 | **Every upcoming event is labelled “Recorded”.** `isRecorded` is always true by design (create forces `true`, model default `true`), but the public card and detail use it as recording availability. No published recording link is rendered anywhere on public pages. | `EventsPage.jsx:276-280,393-397`; `event.services.js:70-71,160`; `providerEvent.js:92-96` |
| F-03 | **False/misleading recording claims across copy.** Public hero promises recordings in “your library”; registration email says “Google Meet link” (events use Zoom/Teams too) and says recordings are in “your event library” although clients have no event library; provider library subtitle leaks implementation wording (“A recording link is shown only when the events API publishes one”). | `client/src/i18n/locales/en/public.js:152,179-180,185-186`; `server/src/services/email/templates/eventRegistrationTemplate.js:28,40`; `client/src/i18n/locales/en/provider.js:725-726`; `client/src/config/routesConfig.js:562-565` (only provider route has `event-library`); `client/src/features/events/EventRegistrationModal.jsx:156-161,256-258` |
| F-04 | **Date-only event dates render one day early in western timezones.** `formatDate("2027-01-20")` uses `new Date(value)` (UTC midnight) then renders in local timezone. Verified in Playwright with `America/New_York`: displayed `19 Jan 2027`. Affects public cards, provider cards/library, admin table/modal, client dashboard. | `client/src/features/updatedDashboard/ui.jsx:75-84`; usages in `EventsPage.jsx:301,414`, `MyEvents.jsx:615,774`, `EventLibrary.jsx:183`, `AdminEvents.jsx:419,678` |
| F-05 | **Event Library includes cancelled and archived past events as “Recording pending”.** `past=true` adds `status = completed OR eventDate < today` without excluding cancelled/archived, so both leak into the library. Provider My Events also shows “Recording is required for every session” on past cancelled/archived events. | `event.services.js:188-199`; `EventLibrary.jsx:108-226`; `MyEvents.jsx:120-126,636-662,790-816` |
| F-06 | **`recordingPublishedAt` resets to now on every edit.** Both edit forms always send `recordingUrl`, even unchanged; `updateEvent` sets `recordingPublishedAt = new Date()` whenever `updates.recordingUrl` is truthy. | `event.services.js:389-393`; `MyEvents.jsx:108,251`, `AdminEvents.jsx:230-236` |
| F-07 | **Admin destructive actions apply on one click with no confirmation**, while providers get a confirm modal. | `AdminEvents.jsx:253-274,718-757`; compare `MyEvents.jsx:286-317,1235-1271` |
| F-08 | **Duplicate registration confirms “we sent the link” even when no email was sent.** Existing registration with `confirmationSentAt` returns no `emailQueued`; UI treats `undefined` as success. Failed send on the `alreadyRegistered` resend path is also not reported. | `event.services.js:623-639`; `EventRegistrationModal.jsx:149-161` |

### P1 — Major UX/parity gaps and implementation risks

| ID | Finding | Evidence |
| --- | --- | --- |
| F-10 | **No unique public event page, deep link, or share.** Cards open a modal; home discovery cards all link to `/events`; `GET /events/:id` exists but `getPublicEvent` is unused and only serves active events. Past event pages cannot stay live for recordings/share. | `EventsPage.jsx:344-350,378-599`; `DiscoverEventCard.jsx:12`; `DiscoverSpotlight.jsx:170`; `providerPortalApi.js:19-25`; `event.services.js:497-506` |
| F-11 | **No event end time/duration, calendar export, or reminders.** Model has only date, start time, date-only deadline. No `.ics`/calendar invite, no add-to-calendar button, only initial confirmation email. | `providerEvent.js:49-66`; `EventRegistrationModal.jsx`; `EventsPage.jsx`; `eventRegistrationTemplate.js:21-42` |
| F-12 | **Deadlines and “today” use UTC instead of event timezone.** Deadline is end-of-day UTC (`T23:59:59Z`); registration deadline is date-only and displayed without a time; `listPublicEvents` uses UTC today. An `America/New_York` event closes hours early. | `event.services.js:54-55,484-488,554-555` |
| F-13 | **Admin Events is silently capped at 100 events, has no search/pagination, and tab counts come from loaded rows.** Server already supports `search`, `page`, `limit`, `status`, and `meta.counts`. | `AdminEvents.jsx:107-142`; `event.services.js:171-207,225-238,323-329` |
| F-14 | **Admin timezone select silently disagrees with stored value.** Admin select has six options; provider accepts arbitrary text. Verified: stored `Asia/Tokyo` renders the first option `Europe/Berlin` in the edit modal while state still holds `Asia/Tokyo`. Provider uses free-text input instead. | `AdminEvents.jsx:43-50,543-554`; `MyEvents.jsx:1001-1008,1199-1206`; `event.validator.js:78-84` |
| F-15 | **Stat hints are untruthful.** “Your completed events / Platform completed events / Completed” show all completed events but hint “Recordings available”. Admin detail also doesn't warn when a completed event lacks a recording while provider UI does. | `MyEvents.jsx:435-441,494-503`; `AdminEvents.jsx:319-325`; `EventLibrary.jsx` |
| F-16 | **Mix of owned and platform events in one provider list is hard to scan.** Two rows of six stat cards, combined tab counts, badges per card, and active events all show “Live soon” regardless of date (even months ahead). | `MyEvents.jsx:387-504,538-577`; verified with a +7-day mock event |
| F-17 | **Provider/Admin cannot see or manage registrants.** Only `registeredCount` is shown; `EventRegistration` stores name/email/profession/status and has an unused `cancelled` enum, but no list/export/cancel endpoints or UI. | `eventRegistration.js:10-62`; `event.routes.js:61-125`; `MyEvents.jsx`; `AdminEvents.jsx` |
| F-18 | **Cancellation/reschedule/recording notifications are not implemented**, yet seed data claims “Registered attendees were notified”. Cancelling only updates status; publishing a recording sends no email. | `event.services.js:416-481`; `devAccounts.seed.js:1560`; search shows no event email call outside registration |
| F-19 | **Event Library is a raw list, not a library UX.** No search, host/scope filter, recording-status filter, count, sort, or date grouping; full 2,000-char description is rendered; redundant “Always recorded” badge on every card (since always true) alongside recording badge; CSS backgrounds have no alt/error fallback; title is a `<span>`, not a heading; error state also renders empty state. | `EventLibrary.jsx:93-233`; verified full description and nested interactive |
| F-20 | **Nested interactive elements** (`<a><Button>`) on Event Library and Admin Events are invalid HTML and keyboard/AT problems. | `EventLibrary.jsx:207-211`; `AdminEvents.jsx:713-717`; verified `a button` count > 0 |
| F-21 | **Public events page lacks discovery and conversion basics.** No search/filter/count, no past/recordings section, no host profile link, hero primary CTA is “Browse services”, “Create a free account” is shown even to signed-in users, no spots-left/sold-out distinction, no share/save. Cards show `isRecorded` badge instead of actual recording availability. | `EventsPage.jsx:142-170,255-372`; `EventsPage.jsx:133-135` (`isAuthenticated` only used for comments) |
| F-22 | **Client dashboard Events duplicates public events but omits comments**, has no “My registrations”, no cancel registration, and no library/recordings. Confirmation email points clients to a library that does not exist. | `ClientEvents.jsx`; `routesConfig.js:471-476`; `eventRegistrationTemplate.js:40` |
| F-23 | **No event schedule data foundation for calendar/product parity**: no end time, no timezone-validated storage, no registration window start, no recording duration. | `providerEvent.js:49-66`; `event.validator.js` |

### P2 — Consistency, accessibility, moderation, performance, growth

| ID | Finding | Evidence |
| --- | --- | --- |
| F-30 | Comments API allows reading/posting on cancelled/archived events (only checks event exists); no pagination; no moderation UI for provider/admin even though delete API supports event owner/admin. Comments exist only on public page, not client/provider/admin detail. | `eventComment.service.js:44-96,98-129`; `EventsPage.jsx:428-579` |
| F-31 | Provider/edit form UX issues: no shared form with admin (duplicated 600 lines), no create date min, no char counters/preview/inline field errors (errors come via snackbar), free-text timezone, no `recordingUrl` on create (API supports it), no join-link/recording-link display in provider detail modal. | `MyEvents.jsx:71-142,224-263,734-872,874-1233`; `AdminEvents.jsx:482-641` |
| F-32 | Public registration: profession required only for guests (signed-in sends `{}` and stores null); no mention that contact info/links in comments are masked; anonymous form not prefill-aware. | `EventRegistrationModal.jsx:73-82`; `event.services.js:595-598`; `eventComment.service.js:90` |
| F-33 | Event Library/My Events call full `listEvents` with stats aggregates (4–5 extra queries) even when library ignores stats; `search` only matches title; public list limit 50 with no meta. | `event.services.js:171-330,483-495`; `EventLibrary.jsx:41-45` |
| F-34 | Accessibility/visual polish: essential metadata at 10–11px in library/cards/admin table; CSS background thumbnails lack alt; error + empty shown together; inline styles instead of shared event components; no structured data/social metadata for public event pages. | `EventLibrary.jsx`, `MyEvents.jsx`, `AdminEvents.jsx`, `EventsPage.jsx` |
| F-35 | No analytics funnel for events (view, share, calendar, register, recording open) and no unique per-registrant join link/attendance tracking. | analytics registry has no event-specific product events; registration email uses shared raw `eventLink` |

### What already works well (keep and reuse)

- Modal focus trap, Escape, focus restore, scroll lock (`useDialogA11y`); `Field` connects labels and hints accessibly.
- Public page handles loading skeleton, error + retry, and empty states properly (unlike dashboard pages).
- Registration is transactional with row lock, duplicate handling, capacity/deadline checks, and never returns join links from public APIs.
- Comments mask contact info/links; own-comment deletion and provider-owner/admin moderation authorization are tested.
- Server-side status transition rules are strict and tested; provider own/platform stats separation is tested.
- Provider library pagination loads from the server and guards against stale requests.
- Server event validation returns actionable field messages (tested); i18n keys are complete in EN/DE/AR and build passes.

## 4. Competitive comparison — major event/webinar vendors

Sources are public vendor help/product pages (accessed 2026-12-15).

| Vendor / source | Experience patterns attendees and hosts expect | What Germany Assist has today | Bits to apply to us |
| --- | --- | --- | --- |
| **Eventbrite** — [attendee app guide](https://www.eventbrite.com/help/en-us/articles/783059/how-to-use-the-eventbrite-app), [waitlist](https://www.eventbrite.com/help/en-us/articles/811539), [listing guide](https://www.eventbrite.com/blog/eventbrite-listing-marketing-tools-tips), [organizer profile](https://www.eventbrite.com/support/articles/en_US/How_To/how-to-set-up-your-organizer-profile-page) | Search/sort/filter by date, category, price, online/in-person; share and like/save events; follow organizers and get notified of new events; unique event listings with summary/overview/highlights/FAQ; ticket page has QR, add-to-calendar/wallet, cancel free order; waitlist auto-triggers at capacity and releases spots with claim window; organizer dashboard manages attendees/check-in | Public page has none of search/filter/share/save/follow; no deep link; only date card; no waitlist; no attendee list; registration can't be cancelled | Unique event URL + share/save; organizer/host block linking to provider profile; “Add to calendar” and self-cancel; waitlist as later epic; event page summary + FAQ/notes structure; attendee management/export |
| **Luma** — [registration process](https://help.lu.ma/en/articles/5104669-event-registration-process), [create event](https://help.lu.ma/en/articles/creating-an-event), [guest list](https://help.luma.com/p/managing-your-guest-list), [calendar overview](https://help.lu.ma/p/luma-calendar-overview) | No account needed to register, prefill for signed-in users; confirmation email includes automatic calendar invite; default reminders 1 day and 1 hour before; unique join link per guest; manage page with guest statuses (Going/Pending/Waitlist/Invited/Not going/Checked in), search/filter/sort, CSV export, bulk status updates with optional notification; post-event feedback email; calendar pages with subscribe/filter/tags; past event pages stay live | Anonymous registration works, but no calendar invite/reminders/cancel; guest list/export/cancel missing; no post-event feedback; event page/modal is not linkable; no calendar subscription | Calendar invite/ICS + reminders; unique or redirect join links for tracking; registrant list with search/status/export/cancel; keep past events live; feedback email later; calendar view/subscription later |
| **Meetup** — [manage attendees](https://help.meetup.com/hc/en-us/articles/9389668230541-Manage-attendees-and-track-attendance-for-your-Meetup-event-on-the-web), [waitlist](https://help.meetup.com/hc/en-us/articles/360003883411-Enable-a-Waitlist-for-your-Meetup-event), [add to calendar](https://help.meetup.com/hc/en-us/articles/39237118960013-Exporting-an-event-to-your-calendar), [announcements/reminders](https://help.meetup.com/hc/en-us/articles/39792225676813-Announcing-your-events), [2025 improvements](https://www.meetup.com/blog/16-recent-meetup-improvements-you-might-have-missed) | Add-to-calendar directly next to event time; export/subscribe to group calendar; RSVP emails automatically create Google Calendar entries; waitlist at attendee limit with auto-promotion and notifications; attendee list search/sort/export; automated reminders; check-in only where relevant; calendar integrations | No add-to-calendar/ICS feed; no waitlist; registrations not visible; reminders absent | Add-to-calendar next to date/time; subscribe to public events ICS feed (later); waitlist + promotion notifications (after cancellation exists); registrant export |
| **Zoom Webinars / Events** — [on-demand webinars](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0067279), [webinar registration](https://support.zoom.com/hc/article?id=zm_kb&sysparm_article=KB0064444), [Events release notes](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0066826) | On-demand webinar keeps registration open after the live session; registrants receive recording link; separate reports for live attendees vs recording registrants; recordings shared from a Recordings & Transcripts library; auto-publish on-demand logic; VOD content sorted by nearest date; registration questions/approval, recurring series | Recording is just a URL buried behind Edit; no auto-publish/email; library has no search/filter/sort/VOD semantics; registration deadline closes everything, no post-event on-demand path | “Watch recording” on past event page; recording-published email; on-demand registration after event; separate live/recording counts later; library sort/filter; auto-publish workflow when recording URL set |
| **Microsoft Teams webinars** — [webinar overview](https://support.microsoft.com/en-us/teams/meetings/get-started-with-microsoft-teams-webinars), [registration](https://support.microsoft.com/en-us/teams/meetings/manage-webinar-registration-in-microsoft-teams), [recordings](https://support.microsoft.com/en-us/teams/meetings/manage-webinar-recordings-in-microsoft-teams), [emails](https://support.microsoft.com/en-us/teams/meetings/manage-webinar-emails-in-microsoft-teams) | Capacity, registration start/end time window, waitlist, custom questions, presenter bios/branding on event site; full email matrix: registration confirmation, pending, waitlist, rejection, cancellation, date/time update, 1-hour reminder, recording available; auto-record, publish/unpublish, attendees emailed when recording published; recap/transcript search | Only confirmation email exists; cancel/update/recording publish send nothing; no presenter/host bio section; registration deadline is date-only; no transcript/recap; `recordingPublishedAt` exists but is not used for notification | Transactional email matrix (confirmation, cancellation, update, reminder, recording available); presenter/host section on event page; explicit registration close timestamp in event timezone; recording status + recap/transcript guidance in library later |
| **Circle / Skool (community events)** — [Circle events](https://circle.so/events), [Circle live-stream recordings](https://community.circle.so/c/product-updates/recurring-events-live-stream-recordings-and-addons-are-here), [Circle/Skool comparison](https://skoolprep.com/skool-vs-circle-where-community-sticks) | Event calendar + landing page + RSVPs; push/in-app reminders; recordings repurposed into a searchable content library; automated transcripts/summaries; calendar integrations (Google/Apple/Outlook); access rules | No calendar view; library is a flat chronological list with no grouping/search/transcript; no reminders; events not tied to a content library experience | Event library as a real content destination (search/filter/status/duration, later transcript/player); calendar and reminder touchpoints; consistent “Upcoming / Past / My registrations” mental model |

### Patterns to adopt now vs. later

**Adopt now (low/medium effort, clear value):**
1. Unique event page + deep links + share (Eventbrite/Luma/Meetup).
2. Honest recording state + “Watch recording” on published past events (Zoom/Teams/Luma).
3. Add-to-calendar and calendar invite in confirmation email (Luma/Meetup/Eventbrite).
4. Lifecycle emails for cancellation, reschedule/update, 24h/1h reminders, recording available (Teams/Luma/Meetup).
5. Registrant list with search/export/cancel (Eventbrite/Luma/Meetup/Zoom).
6. Local time/timezone display, end time, truthful deadline semantics.
7. Event Library search/filter + clean card design; client-accessible library/registrations.
8. Public discovery polish (search/filter/upcoming vs past, signed-in CTA, count, host link).

**Adopt next (medium/larger effort):**
- Waitlist with promotion/claim window (Eventbrite/Meetup/Teams).
- Unique per-registrant join redirect/tracking + attendance metrics (Luma/Zoom).
- Post-event feedback email; calendar subscription feed; organizer follow/save; event series/recurring.
- Transcript/summary, embedded player, duration, searchable recording library (Teams/Zoom/Circle).
- Event analytics funnel in admin analytics.

**Do not copy (not our product):**
- Paid ticket types, reserved seating, refunds, add-ons, venue maps (Germany Assist events are free by policy).
- On-site QR check-in for online-only sessions; complex multi-session ticketing until event format expands.

## 5. Target UX direction (for implementers)

### Design principles
- **Truthful state first:** an event is Upcoming, Live soon (only within ~24h), Completed, Cancelled, or Archived; a recording is Published or Pending. Never show “Recorded” for a session that has not happened. Avoid repeating “Always recorded” on every card; say “Recording included” once if needed.
- **One event, one canonical URL:** every event is shareable at `/events/:id`; cards link there; modals are only quick actions or registration.
- **Local time is the default:** show time range in the event timezone with a clear label, and add the viewer's local time when it differs. Date-only strings must never shift a day.
- **One shared event system:** shared `EventCard`, `EventLibraryCard`, `EventDetailContent`, `EventFormFields`, `TimezoneSelect`, status badge, date/time formatting and copy. Do not fork public/client/provider/admin variants further.
- **Progressive disclosure:** public detail page = description + host + schedule/add-to-calendar + comments; registration modal = identity + confirmation + add-to-calendar; provider/admin detail = summary + registrations + moderation; library card = concise metadata + primary recording action.

### Component anatomy
- **Event card:** 16:9 cover via `<img>` with alt fallback; max 2 badges (`Free` + `Upcoming`/`Live soon`/`Recording available`, or `Cancelled` where relevant); title (h3, 2-line clamp); excerpt (2-line clamp); date + local start time range; host row (provider hosts link to `/service-provider/:id`); capacity/spots left; primary CTA `Register free` / `Watch recording` / `Details`; secondary icon actions `Share` and `Add to calendar`.
- **Library card:** thumbnail; title h3; date + duration/time; host; 2-line description clamp; single status badge `Recording available` (with published date) or `Recording pending`; primary `Watch recording` (proper anchor/link styling, external icon + accessible label); no duplicate badges.
- **States:** loading skeleton; error card with retry and **no** empty state beneath; empty state with one next action; disabled/loading buttons retain labels; mobile 320px no horizontal scroll; minimum 44px touch targets on mobile; essential text ≥ 12px (avoid 10–11px for instructions/metadata).

## 6. Executable work packages

Each work package is intended to be independently assignable. Unless stated, follow repository rules: load `frontend-design` then `site-design` before frontend edits, keep changes surgical, update provider/admin guides and EN/DE/AR copy, run verification, and add a changelog entry before pushing to `main`.

### WP-01 — Truthful copy, host name, recording badges, duplicate-email response (P0)
**Fixes:** F-01, F-02, F-03, F-08.
**Files:** `server/src/modules/events/event.services.js`, `client/src/pages/EventsPage.jsx`, `client/src/features/events/EventRegistrationModal.jsx`, `server/src/services/email/templates/eventRegistrationTemplate.js`, `client/src/i18n/locales/{en,de,ar}/{public,provider,admin}.js`, `client/src/features/home/discoveryUtils.js`, `client/e2e/support/mocks.js`, `server/src/database/seeds/devAccounts.seed.js`, `readme.md`, `client/src/features/documentation/*` keys.

**Steps**
1. Define one platform host constant `Germany Assist` on server (`serialize` hostName and host.name) and reuse client helper; fix mocks/seeds/tests that contain `Germany Assists`.
2. Replace `event.isRecorded` public badges with actual availability (`recordingPublishedAt`/published `recordingUrl`): upcoming cards show `Free` only (optionally `Recording included` in registration context); published past events show `Recording available` and a `Watch recording` link; never label an unreleased/upcoming event “Recorded”. Remove `Always recorded` badge from EventLibrary cards.
3. Replace hardcoded `Google Meet` copy in email, modal copy and i18n keys with “join link”/“session link”. Remove “your event library” / public library claims until WP-06/WP-08 ship a client library; change provider library subtitle to plain user copy (“Past sessions from Germany Assist and your practice. Published recordings stay here.”).
4. Update provider/admin docs (`provider.docs.events`, `provider.docs.eventLibrary`, `admin.docs.events`) and README event sections so they only promise behavior that exists. Give the seeded completed event a sample `recordingUrl` (so library demo shows a recorded card) and remove the cancelled seed note claiming attendees were notified until WP-07 implements it.
5. Fix duplicate registration: return `emailQueued` accurately for existing registrations (true/false or only claim resend when attempted/succeeded) and update modal copy for `alreadyRegistered`.
6. Update EN/DE/AR keys together; run `npm run i18n:check --prefix client`.

**Acceptance criteria**
- No `Germany Assists` in event serialization/UI/mocks/seeds.
- On `/events`, an upcoming event with `isRecorded:true` and no `recordingUrl` shows no “Recorded” badge; a completed event with published `recordingUrl` shows recording available/watch action (may depend on WP-06 UI; if WP-06 not done yet, hide false label rather than claiming availability).
- No “Google Meet” in event email/modal/i18n event copy; copy works for Zoom/Teams links.
- Duplicate registration with `confirmationSentAt` already set does not claim a new email was sent.
- Playwright test: future public event has no `Recorded` text and shows `Hosted by Germany Assist`; i18n check passes.

### WP-02 — Date-only rendering fix (P0)
**Fixes:** F-04.
**Files:** `client/src/features/updatedDashboard/ui.jsx`, `client/src/features/home/discoveryUtils.js`, `client/src/pages/EventsPage.jsx`, `client/src/features/updatedDashboard/pages/{MyEvents,EventLibrary}.jsx`, `client/src/features/Dashboard/tabs/{admin/AdminEvents,client/ClientEvents}.jsx`, new shared date utility if preferred.

**Steps**
1. Add `parseDateOnly` / `formatDateOnly` that treats `YYYY-MM-DD` as a calendar date (split or `T00:00:00` local) rather than UTC instant; use it for `eventDate` and `registrationDeadline` everywhere. Keep `formatDateTime` for timestamps only.
2. Use `activeLocale()` consistently; avoid passing date-only values through `new Date(value)` implicitly.
3. Add tests in an appropriate client unit/E2E location: load an event dated `2027-01-20` with timezone `America/New_York` (and ideally `Pacific/Honolulu`) and assert `20 Jan 2027` is shown; also test German/Arabic locale rendering.

**Acceptance criteria**
- No date-only event renders one day early/late in any browser timezone; all event date surfaces use the shared helper; existing Playwright specs pass.

### WP-03 — Event library and My Events lifecycle correctness (P0)
**Fixes:** F-05, F-06, F-15 (copy part), F-19/F-34 error state part.
**Files:** `server/src/modules/events/event.services.js`, `client/src/features/updatedDashboard/pages/EventLibrary.jsx`, `MyEvents.jsx`, `AdminEvents.jsx`, `client/src/i18n/locales/{en,de,ar}/provider.js` + `admin.js`.

**Steps**
1. In `listEvents`, when `past=true`, exclude `cancelled` and `archived` unless an explicit `status` filter requests them (e.g. `status: { [Op.notIn]: ["cancelled", "archived"] }` combined with the existing OR). Ensure `meta.total`, `totalPages`, and returned rows agree. Add server test with past-dated cancelled/archived and completed/active events.
2. Provider My Events: show recording warning only for events that should have a recording (not cancelled/archived); show “Recording pending” in library only for eligible events; error state hides empty state (`!loading && !error`).
3. `updateEvent`: only change `recordingPublishedAt` when `recordingUrl` actually changes from the stored value; clear to null when cleared; add server test that editing title/capacity leaves `recordingPublishedAt` unchanged and changing URL updates it.
4. Relabel completed-stat hints from “Recordings available” to “Completed sessions” (or add a real recordings metric later); make admin detail flag completed events without a recording URL.
5. Add regression E2E for library exclusion and warning behavior.

**Acceptance criteria**
- `GET /events/provider/mine?past=true` never returns cancelled/archived events; EventLibrary/MyEvents show no recording-pending/warning on cancelled/archived events.
- Editing an event with unchanged `recordingUrl` preserves `recordingPublishedAt`.
- Stat hints match what they count.

### WP-04 — Admin Events parity and safety (P1)
**Fixes:** F-07, F-13, F-14 (admin side), F-15 (admin detail), plus UX for large lists.
**Files:** `AdminEvents.jsx`, `server/src/modules/events/event.services.js` (search term if extended to description), `client/src/i18n/locales/{en,de,ar}/admin.js`, docs.

**Steps**
1. Drive list with server state: keep `page`, `limit: 20/25`, `status` and `search` query params; call `getAdminEvents(params)`; render from `data.meta.{page,totalPages,total,counts}`; reset page on tab/search change; debounce search. Remove the hard `limit:100` + client-side filtering/counts. Add `Pagination` and search input with accessible label.
2. Add a confirmation modal before complete/cancel/archive/activate (reuse provider `statusTarget` pattern). Copy must explain consequences (cancel: hides from public and notifies registrants once WP-07 ships; archive: read-only; reactivate: returns to active/public if upcoming).
3. Replace the six-option timezone select with the shared `TimezoneSelect` from WP-05; never display a different timezone than stored. Until WP-05 lands, include the current stored value in options and test it.
4. Show recording status/pending warning for completed events without recording in detail; show thumbnail preview; use proper external link styling instead of `<a><Button>`.
5. Add Playwright tests: search sends query, next page requests page 2, tab counts use meta, cancel asks confirmation before PATCH, timezone value preserved (Asia/Tokyo).
6. Update `admin.docs.events` (search/pagination/confirmation/recording status) and EN/DE/AR copy; add changelog entry.

**Acceptance criteria**
- >100 events are reachable via pagination; search/status filters query server; counts are server totals.
- No status action executes without confirmation; admin timezone reflects stored value; no nested interactive controls; docs updated.

### WP-05 — Shared schedule/timezone foundation: end time, IANA timezone, deadline semantics (P1)
**Fixes:** F-11 (data part), F-12, F-14 (shared control), F-23.
**Files:** `server/src/database/models/providerEvent.js`, `server/src/database/migrations/providerEventMigrations.js` (or `specMigrations.js`), `server/src/modules/events/event.validator.js`, `event.services.js`, `AdminEvents.jsx`, `MyEvents.jsx`, new shared `client/src/features/events/eventFormUtils.js` + `EventFormFields.jsx` + `TimezoneSelect.jsx`, i18n, docs.

**Steps**
1. Add an idempotent migration for `end_time VARCHAR(5)` (and `registration_closes_at TIMESTAMPTZ` if chosen in step 3). Update model, validators (required on create for new clients? at least accept/validate `HH:MM` after `startTime`; for legacy rows without `endTime` derive +60 minutes in serializer or allow null initially), select/serialize/update/edit forms. Default UI end time = start + 60 min; enforce end > start.
2. Replace provider free-text timezone with shared `TimezoneSelect` listing IANA zones (e.g. `Intl.supportedValuesOf("timeZone")` with safe fallback list) and preserving the stored value. Validate timezone server-side as a valid IANA zone; reject invalid values with actionable message. Remove admin's six-item list.
3. Define registration deadline semantics: close at 23:59 in the event's timezone. Implement a tested helper (or store `registrationClosesAt` on write) and use it for `registrationOpen`, `registerForEvent`, and public list filtering (event date comparison should use event/local semantics, not raw UTC when possible). Add tests: New York event deadline closes at local end of day; Berlin event behaves as expected; expired/full states still close.
4. Create `EventFormFields` used by both provider and admin create/edit forms: consistent order, date min constraints (`eventDate >= today` on create, deadline ≤ eventDate), inline field validation, char counters, thumbnail preview, timezone select, optional recording URL on edit/create as allowed. Remove duplicated form markup from `MyEvents.jsx`/`AdminEvents.jsx`.
5. Update docs that describe schedule fields (provider/admin guides) and i18n in EN/DE/AR.

**Acceptance criteria**
- Events have start + end time; cards/details/email/ICS can show a time range; legacy events render sensibly.
- Provider and admin forms share the same fields and timezone control; invalid IANA values rejected; stored `Asia/Tokyo` displays `Asia/Tokyo`.
- Registration closes at local end-of-day in event timezone; tests cover UTC-offset cases.

### WP-06 — Public event detail route, share, recordings, past sessions, page polish (P1)
**Fixes:** F-10, F-21, F-22 (public side), F-02 (presentation), F-11 (add-to-calendar UI).
**Depends on:** WP-05 for end time/ICS; WP-01 for copy.
**Files:** `client/src/config/routesConfig.js`, new `client/src/pages/EventDetailPage.jsx` (or extracted detail component), `EventsPage.jsx`, `ClientEvents.jsx`, `DiscoverEventCard.jsx`, `DiscoverSpotlight.jsx`, `server/src/modules/events/event.services.js` + controller/routes if public past endpoint changes, `client/src/api/providerPortalApi.js`, i18n, docs.

**Steps**
1. Add public route `/events/:id` and page. Update `getPublicEvent` to return active events and completed/past events with a published recording (reject cancelled/archived via 404), and expose `recordingPublishedAt`. Use `getPublicEvent` (currently unused) in the page with loading/error/404 states.
2. Detail page: full description, host block (provider link with avatar/verified mark when provider host), date + local time range + timezone, `Add to calendar` (ICS endpoint from WP-05/07), capacity/spots left, registration sidebar/CTA with closed/sold-out reason, comments section (reuse component), share button (Web Share API + clipboard fallback with toast), published recording section with `Watch recording` external action. Keep title/description/OpenGraph-friendly structural markup if site supports it.
3. EventsPage cards: link title/details to `/events/:id`; keep quick Register and Share; replace modal-only detail with navigation or make modal secondary. Home discovery `DiscoverEventCard`/`EventSpotlight` link to `/events/:id` when available (fallback `/events`).
4. Public `/events`: add `Upcoming` and `Past sessions` tabs/sections (past published recordings), count, optional search (server query), and honest empty states. Fix hero: signed-in users do not see “Create a free account”; primary CTA is relevant to events (e.g. “Browse sessions” / next event). Show sold-out vs registration-deadline-closed label.
5. Client dashboard `ClientEvents`: replace duplicate card/UI with shared EventCard and link to `/events/:id`; keep register modal; add comments on detail or link to public detail.
6. Update provider/admin docs and README (public event + recordings behavior); EN/DE/AR copy.

**Acceptance criteria**
- `/events/:id` loads directly for upcoming and past recorded events; cancelled/archived return 404; share works via native share/clipboard; home links deep-link.
- Public page shows published recording link on event detail and past-session listing; upcoming events never show “Recorded”.
- Public events page works at 320px, has loading/error/empty states, signed-in CTA correct; E2E covers upcoming, past recording, direct link, share fallback, and 404.
- Docs updated.

### WP-07 — Registration calendar, lifecycle emails and idempotent reminders (P1)
**Fixes:** F-11, F-18, F-03 (email part).
**Depends on:** WP-05 end time; WP-01 generic copy.
**Files:** `server/src/modules/events/event.services.js`, `server/src/services/email/templates/eventRegistrationTemplate.js`, new templates for cancellation/update/recording/reminders, `server/src/jobs` queues/workers (follow existing emailQueue patterns), `server/src/database/models/eventRegistration.js` + migration for reminder flags, routes/controller for `.ics`, `EventRegistrationModal.jsx`, docs.

**Steps**
1. Create a calendar service generating RFC 5545 `.ics` (UID, summary, description, start/end in event timezone, location=join link only in attendee-specific email; public `.ics` route omits secret join link unless authenticated/registered). Add `GET /events/:id/calendar.ics` (public safe version) and attach an `ics` invite to confirmation/cancellation/update emails where email transport supports attachments (check existing mailer capabilities; fallback is a hosted “Add to calendar” link). Verify timezone/date formatting.
2. Add transactional templates + enqueue on:
   - registration confirmation (generic join link copy + calendar),
   - event cancellation (`changeEventStatus cancel` → email all confirmed registrations; also admin archive? cancel only; archive of cancelled should not resend),
   - schedule/link change (`updateEvent` when date/time/timezone/link/notes changes → email registrants updated details; do not expose link publicly),
   - recording published (when `recordingUrl` transitions from absent/different to new on update → email confirmed registrations with recording link and event page),
   - reminders 24h and 1h before start (cron/queue scanner for active events; record `reminder24SentAt`/`reminder1SentAt` on `EventRegistration` via migration; skip cancelled/archived; idempotent; respect test mode).
3. Ensure all email dates/times are localized/formatted correctly (at least event timezone and language-aware where user language is available; fix fixed `en-GB` if user locale known) and that failure does not break status updates/registration transactions. Update `confirmationSentAt` only on queue success.
4. Fix duplicate registration response consistency (`emailQueued`) as part of WP-01 or here; ensure `/register` doesn't claim email queued when not attempted.
5. Seed notes: now truthful after implementation; update provider/admin docs (`provider.docs.events`, `admin.docs.events`) to state which emails are sent on register/cancel/update/recording publish and that reminders exist.
6. Tests: server e2e with emailQueue stubbed/spied asserting confirmation, cancellation, update, recording published templates; unit tests for ICS timing/timezone; reminder job idempotency test.

**Acceptance criteria**
- Confirmation email contains generic join link and valid calendar invite; no “Google Meet” hardcode.
- Cancel/update/publish actions enqueue correct emails to confirmed registrations only; scheduled reminders send once; tests cover each.
- Docs accurately list notifications; EN/DE/AR keys complete; changelog entry.

### WP-08 — Registrant management, cancellation and client “My events / Library” (P1/P2)
**Fixes:** F-17, F-22, F-18 (cancel self), vendor parity attendee list.
**Depends on:** WP-03 (status correctness), WP-06 (public detail), WP-07 (notifications/ICS).
**Files:** `server/src/modules/events/event.routes.js`, `event.controller.js`, `event.services.js` (or new `eventRegistration.services.js`), `eventRegistration.js`, `client/src/api/providerPortalApi.js`, `MyEvents.jsx`, `AdminEvents.jsx`, `ClientEvents.jsx`/new client library route, routesConfig, i18n, docs.

**Steps**
1. Add provider/admin endpoints:
   - `GET /events/provider/:id/registrations?page&limit&search&status` (only event owner provider; rep allowed per provider permissions), returning paginated `{id,name,email,profession,status,createdAt,confirmationSentAt}` and total.
   - `GET /events/admin/:id/registrations` same, admin/super_admin.
   - `PATCH /events/provider/:id/registrations/:registrationId` and admin variant to `cancel` (set status cancelled, decrement event.registeredCount transactionally, never below 0; idempotent), optionally `restore`/resend confirmation. Reuse `eventRegistration.status`.
   - `GET /events/client/registrations` for signed-in clients (match `userId`, plus lowercased user email for legacy anonymous rows) returning event summaries + registration status.
   - CSV export route or client-side export from fetched full list (prefer server CSV with safe escaping).
2. Provider/admin detail modal gets a “Registrations” section/tab: count, search, list (name/email/profession/registered at/status), cancel with confirm, CSV export. Do not expose this data on public APIs.
3. Client `/dashboard/events`: add tabs/sections `Upcoming`, `My registrations`, `Past & recordings` (or add client route `/dashboard/event-library` in routesConfig + nav). `My registrations` shows registered events with status, `Add to calendar`, `Cancel registration` (confirm), join link note (“sent by email” or authenticated link per policy). Library lists published recordings with shared library UI.
4. Ensure cancellation frees capacity (`registrationOpen`/spotsLeft update) and informs waitlist later (WP-12).
5. Update provider/admin docs for registrations/export/cancel and client-facing copy/README; i18n EN/DE/AR.
6. Tests: API authz (owner vs other provider vs rep vs client), pagination/search, cancel decrements count and is idempotent, CSV; Playwright provider/admin registrant UI and client register → cancel flow.

**Acceptance criteria**
- Providers see only their event registrants; admins see any; clients see only their own registrations; public API still never exposes registrant PII.
- Cancel updates status/count atomically and frees a spot; CSV output opens in spreadsheet; client library/registrations usable on mobile; docs updated.

### WP-09 — Provider Event Library UX overhaul (P1)
**Fixes:** F-19, F-20, F-33 (UI part), F-34 (library).
**Files:** `EventLibrary.jsx`, new shared `EventLibraryCard.jsx`/`EventCard.jsx`, `ui.jsx` (`Button`/styled external link), `server/src/modules/events/event.services.js` (search/scope if added), i18n, docs.

**Steps**
1. Extend provider query support as needed: search title + description (case-insensitive), `scope=own|platform` (own = `serviceProviderId = viewer`, platform = null), recording status filter (`recorded=true|false` based on `recordingPublishedAt`/recordingUrl). Keep pagination and request-race guard; allow `includeStats=false` or skip expensive aggregates for library calls.
2. Redesign header/controls: title, count (`{total} sessions`), search input, filter chips/selects (All / Recorded / Pending; All hosts / My events / Platform), Refresh, Upcoming events link. Keep page size 12; pagination shows total.
3. Replace card: `<img>` with alt and onError fallback (or styled placeholder); title as heading; date + start time range; host (link if provider); 2-line description clamp; single status badge based on `recordingUrl`/`recordingPublishedAt` (“Recording available · published {date}” vs “Recording pending”); remove “Always recorded”; primary action as styled `<a>`/Link (no `<button>` inside `<a>`), opens recording in new tab with `rel="noreferrer noopener"`; pending state explanatory text; error hides empty; loading skeleton.
4. Update `provider.docs.eventLibrary` for search/filter behavior and copy; EN/DE/AR keys.
5. Tests: Playwright search/filter sends params, no `a button`, long description clamped, cancelled excluded (server test in WP-03), mobile no horizontal scroll; docs updated.

**Acceptance criteria**
- Providers can find a past session by title/description and filter by recording status/host; cards are concise, accessible, and no duplicate badges; nested interactives removed; error/empty/loading correct; docs updated.

### WP-10 — Provider My Events clarity and form UX (P1/P2)
**Fixes:** F-16, F-31, F-14 (provider side via WP-05), F-15 (provider hints).
**Files:** `MyEvents.jsx`, shared `EventFormFields.jsx`/`EventCard`, i18n, docs.

**Steps**
1. Make “Live soon” time-based: only within next ~24h of start (use event timezone helper); otherwise show `Upcoming` or `Registration open`; completed/cancelled/archived never “Live soon”. Test with future event >24h and event within 24h.
2. Clarify own vs platform: add a scope control (`All`, `Your events`, `Platform`) or split sections/tabs while keeping status tabs; tab counts should reflect current scope (server support `scope` if needed). Reduce visual density of six stat cards (e.g. one compact “Your events / Platform events” summary or collapsible; keep values accurate). Ensure `Live soon` fix applies to platform/owned.
3. Detail modal: show join link (owner clickable `Open join link`, else not exposed), recording link (if published) with `Open recording`, time range, local timezone, deadline; link to public event page (WP-06); hide recording warning for cancelled/archived.
4. Replace duplicated create/edit form markup with shared `EventFormFields` (WP-05): field order, counters, thumbnail preview, inline validation from API field errors (show in-form rather than only snackbar), timezone select, date constraints; empty state CTA to create event.
5. Update provider docs events (search/scope if added, live badge semantics, detail actions, form behavior); tests for Live soon logic, scope/filter, open join/recording, form fields shared; docs/changelog.

**Acceptance criteria**
- Future events are not labelled “Live soon”; provider can distinguish owned vs platform events and see accurate counts; provider detail exposes join/recording actions for owned events; forms match admin fields and show inline errors; docs updated.

### WP-11 — Comments moderation consistency and visibility rules (P2)
**Fixes:** F-30.
**Files:** `server/src/modules/events/eventComment.service.js`, `event.routes.js`/`event.controller.js`, extracted `EventComments.jsx`, `MyEvents.jsx`, `AdminEvents.jsx`, i18n, docs.

**Steps**
1. Enforce visibility: list/create comments only for events that are publicly visible (`active` or `completed` with published recording; decide whether past non-recorded completed events remain commentable). Reject comment creation on cancelled/archived (409/404) and block public listing on those; add server tests.
2. Paginate comments (`page`, `limit`, newest/oldest option) and return meta; UI “Load more” or pagination; keep max length 500; ensure masking notice visible (“Contact details and links are hidden automatically”).
3. Surface comments in provider/admin event detail with delete action for moderation (the API already allows event owner/admin; add UI + confirm), reuse comment component on public detail and client detail.
4. Update provider/admin docs (comments moderation and limits) if UI adds moderation; i18n EN/DE/AR; tests for delete UI and blocked cancelled comments.

**Acceptance criteria**
- Cancelled/archived events cannot receive new comments via API; comments on large events paginate; provider/admin can moderate through UI; docs updated.

### WP-12 — Vendor-parity roadmap epics (P2/P3, pick one per agent)
1. **Waitlist & sold-out state (P2):** add event waitlist model (`status: waiting/offered/registered/expired`, position/createdAt) and “Join waitlist” when full; on registration cancel/capacity increase promote next waitlisted person with claim window and email; UI state distinct from deadline closed. Requires WP-08 cancel. Match Eventbrite/Meetup/Teams behavior. Update docs and tests.
2. **Self-cancel + unique registrant join link / attendance (P2):** signed-in/anonymous cancellation via secure token; per-registration redirect URL (`/events/join/:token`) storing click/join timestamp instead of raw external link in email (Luma/Zoom pattern); registration page shows “Join” only after registration; analytics counts clicked/attended. Update privacy/security tests and docs.
3. **Event discovery enhancements (P2):** search/filters on public events (query server), host/organizer page, save/favorite event, share counts; calendar subscription `.ics` feed of upcoming public events; recurring/series support later (Luma/Eventbrite/Meetup). Requires WP-06.
4. **Recording library as content hub (P2/P3):** embedded player, duration, published date, host filter, series/tags, transcripts/search, post-event feedback email; library route shared between client/provider with role-aware data. Match Zoom on-demand, Teams recap, Circle library. Requires WP-06/WP-08/WP-09.
5. **Analytics funnel & admin reporting (P2):** add event analytics events to allowed registry/emitter (`event_view`, `event_share`, `event_calendar_add`, `event_register_start`, `event_register_complete`, `event_recording_open`) and an admin Events funnel/recording count; keep privacy rules from `docs/analytics-plan.md`. Requires schema? likely emitter only; update analytics docs.
6. **Performance & shared code (P2):** skip unused aggregates in `listEvents` for library; combine stats queries; add composite index `(status, event_date)` / `(service_provider_id, event_date)`; extend search to description/provider; replace inline-styled event pages with shared components; run accessibility audit (headings, 44px mobile targets, text sizes, contrast, focus states) and add axe checks if project adopts it.

## 7. Suggested execution order and parallelization

```
Wave 1 (parallel, all safe):
  WP-01 copy/badges/typo      WP-02 date-only fix       WP-03 library/status correctness
Wave 2 (depends on Wave 1):
  WP-04 admin parity          WP-05 schedule/timezone/endTime foundation
Wave 3 (depends Wave 2):
  WP-06 public detail/share/recordings     WP-07 calendar/emails/reminders
Wave 4 (depends Wave 3):
  WP-08 registrant management + client library     WP-09 library UX overhaul
Wave 5:
  WP-10 provider My Events clarity/forms   WP-11 comments/moderation
Wave 6 (pick per sprint):
  WP-12 epics (waitlist, unique links, discovery, content library, analytics, performance)
```

Notes:
- WP-05 is a dependency for WP-06/07/10 because calendar/range/timezone correctness requires end time and shared timezone fields. If WP-05 must slip, ship WP-06 using start time only with no `.ics` until WP-05 lands; do not ship misleading date/time copy.
- WP-08 and WP-09 can be split across agents once shared `EventCard`/`EventLibraryCard` API is agreed in WP-09 (or extract card first).
- Every WP that changes UI copy or behavior must update the matching in-app guide (`providerDocs.js`/`adminDocs.js` and EN/DE/AR keys) and `readme.md`; update `server/src/modules/changelog/changelog.json` before pushing to `main` per AGENTS.md.

## 8. Verification & delivery checklist (apply to every WP)

Before committing:
```bash
cd client && npm run i18n:check
cd client && npx eslint src
cd client && npm run build
cd client && npx playwright test --reporter=line --workers=2
node --check <changed server files>
```
Add targeted server tests for service/route changes (`server/tests/routes/*.e2e.test.js`) and Playwright coverage for new UI states. Confirm no secrets/`.env`/logs/build output are staged and do not include the unrelated working-tree changes currently present. After push to `main`, watch `.github/workflows/deploy.yml` (`gh run list --branch main --limit 3`, `gh run watch <id>`) until staging and deploy succeed, then verify `https://germany-assist.com/`, `/health`, and the affected events routes; update the shipped changelog entry with the deployed short SHA as required by AGENTS.md.

## 9. Source links used for vendor comparison

- Eventbrite: <https://www.eventbrite.com/help/en-us/articles/783059/how-to-use-the-eventbrite-app>; <https://www.eventbrite.com/help/en-us/articles/811539>; <https://www.eventbrite.com/blog/eventbrite-listing-marketing-tools-tips>; <https://www.eventbrite.com/support/articles/en_US/How_To/how-to-set-up-your-organizer-profile-page>
- Luma: <https://help.lu.ma/en/articles/5104669-event-registration-process>; <https://help.lu.ma/en/articles/creating-an-event>; <https://help.luma.com/p/managing-your-guest-list>; <https://help.lu.ma/p/luma-calendar-overview>
- Meetup: <https://help.meetup.com/hc/en-us/articles/9389668230541-Manage-attendees-and-track-attendance-for-your-Meetup-event-on-the-web>; <https://help.meetup.com/hc/en-us/articles/360003883411-Enable-a-Waitlist-for-your-Meetup-event>; <https://help.meetup.com/hc/en-us/articles/39237118960013-Exporting-an-event-to-your-calendar>; <https://help.meetup.com/hc/en-us/articles/39792225676813-Announcing-your-events>; <https://www.meetup.com/blog/16-recent-meetup-improvements-you-might-have-missed>
- Zoom: <https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0067279>; <https://support.zoom.com/hc/article?id=zm_kb&sysparm_article=KB0064444>; <https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0066826>
- Microsoft Teams: <https://support.microsoft.com/en-us/teams/meetings/get-started-with-microsoft-teams-webinars>; <https://support.microsoft.com/en-us/teams/meetings/manage-webinar-registration-in-microsoft-teams>; <https://support.microsoft.com/en-us/teams/meetings/manage-webinar-recordings-in-microsoft-teams>; <https://support.microsoft.com/en-us/teams/meetings/manage-webinar-emails-in-microsoft-teams>
- Circle / Skool: <https://circle.so/events>; <https://community.circle.so/c/product-updates/recurring-events-live-stream-recordings-and-addons-are-here>; <https://skoolprep.com/skool-vs-circle-where-community-sticks>
