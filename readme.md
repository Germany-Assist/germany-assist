# 🇩🇪 Germany Assist

**A Germany-based marketplace that connects international talent with verified
service providers — language schools, translators, visa consultants, career
coaches, recognition experts and relocation specialists.**

Germany Assist replaces scattered Facebook groups and unregulated brokers with
one place to find a provider, pay safely, talk in a structured workspace, and
escalate to a human if something goes wrong.

- **Live site:** <https://germany-assist.com>
- **Repository:** monorepo — React client, Express API, PostgreSQL, Redis, S3.
- **Languages:** English, German, Arabic (including RTL).
- **Themes:** full light and dark mode.

---

## Share this in 60 seconds

| What | Where |
| --- | --- |
| Browse services | <https://germany-assist.com/services> |
| Upcoming free events | <https://germany-assist.com/events> |
| Client dashboard | <https://germany-assist.com/dashboard> |
| Provider dashboard | <https://germany-assist.com/dashboard> (provider account) |
| Admin dashboard | <https://germany-assist.com/dashboard> (admin account) |
| Platform documentation | <https://germany-assist.com/dashboard/documentation> (super admin) |
| Create a client account | <https://germany-assist.com/signup/individual> |
| Create a provider account | <https://germany-assist.com/signup/provider> |
| Sign in | <https://germany-assist.com/signin> |

**Feature status at a glance**

| Area | Status |
| --- | --- |
| Service catalogue, search, filters, booking | ✅ Live |
| One-time services and multi-session timelines | ✅ Live |
| Provider 3-day accept/decline, delivery, review window | ✅ Live |
| Disputes, evidence, admin resolution, refunds | ✅ Live |
| Client refunds & credit ledger, invoices | ✅ Live |
| Client onboarding questionnaire | ✅ Live |
| Client and provider identity verification | ✅ Live (manual review) |
| Typed quality gates and badges | ✅ Live |
| Events with recordings and comments | ✅ Live |
| Chat: general, order, timeline cohort | ✅ Live |
| Contact-info masking and strict chat routing | ✅ Live |
| Stripe Connect / segregated custody | 🚧 Open |
| Custom offers / price negotiation | 🚧 Open |
| OCR / Arabic document parsing | 🚧 Open |
| Jobs board | 🚧 Placeholder (“Soon”) |

Full decisions and remaining work: [`docs/spec-coverage.md`](docs/spec-coverage.md).

---

## Demo accounts

Local demo data is created with `cd server && npm run seed:test`. The seed
never stores or publishes passwords: local runs generate a random one-time
password per demo account and print the credentials once in the local terminal.
Set `DEV_SEED_PASSWORD` (or `DEV_SEED_PASSWORD_<ACCOUNT>`) before seeding to
supply your own local values instead.

The seed refuses to run in production. In staging it requires explicit
`DEV_SEED_LOCAL_TOOL=true` and environment-supplied passwords, and it prints no
passwords there. Never reuse local demo passwords in a deployed environment.

| Role | Email | What to try |
| --- | --- | --- |
| Client | `client@germanyassist.dev` | Onboarding, booking, wallet, disputes |
| Client (student) | `student@germanyassist.dev` | Timeline enrollment, cohort chat |
| Provider (root) | `provider@germanyassist.dev` | Team invitations, orders, services, finance, badges |
| Provider (rep, operations) | `provider.rep@germanyassist.dev` | Shared provider inbox, orders and services; no Team or Finance access |
| Second provider | `provider2@germanyassist.dev` | Public catalogue, competing provider |
| Admin | `admin@germanyassist.dev` | Verification, services, orders, disputes |
| Super admin | `druid@germanyassist.dev` | Analytics and all admin tools |

> Employer accounts exist in the seed data, but the employer portal is not part
> of this release.

---

## Contents

1. [What each role can do](#1-what-each-role-can-do)
2. [Guest walkthrough](#2-guest-walkthrough)
3. [Client walkthrough](#3-client-walkthrough)
4. [Provider walkthrough](#4-provider-walkthrough)
5. [Admin walkthrough](#5-admin-walkthrough)
6. [Money and order lifecycle](#6-money-and-order-lifecycle)
7. [Quality gates and badges](#7-quality-gates-and-badges)
8. [Events](#8-events)
9. [Messages, masking and uploads](#9-messages-masking-and-uploads)
10. [Tech stack and architecture](#10-tech-stack-and-architecture)
11. [Local setup](#11-local-setup)
12. [Testing](#12-testing)
13. [Deployment](#13-deployment)
14. [API surface](#14-api-surface)
15. [Troubleshooting](#15-troubleshooting)
16. [Known limitations](#16-known-limitations)

---

## 1. What each role can do

### Guests

- Browse and search the service catalogue.
- Filter by category, rating and sort order.
- Open a service or provider profile, read reviews and prices.
- Register for a free event (name, profession, email).
- Read the legal pages (terms, privacy, imprint).
- Start sign-up as a client or a provider.
- Open a provider staff invitation link (`/join/team/:token`). Legacy client referral links (`/join/:code`) now explain that they are no longer active.

### Clients

- Complete a six-step relocation onboarding questionnaire.
- Verify identity with a passport/national ID and a selfie (manual review).
- Book one-time services and multi-session timelines.
- Pay by card, or book free services.
- Chat with the provider before and after booking.
- Confirm delivery, request cancellation, or open a dispute.
- Track refunds and credit, download PDF invoices.
- Register for events and comment on them.
- Save favourite services.
- Report a problem to support.
- Manage profile, language, theme and notifications.

### Providers (freelance, company or school)

- Create one-time services with packages and delivery times.
- Create timeline services (courses/workshops) with start/end dates, a
  registration deadline and a seat limit.
- Submit identity, business and category credentials for verification.
- Earn qualification and performance badges.
- Accept or decline orders within 3 days.
- Deliver work, message the client, and respond to disputes with evidence.
- Manage a cohort workspace: updates, comments, members and shared chat.
- Publish events and later attach the recording.
- Invite clients with a personal link, QR code or email.
- Track available balance, pending earnings and monthly revenue.
- Request withdrawals (minimum €50).
- Configure password, TOTP 2FA, notification, payout and region settings.

### Admins

- Create and manage users, admins and service providers.
- Review identity, category and badge verification requests.
- Approve, reject or pause services; inspect timelines.
- See every order, buyer and provider.
- Resolve disputes and issue refunds.
- Review finance and process withdrawals.
- Create and manage platform events.
- Review recorded voice calls.
- Read notifications and (super admin) analytics.

---

## 2. Guest walkthrough

### 2.1 Find a service

1. Open **Services** (`/services`).
2. Type a keyword in the search field (debounced).
3. Pick a category from the filter bar.
4. Optionally filter by rating and change the sort order.
5. Use the result count and active-filter chips to confirm what is showing.
6. Open a card to see the service profile.

### 2.2 Read a service profile

1. Open `/service/:serviceId`.
2. Review the gallery, the **Provided by** card (provider name, verification,
   and quality badges with a hover/tap explanation), description and reviews.
3. Choose a package (one-time) or a timeline (course).
4. Check the price, delivery time, start date, deadline and seats.
5. Press **Book** — guests are redirected to sign in and returned to the page.

### 2.3 Register for an event

1. Open **Events** (`/events`), search if needed and switch between
   **Upcoming events** and **Past sessions**.
2. Open a session page (`/events/:id`) or press **Register free** on a card.
3. Enter your full name, profession and email (signed-in users register with
   their account details).
4. Submit; the confirmation email contains the session join link and an
   `.ics` calendar link. Reminder emails are sent 24 hours and 1 hour before
   the start.
5. Join links are not exposed publicly — registration is required.
6. The host publishes the recording link after the session; it then appears on
   the session page and under **Past sessions**. Each session page also has
   comments and a share action.

### 2.4 Provider profile

1. Open `/service-provider/:providerId`.
2. See verification, type (freelance/company/school), location, badges,
   services and reviews.
3. Signed-in clients can press **Message provider**.

### 2.5 Provider staff invitations

1. A company or school provider owner opens **Team** (`/dashboard/team`) and invites a staff email with either **Team member** or **Team member with finance access** access.
2. The invitee opens `/join/team/:token`, confirms their name and password, and verifies their email. Existing client, admin or different-provider accounts with that email are rejected with a clear conflict message.
3. Team members operate services, timelines, messages, orders and disputes. Only members granted finance access can view Finance; payout details, withdrawals and 2FA stay owner-only.
4. Freelancer accounts are solo and cannot invite staff. Legacy client referral links (`/join/:code`) and `/api/clients/provider/*` are retired and return an unavailable/410 response.

---

## 3. Client walkthrough

### 3.1 Create an account

1. Open `/signup/individual` (or `/signup` and choose “I need services”).
2. Enter name, nationality, country of residence, email, phone and password.
3. Optionally add a profile photo.
4. Accept the terms and submit.
5. Enter the six-digit code from the email.
6. Sign in. New clients are sent to `/onboarding`.

### 3.2 Complete onboarding

1. Answer six steps: background, goal, readiness, German level, English level,
   city.
2. Use **Continue** and **Back**; answers stay editable.
3. On the summary step, review and press **Save and go to dashboard**.
4. The dashboard stops prompting once `onboardingCompletedAt` is set.
5. You can reopen `/onboarding` any time to update answers.

### 3.3 Verify your identity

1. Open **Verification** (`/dashboard/verification`).
2. Upload a passport or national ID (PDF/JPG/PNG, max 5 MB).
3. Upload a selfie (same limits).
4. Submit. Status becomes **Under review**.
5. An admin compares the two files manually.
6. On approval the account shows a **Verified** badge and the form disappears.
7. If rejected or more information is requested, the reviewer's note appears and
   the form returns.

### 3.4 Book and pay

1. Find a service and open its profile.
2. Pick a package or timeline.
3. Press **Book**. Guests sign in first.
4. Free services create the order immediately.
5. Paid services open the Stripe card dialog.
6. After payment the order is **awaiting provider acceptance**.
7. The provider has 3 days to accept. If they decline or do not answer, the
   payment is refunded and the order closes.

### 3.5 Track an order

1. Open **Orders** (`/dashboard/orders`).
2. Filter by status: awaiting provider, active, delivered, completed, refunded,
   cancelled.
3. Open an order to see the amount, provider, deadlines and conversation.
4. The timeline card shows the acceptance deadline, completion deadline,
   delivery date and the end of the review window.
5. Download the PDF invoice from the order or from **Finance**.

### 3.6 Confirm delivery

1. When the provider delivers, the order becomes **pending completion**.
2. Open the order and check the work and files.
3. Press **Confirm delivery** to release the escrow immediately.
4. If you do nothing, the order releases automatically after 14 days unless a
   dispute is open.

### 3.7 Request cancellation

1. Open an order that is awaiting acceptance or active.
2. Press **Request cancellation** and give a reason.
3. The provider sees the request and can agree.
4. When both sides agree, the order is cancelled and the money is refunded to
   the card. If the order has no real card payment, the amount is recorded as
   account credit instead.

### 3.8 Open a dispute

1. Open an active or delivered order.
2. Press **Open dispute**, choose a reason and describe what went wrong.
3. The provider can respond and attach evidence.
4. An admin reviews both sides and resolves:
   - **Buyer wins** → refund and client credit; provider payout is voided.
   - **Provider wins** → escrow is released to the provider.
   - **Cancelled** → no money moves; the order keeps its current state.
5. Every step is written to the audit log.

### 3.9 Refunds, credit and invoices

1. Open **Finance** (`/dashboard/finance`).
2. See **Refunds & credit** and **Total spent**.
3. Filter transactions by payment, refund, credit added or credit used.
4. Amounts with a plus are refunds or credit; amounts with a minus were paid.
5. Credit is applied automatically at checkout before the card is charged, and
   cannot be withdrawn.
6. Press **Invoice** on a row to download the PDF.

### 3.10 Messages

1. Open **Messages** (`/dashboard/messages`).
2. General enquiries are separate from order threads.
3. Order threads are created from the order page.
4. Timeline cohorts share one group conversation.
5. Email addresses, phone numbers, links and social handles are masked
   automatically in every message.

### 3.11 Events, favourites and reports

- **Events** (`/dashboard/events`): one unified Events hub with three tabs —
  **Upcoming**, **My registrations** and **Past & recordings**. Register or
  cancel a seat, add sessions to your calendar, open session pages and rewatch
  published recordings. Client-side recording playback is not built yet.
- **Favourites** (`/dashboard/favorite`): saved services.
- **Report a problem** (`/dashboard/report`): send a support report.
- **Notifications** (`/dashboard/notifications`): in-app feed.
- **Profile** (`/dashboard/profile`): account details and email verification.

---

## 4. Provider walkthrough

### 4.1 Create a provider account

1. Open `/signup/provider`.
2. Choose **Freelance**, **Company** or **School**.
3. Enter contact details, password and location.
4. Upload an identity document.
5. Companies and schools also upload business registration.
6. Select at least one category and upload the requested credential files.
7. Verify the email and sign in. The role-aware router opens `/dashboard`.

### 4.2 Verify your account

1. Open **Verification Centre** (`/dashboard/verification`).
2. Submit an **identity** request if it is not already approved.
3. Submit a **category** request:
   - choose the category;
   - choose the credential you are submitting;
   - upload the document.
   Every category is a main category — there is no secondary category.
4. Badges are automatic: approving a credential adds the matching qualification
   badge to your profile. There is no separate badge request.
5. Wait for the admin review. Approved categories unlock service creation.
6. Category gates are enforced on create and edit. Legacy categories without a
   typed credential keep working until the listing is edited.

### 4.3 Create a one-time service

1. Open **My Services** (`/dashboard/services`).
2. Press **New service**.
3. Step 1 — type: choose **One-time**.
4. Step 2 — details:
   - title and description;
   - category and subcategory (must be verified);
   - delivery mode (online, hybrid, in person);
   - one or more packages with label, price and delivery days;
   - media and requirements.
5. Step 3 — review the summary and submit.
6. Choose **Save draft** or **Submit for review**.
7. An admin approves or rejects it. Approved and unpaused services are public.

### 4.4 Create a timeline (course/workshop)

1. Create a service of type **Timeline**.
2. After approval, open the service console and choose **Timelines**.
3. Add a tier with:
   - label and price;
   - start date;
   - registration deadline (before the start);
   - end date;
   - maximum participants.
4. Save. Capacity, deadline and archived state are enforced at purchase.
5. Duplicate enrollment in the same cohort is rejected.
6. Open the timeline workspace to post updates, pin posts, reply to comments,
   see members and open the cohort chat.

### 4.5 Accept or decline an order

1. Open **Orders** (`/dashboard/orders`).
2. Filter **Awaiting acceptance** (deep link:
   `/dashboard/orders?status=pending_acceptance`).
3. Press **Accept order** — work can start.
4. Or press **Decline**, give a required reason, and confirm.
5. Declining refunds the client and closes the order.
6. If you do nothing for 3 days, the order is cancelled and refunded.

### 4.6 Deliver and get paid

1. Open an accepted order.
2. Press **Deliver work**. Optionally send a delivery note.
3. The order becomes **pending completion**.
4. The client has 14 days to confirm or dispute.
5. If nothing happens, escrow releases automatically after 14 days.
6. Released earnings appear under **Finance** as available balance.

### 4.7 Respond to a cancellation or dispute

- **Cancellation:** if the client requests cancellation, a banner appears on the
  order. Press **Agree to cancel and refund** to close it.
- **Dispute:** open **Disputes**, read the claim, write a response and attach up
  to five evidence files. An admin decides.

### 4.8 Team and staff access

1. Open **Team** (`/dashboard/team`) as the owner of a company or school account. (`/dashboard/clients` redirects here; freelancers do not see Team and team members cannot open it.)
2. Select **Invite team member**, enter the staff email and choose **Team member** or **Team member with finance access**. Germany Assist emails a 7-day invitation link and also shows the one-time link after sending so you can copy it.
3. Track accepted, pending, expired and revoked invitations. Pending or expired invites can get a new link (invalidating the previous one) or be revoked.
4. Grant or remove finance access on an active team member row, or remove the member. Removing access takes effect immediately on existing sessions.
5. Team members manage services, timelines, messages, orders and disputes. Finance access (viewing balances, transactions and withdrawal history) is view-only; payouts, withdrawals and 2FA remain owner-only. Switching to a freelancer account is blocked while team members or pending invites exist.

### 4.9 Events and recordings

1. Open **Events** (`/dashboard/events`). The page is one hub with two tabs:
   **My events** (manage sessions) and **Past sessions** (published recordings).
2. Create a free session with date, start and end time, IANA timezone,
   deadline, capacity (max 1,000) and join link.
3. Every session is recorded; recording cannot be disabled.
4. After the session, press **Edit** and add the **Recording URL**. Publishing a
   new recording emails confirmed registrants.
5. The recording appears under **Past sessions** in the same Events page and on
   the public event page once published. Use the search box and recording/host
   filters to find past sessions.
6. Open **Details** on your own event to view registrants, cancel a seat,
   export CSV and moderate comments. Delete or archive cancelled/archived
   sessions as needed.
7. Cancelling an event hides it from public listings and emails confirmed
   registrants. Changing the schedule or join link emails updated details.
   Attendees interact through comments only — there is no event chat.

### 4.10 Finance and withdrawals

1. Open **Finance** (`/dashboard/finance`).
2. Review available balance, pending earnings and monthly revenue.
3. Browse transactions, print a receipt per row or export the history as CSV.
4. Press **Withdraw Funds** (minimum €50, amount cannot exceed available) from
   the owner account.
5. The destination comes from the saved payout account in **Settings → Payment
   & Billing**.
6. Track requested, processing, paid and cancelled withdrawals.
7. Admins mark withdrawals paid after the bank transfer.

### 4.11 Profile, badges and settings

- **Profile:** public details, legal entity (legal name, registration number,
  VAT ID, address), city/country/timezone, services and badges.
- **Badges:** qualification badges are derived from approved credentials and
  appear automatically; performance badges come from real metrics. Public
  profiles and service pages show active badges.
- **Settings:** password, TOTP 2FA setup/disable, notification preferences,
  payout details and region.
- **Notifications:** in-app feed with unread/read and filters.
- **Guide:** in-product provider playbook.

### 4.12 Team accounts

- A provider root can create representatives through the API
  (`POST /api/user/rep`) and assign permissions.
- Representatives share the provider's orders, inbox and finance but do not own
  the account.
- Root and representative roles both access the provider portal.

---

## 5. Admin walkthrough

Sign in as `admin@germanyassist.dev` and open `/dashboard`.

### 5.1 Create a provider

1. Open **Service Providers** → **New Service Provider**.
2. Enter the provider details and optionally create the root account.
3. The provider receives credentials and can complete verification.

### 5.2 Review verification requests

1. Open **Service Providers** → **Verification Requests**.
2. Filter by type (identity, category; legacy badge requests stay visible) and
   status.
3. Open the attached documents.
4. Approve or reject with a note.
5. Approving identity marks the provider or client verified.
6. Approving a category credential awards every qualification badge its
   approved credentials earn — no separate badge request is needed.

### 5.3 Moderate services

1. Open **Service**.
2. Review pending listings, timelines, media and prices.
3. Approve, reject with a reason, or pause.
4. Use the admin service view for a read-only public preview.

### 5.4 Orders and disputes

1. Open **Orders** to see every order, buyer, provider and status.
2. Open **Disputes** to read both sides and evidence.
3. Resolve as buyer wins, provider wins, or cancelled.
4. A buyer win refunds the card and records client credit; the provider payout
   is voided.
5. Every resolution is audit-logged.

### 5.5 Finance and withdrawals

1. Open **Finance** for platform totals.
2. Open **Withdrawals** to mark requests processing, paid or failed.
3. Add the bank reference and an admin note.
4. Paid withdrawals are deducted from the provider's available balance.

### 5.6 Events and calls

1. **Events:** create platform-wide free sessions; search and paginate the
   list, view registrations, cancel seats, export CSV, moderate comments and
   confirm status changes before they apply. Recording status is shown in the
   detail dialog.
2. **Calls:** review recorded client/provider voice calls and play them back.

### 5.7 Analytics (super admin)

Open **Analytics** for traffic, acquisition, conversion, marketplace and path
metrics. The analytics tab is restricted to `super_admin`.

### 5.8 Platform documentation (super admin)

1. Sign in as a `super_admin`.
2. Open **Documentation** in the dashboard sidebar.
3. The page renders the repository `readme.md` with a table of contents.
4. Use **Download Markdown**, **Print**, or **Open on GitHub** to share it.
5. The API endpoint is `GET /api/docs/readme` and returns `403` for every other
   role.

---

## 6. Money and order lifecycle

```
Client pays
   │
   ▼
pending_acceptance ── provider declines / 3-day timeout ──► cancelled
   │                                                        + card refund
   │ provider accepts                                       (or credit when
   ▼                                                         no card payment)
active ── provider delivers ──► pending_completion
   │                                  │
   │ client requests cancellation     │ client confirms
   │ + provider agrees                │ or 14 days pass
   ▼                                  ▼
cancelled                       completed
+ refund                        + provider payout
                                + client ledger entry
```

Important details:

- **Currency:** EUR everywhere. Stripe is charged in cents, the UI shows
  `de-DE` EUR formatting.
- **Platform fee:** `PLATFORM_FEE_RATE` (default 20%) is split at release.
- **Review window:** `ESCROW_HOLD_DAYS` (default 14).
- **Acceptance window:** `ACCEPTANCE_WINDOW_DAYS` (default 3).
- **Disputes block release** while open or in review.
- **Client credit** is non-withdrawable, applied automatically at checkout, and
  shown in the finance ledger.
- **Custody:** funds settle to the platform's Stripe balance; provider payouts
  are recorded in the internal ledger. This is not a segregated escrow account
  or Stripe Connect yet.

### Money-related API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/order/pay?serviceId&optionId&type` | Create a payment intent or free order |
| `POST` | `/api/order/provider/:orderId/accept` | Provider accepts |
| `POST` | `/api/order/provider/:orderId/decline` | Provider declines and refunds |
| `POST` | `/api/order/provider/:orderId/cancel` | Mutual cancellation |
| `POST` | `/api/order/serviceProvider/close/:orderId` | Deliver |
| `POST` | `/api/order/client/:orderId/confirm` | Confirm delivery |
| `POST` | `/api/order/client/:orderId/cancel` | Request cancellation |
| `GET` | `/api/order/client/wallet` | Credit and total spent |
| `GET` | `/api/order/client/ledger` | Transaction history |
| `GET` | `/api/order/client/:orderId/invoice` | PDF invoice |
| `GET` | `/api/payouts/provider/summary` | Provider wallet |
| `POST` | `/api/payouts/provider/withdrawals` | Request withdrawal |

---

## 7. Quality gates and badges

### Category credential gates

A provider must have an approved credential from the category's accepted set
before a new or edited listing can be published.

| Category | Accepted credentials |
| --- | --- |
| German Language | Teaching certificate (Goethe/TELC/TestDaF), Germanistics degree (DaF/DaZ), exam centre accreditation |
| Career Coaching | ICF/EMCC credential, anonymised case studies |
| Translation | Court appointment + stamp (Bestallungsurkunde), translation degree |
| Recruitment | Commercial recruitment licence, anonymised placement track record |
| Visa & Immigration | Legal licence/business registration, anonymised visa-granted documents |
| Certificate Recognition | Defizitbescheid/Approbation cases, business registration |
| Relocation | Proof of residence in Germany, documented relocation experience |
| University & Student Services | Admission placements, C1/TestDaF certificate |

Accepted credential keys live in
[`server/src/configs/qualityGates.js`](server/src/configs/qualityGates.js).

### Qualification badges

Awarded automatically when the matching credential is approved. Providers do
not submit a separate badge request: approving a category credential is the
submission, and the badge is derived from the approved credential. Awards are
re-synced on every approval, on the daily maintenance pass, and at startup, so
approvals made before a badge existed are backfilled without provider action.

| Badge | Credential |
| --- | --- |
| Certified Teacher | Teaching certificate |
| Expert Teacher | Germanistics degree |
| Certified Exam Center | Exam centre accreditation |
| Certified Coach | ICF/EMCC credential |
| German Market Expert | Coaching case studies |
| Sworn Translator | Court appointment |
| Certified Translator | Translation degree |
| Licensed Agency | Recruitment licence |
| Certified Recruiter | Placement track record |
| Licensed / Certified Consultant | Visa licence or success documents |
| Recognition Expert | Defizitbescheid/Approbation cases |
| Local Relocation Expert | Residence/relocation proof |
| Admission Expert | Admission placements |

### Performance badges

Evaluated daily from real order and chat data:

| Badge | Criteria | Validity |
| --- | --- | --- |
| Top Rated | Top 10% in category, 4.5+ rating, 95% on-time delivery | 30 days |
| Rising Star | Joined < 6 months, 4.5+ rating, zero provider cancellations | 90 days |
| Lightning Responder | 95% of first replies within 2 hours | 90 days |
| Trusted Expert | 99% completion rate over 6 months | 90 days |

---

## 8. Events

- Always **free**; capacity is capped at **1,000**.
- Every session has a date, start and end time, IANA timezone and a
  registration deadline that closes at **23:59 in the event timezone**.
- Registration is **auto-accepted** and requires name, profession and email.
- Join links are only sent by email, never returned by public APIs.
- Every session is **recorded**; hosts publish the recording URL afterwards,
  which emails confirmed registrants and exposes it on the event page.
- Lifecycle emails: confirmation (with `.ics` calendar link), cancellation,
  schedule/link update, recording available and 24h/1h reminders.
- Interaction is **comments only** — there is no live event chat. Comments
  are available on active and recorded public sessions.
- Providers can publish their own events; admins can publish platform-wide
  ones. Events and Past sessions live under the same **Events** hub.
- Signed-in clients can cancel their own registration from **My registrations**
  and see **Past & recordings** in the same Events tab.

**Steps:** Events → choose a session page → Register → receive the join email →
after the session, find the recording on the session page or under Past
sessions.

---

## 9. Messages, masking and uploads

### Three chat contexts

| Context | Who | Created from |
| --- | --- | --- |
| General | Client ↔ provider | “Message provider” on a profile |
| Order | Buyer ↔ provider | Order page |
| Timeline | Cohort + provider | Timeline workspace → Cohort chat |

- Order and general threads are deliberately separate; an enquiry is not
  silently promoted into an order thread.
- Cohort membership is derived from live enrollments.

### Contact-info masking

The server masks, in chat, timeline posts/comments, event comments and dispute
messages:

- email addresses and obfuscated forms (`name (at) domain dot com`);
- phone numbers with country codes;
- URLs, bare domains and social handles.

Masked text is stored; the UI shows the masked version. This prevents moving a
deal off-platform while still letting people describe what they need.

### File policy

- Documents, evidence and chat attachments: **PDF, JPG, PNG**, max **5 MB**.
- Profile and feed images use the image pipeline (WebP + thumbnail).
- Blocked extensions and non-allowed MIME types are rejected server-side.
- OCR and Arabic document parsing are not implemented.

---

## 10. Tech stack and architecture

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, React Router 7, Tailwind CSS 3 |
| UI | lucide-react, Chart.js, framer-motion, react-modal, react-toastify |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL + Sequelize |
| Cache/queues | Redis + BullMQ |
| Files | S3 (LocalStack locally, S3-compatible in production) |
| Payments | Stripe Payment Intents, refunds, webhooks |
| Email | Resend / SMTP queue |
| Realtime | Socket.io (notifications, voice calls) |
| Auth | JWT access/refresh tokens, Google OAuth, TOTP 2FA |
| Tests | Node test runner + supertest, Playwright |
| Deploy | GitHub Actions → Docker Compose on Hetzner |

Key directories:

```
client/src/
  api/            HTTP clients
  components/     shared UI
  config/         route table
  contexts/       auth, profile, theme, socket
  features/       onboarding, services, chat, events, dashboards
  i18n/           EN/DE/AR catalogues
  pages/          public pages
server/src/
  bootstrap/      startup, shutdown, schema migrations
  configs/        env, Stripe, S3, quality gates
  cron/           acceptance, payout, timeline, badge, analytics
  database/       models, seeds, migrations
  jobs/           BullMQ queues and processors
  modules/        auth, order, service, chat, events, disputes, ...
  services/       ledger, invoice, badge, escrow, email
  sockets/        notifications, voice calls
```

---

## 11. Local setup

### Prerequisites

- Node.js **20+** (CI uses 22)
- npm 9+
- Docker + Docker Compose
- AWS CLI (only to create the local S3 bucket)

### 1. Install dependencies

```bash
npm run install-all
```

### 2. Environment files

The dev Compose stack reads `POSTGRES_PASSWORD` and `REDIS_PASSWORD` from a
local, untracked root `.env` file. Generate local-only values; never commit it:

```bash
cat > .env <<EOF
POSTGRES_PASSWORD=$(openssl rand -hex 24)
REDIS_PASSWORD=$(openssl rand -hex 24)
EOF

cp server/dev.env.txt server/dev.env
cp client/env.example client/.env
```

Then edit:

- `server/dev.env` — set `DB_PASSWORD` and `REDIS_PASSWORD` to the values in
  the root `.env`, plus local JWT secrets, Stripe test keys and S3 endpoint.
- `client/.env` — `VITE_LOCAL_BACKEND_URL=http://localhost:3000`.

Email is disabled by default (`SEND_EMAILS=false`). When enabled with
`RESEND_API_KEY`, set `EMAIL_ALLOWLIST` to a comma-separated list of approved
recipients to restrict delivery to test inboxes; staging uses this so demo
accounts never receive real mail. Leave `EMAIL_ALLOWLIST` empty to email all
recipients (production).

### 3. Start infrastructure

```bash
docker compose up -d
```

Ports bind to `127.0.0.1` only. The stack reads the local passwords from the
root `.env` (no hardcoded defaults).

| Service | Port | Credentials |
| --- | --- | --- |
| PostgreSQL | 5432 | `postgres` / `POSTGRES_PASSWORD` from local `.env` |
| Redis | 6378 | password `REDIS_PASSWORD` from local `.env` |
| LocalStack S3 | 4566 | local mock, no shared credentials |

Create the bucket named in `server/dev.env`:

```bash
aws s3 mb s3://my-bucket --endpoint-url=http://localhost:4566
```

### 4. Database

```bash
cd server
npm run dbInit        # create schema + minimum seed
npm run seed:test     # realistic data + demo accounts (prints local passwords once)
```

`npm run dbInit` is destructive: it force-syncs and reseeds. `seed:test` refuses
production and staging without explicit local tool flags — see
[Demo accounts](#demo-accounts).

### 5. Run

```bash
# from the repo root: API + Vite dev server
npm run dev

# or serve the built SPA + API on :3000
npm run build
cd server && npm start
```

| URL | What |
| --- | --- |
| <http://localhost:5173> | Vite client |
| <http://localhost:3000> | API / built SPA |
| <http://localhost:3000/api> | API base |
| <http://localhost:4566> | LocalStack S3 |

### 6. Stripe (optional)

```bash
stripe listen --forward-to localhost:3000/payments/webhook
```

Copy the signing secret into `STRIPE_WEBHOOK_SECRET` and restart the server.
Without Stripe, free services, disputes and the ledger still work.

---

## 12. Testing

### API end-to-end

Uses a real PostgreSQL database from `server/test.env`
(`germany_assist_testing`) and Redis on `6378`.

```bash
npm run test:e2e            # from the repo root
# or
cd server && npm run test:e2e
```

Covers auth, providers, services, one-time and timeline purchases, acceptance
and decline, ledger refunds, capacity limits, disputes, admin flows, events,
invitations, finance, settings, chat and masking.

### Browser end-to-end

Mocks `/api/**`, so it needs no database. Build first.

```bash
npm run build
npm run test:e2e:ui
```

Runs desktop and mobile projects: guest home, catalogue, service profile
booking gate, auth, client dashboard, provider portal, admin, legal pages, 404,
themes, translations, voice calls, responsive 320px checks.

### Everything

```bash
npm test
```

### Lint, translations, build

```bash
cd client
npx eslint src
npm run i18n:check          # EN/DE/AR parity + static t() calls
npm run build
```

### Unit checks

```bash
cd server
node --test tests/services/contactMask.test.js
```

### Living standards and evals

The repository keeps its accumulated rules, past bug lessons, redacted session
notes and local ADR decisions in `scripts/evals/knowledge/` (see
[`docs/evals.md`](docs/evals.md)). Before any new feature or fix reaches
`main`, the eval gate must pass:

```bash
npm run eval            # changelog + service creation + standards evals
npm run eval:evolve     # capture new sessions, ADRs and changelog entries
npm run eval:status     # show knowledge/freshness status
```

`scripts/evals/knowledge/STANDARDS.md` is the generated digest to read before
starting work. New non-maintenance changelog entries and local ADRs become
gated lessons and must be linked to a standard or dismissed with a reason.
The pre-push hook and the CI `verify` job run the full eval suite before
deploying staging.

---

## 13. Deployment

`main` is the staging deploy branch. Pushing runs
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):

1. **verify** — scans tracked files for secrets, installs dependencies, checks
   EN/DE/AR parity, lints, runs the standards, service-creation and changelog
   evals, builds the Docker Compose stack, waits for `/ready` and `/health`.
2. **deploy-staging** — SSH action pinned to a reviewed commit SHA; resets to
   `main`, writes runtime secrets, rebuilds and restarts the staging stack.
   `S3_MODE` defaults to real AWS S3 (`s3`).
3. **deploy-production** — manual promotion only, via `workflow_dispatch` on
   `main` with `deploy_production=true`. It runs after staging succeeds and is
   never triggered by a push. Only promote when the owner explicitly requests a
   production deployment.

```bash
git push origin main
gh run list --branch main --limit 1
gh run watch <run-id>
```

Staging checks:

```bash
curl -fsS https://staging.germany-assist.com/health
curl -fsS https://staging.germany-assist.com/
```

Production promotion (explicit request only) and checks:

```bash
gh workflow run deploy.yml --ref main -f deploy_production=true
curl -fsS https://germany-assist.com/health
curl -fsS https://germany-assist.com/
```

Infrastructure details, SSH, nginx and compose commands live in
[`.agents/skills/deployment/SKILL.md`](.agents/skills/deployment/SKILL.md).

---

## 14. API surface

All routes are mounted under `/api`. Authentication is a bearer access token
unless the route is public. Provider routes accept both
`service_provider_root` and `service_provider_rep`.

| Area | Base | Highlights |
| --- | --- | --- |
| Auth | `/auth` | login, TOTP 2FA, Google, refresh, profile, password |
| Users | `/user` | signup, onboarding, profile image (direct rep creation removed) |
| Team | `/team` | provider team overview, staff invites, member access, join/register, access flags |
| Providers | `/serviceProvider` | signup, public profile, own profile, badges |
| Services | `/service` | create, edit, publish, timelines, media |
| Orders | `/order` | pay, accept, decline, deliver, confirm, cancel, wallet, ledger, invoice |
| Disputes | `/dispute` | open, respond with evidence, admin resolve |
| Payouts | `/payouts` | provider summary, transactions, withdrawals, admin transitions |
| Events | `/events` | public upcoming/past list, event detail, calendar `.ics`, register/cancel, comments, registrants and provider/admin CRUD |
| Chat | `/chat` | conversations, messages, seen, general/order/timeline start |
| Verification | `/verification-requests` | provider and client submissions, admin review |
| Notifications | `/notification` | list with filters, read/unread, mark all |
| Settings | `/settings` | provider region, notifications, payout, 2FA |
| Clients | `/clients` | retired; returns `410` for legacy client referral requests |
| Analytics | `/analytics` | super-admin dashboards and path progress |
| Media | `/media` | signed, ranged media streaming |
| Reports | `/reports` | support reports |

The notification list accepts `isRead`, `category`, `urgent`,
`from`, `to`, `page` and `limit` (default `20`), and returns
`meta.unread`, `meta.total`, `meta.pages` and `meta.categories`. New rows
include a top-level `templateKey` and `params` for localized rendering.
`PUT /notification/markAllAsRead` returns `markedReadCount` and
`markedReadIds`; `PUT /notification/updateRead` returns `updated`.

Schema changes are applied at startup by
[`server/src/database/migrations/specMigrations.js`](server/src/database/migrations/specMigrations.js)
plus `sequelize.sync({ alter: true })`. The badge catalogue is upserted and
qualification badges are backfilled at startup. Pending acceptances expire every
minute; payouts, timelines, badges and analytics run on crons.

---

## 15. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `ECONNREFUSED 127.0.0.1:5432` | Start PostgreSQL: `docker compose up -d postgres` |
| `Redis max retries reached` | Start Redis: `docker compose up -d redis` |
| Uploads fail with S3 errors | Start LocalStack and create the bucket |
| Stripe dialog never opens | Set `VITE_STRIPE_PUBLISHABLE_KEY` and restart Vite |
| Webhook not processed | Run `stripe listen` and update `STRIPE_WEBHOOK_SECRET` |
| Verification or password reset email missing | Set `SEND_EMAILS=true` + `RESEND_API_KEY`, add the recipient to `EMAIL_ALLOWLIST` when it is set, and confirm the account exists in this environment's database |
| `i18n:check` fails | Add the missing key to EN, DE and AR together |
| Browser tests fail after UI work | `npm run build` first; the suite serves the build |
| Provider cannot publish | Check identity approval and the category credential gate |
| Client sees no verification badge | Approval sets `identityVerified`, not email `isVerified` |

---

## 16. Known limitations

These are deliberate, documented gaps — not hidden behaviour:

1. **No Stripe Connect / segregated custody.** Funds settle to the platform
   balance; provider payouts are bookkeeping plus a manual admin transfer.
2. **No spendable wallet.** Credit is order-only and cannot be withdrawn.
3. **Custom offers / price negotiation** are not implemented.
4. **No OCR or multilingual document parsing.**
5. **No admin audit-log reader.** Audit rows are written but not exposed in UI.
6. **Withdrawals are marked paid manually.**
7. **Cohort chat opens in Messages** rather than an embedded panel.
8. **Chargeback webhooks** (`charge.refunded`, `charge.dispute.*`) are not
   reconciled automatically.
9. **Jobs board** is a “Soon” placeholder.
10. **Legacy client dashboard** and the newer provider dashboard still use two
    component systems.

See [`docs/spec-coverage.md`](docs/spec-coverage.md) for the full decision log.
