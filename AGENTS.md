# Repository instructions

## Session start — read in this order

1. **`docs/codebase-map.md`** — the curated map of every server module and
   client feature (responsibility, key files, tests, routes). Open only the
   files your task needs; do not sweep the repository.
2. **The newest note in `docs/handoff/`** — written state from the previous
   session (goal, done, next step, files touched, blockers).
3. **`scripts/evals/knowledge/STANDARDS.md`** — read only the sections for
   your task area (grep the category headings, e.g. `### security`); read it
   fully only when changing cross-cutting rules. Then run `npm run eval`
   before coding.
4. **Local ADRs under `docs/adr/`** — only when changing settled architecture,
   feature flows, design rules or security posture (see the ADR section below).
5. **Nested instructions** — `client/AGENTS.md` when working in `client/`,
   `server/AGENTS.md` when working in `server/`; load other skills on demand.

Before ending a session, write a one-page handoff note in `docs/handoff/`
(copy `docs/handoff/TEMPLATE.md`): goal, done + verified, next step, key
decisions, files explored/touched, blockers, how to verify. Never include
secrets or personal data. Delete the note in the same commit that finishes
its next step.

## Frontend work — load `frontend-design` first

For any frontend change — a new page or component, a restyle, layout,
typography, colour, motion, or user-facing copy in `client/` — load the
`frontend-design` skill **before** planning or editing:

```
skill: frontend-design
```

It is installed globally (`~/.agents/skills/frontend-design/`, from
[anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design))
so it applies to every project, and in this repository it outranks the generic
design instincts of the other design skills.

Then, and only then, load `site-design` for the Germany Assist specifics
(tokens, routes, light/dark rules, i18n, accessibility). Precedence:

- **`frontend-design`** sets the aesthetic direction: deliberate typography,
  palette and layout, no templated defaults, one bold moment.
- **`site-design`** supplies the constraints that are already decided: existing
  theme tokens, the fixed stack, both colour modes, translation keys, and the
  E2E/accessibility expectations. It never overrides a product constraint, and
  `frontend-design` never overrides one either.

Skip this only for non-visual frontend work such as data fetching, routing
logic, or a pure bug fix that changes no rendered output. When a frontend
decision changes the design system or UX rules, record it in the local
`docs/adr/design/` folder per the ADR section below; never commit it.

## Documentation is part of the feature

The in-app operations manuals are product surfaces, not release notes:

- Admin: `/dashboard/documentation` → `client/src/features/documentation/adminDocs.js`
- Service provider: `/dashboard/guide` → `client/src/features/documentation/providerDocs.js`
- Shared layout: `client/src/features/documentation/ActionDocs.jsx`

Whenever you add, remove or change a dashboard feature, action, state
transition, permission or button label:

1. Update the guide that owns the workflow. Add a new section when the feature
   introduces a job the manual does not cover yet; never document an action the
   UI cannot perform.
2. Add the English copy in `client/src/i18n/locales/en/{admin,provider}.js` and
   the same keys in DE and AR, then run
   `npm run i18n:check --prefix client`.
3. Keep the copy truthful: only document behaviour the code enforces (limits,
   statuses, permissions). If a flow is broken or unfinished, do not describe it
   as working.
4. In the delivery summary, name the guide and section that changed. If the
   change is not user-facing (refactor, test, styling-only), say explicitly that
   no guide update was required and why.

A feature is not finished until its manual entry is correct.

## Architecture decision records (ADRs) — local only

ADRs are local working records. Never commit, track, link from tracked docs or
publish ADR files to Git/GitHub; `.gitignore` excludes `docs/adr/`. Do not put
credentials, secrets or customer data in them.

Keep **one folder per kind of work** under `docs/adr/`:

- `docs/adr/engineering/` — engineering, architecture, infrastructure,
  deployment, database, API/integration, feature and workflow decisions.
- `docs/adr/design/` — design, UX, UI, accessibility, visual-system, content
  design and design-review decisions.
- `docs/adr/security/` — security audits, threat models, hardening plans,
  incident reviews, remediation status and accepted risks.

How ADRs are routed into day-to-day development:

1. Before changing settled architecture, feature flows, design rules or
   security posture, read the relevant local ADR folder first.
2. Record durable decisions in the matching folder with a descriptive, numbered
   filename (`NNNN-short-title.md`), status, date and context/consequences.
   Cross-cutting decisions belong in `engineering/` unless design or security
   is the primary concern. Update or clearly supersede an existing ADR instead
   of duplicating it.
3. ADRs are local context, not deliverables. Tracked docs
   (`docs/deployment.md`, `readme.md`), source comments and changelog entries
   must not depend on ADR files existing in the repository.
4. After changing a decision, update the local ADR in the same working session
   and summarize the decision in the delivery message.

## Privacy-by-design gate

Before shipping any change that adds or changes personal data, a processor, a
storage region, tracking/consent, retention, a collection surface or an
automated decision, run the checklist in `docs/privacy-by-design.md`. Record
durable privacy decisions in the local `docs/adr/security/` folder (never
committed) and keep the ROPA, retention schedule and in-app notices in lockstep
with the code. Do not claim Germany Assist is "GDPR compliant" while open
security/privacy blockers remain.

## Standards evals evolve with every change

The living standards and eval suite is part of the repository:

- `scripts/evals/knowledge/STANDARDS.md` — generated digest of every active
  standard, captured lesson and redacted session note. Read the sections
  relevant to your task (see "Session start" above; full read only when
  changing cross-cutting rules) and the relevant local ADR folder before
  starting a feature or fix.
- `scripts/evals/knowledge/standards.json` — active standards mapped to
  automated checks in `scripts/evals/checks/` or manual review guidance.
- `.agents/skills/evals/SKILL.md` — the operating workflow. Load it whenever
  you implement a change or touch the eval knowledge base.

Required loop for every feature or fix:

1. Before coding, run `npm run eval` and check which standards apply.
2. After implementing and adding the changelog entry, run
   `npm run eval:evolve`. It reads local OpenCode sessions (redacted, never
   committed raw), local ADRs and new changelog entries into
   `scripts/evals/knowledge/`.
3. Triage every gated lesson: link it to an existing standard
   (`npm run eval:builder -- link <lesson-id> <standard-id>`), add/extend a
   check + standard, or dismiss it with a concrete reason
   (`npm run eval:builder -- dismiss <lesson-id> --reason "..."`).
4. Run `npm run eval` (changelog + service-creation + standards evals) and the
   verification commands above before committing. Commit the knowledge changes
   with the fix. The `main` pre-push hook and CI reject stale knowledge,
   unindexed sources or untriaged lessons.

Never weaken, skip or delete a standard/check to make a push pass. If a rule
genuinely changes, update the standard statement/rationale, its check, the
affected skills and CI wiring in the same commit. Full documentation:
`docs/evals.md`.

## Changelog is automatic — never wait to be asked

Every push to `main` must update the platform changelog at
`server/src/modules/changelog/changelog.json`. Load the `changelog` skill and
follow it without waiting for the user to remind you in this or any future
session.

- Add the release entry **before** committing and pushing: CI runs
  `npm run eval:changelog` before staging and blocks the deploy if the push does
  not update the changelog or the newest entry does not represent `HEAD`.
- Write entries for a busy admin: plain-language title, outcome-focused
  summary, concrete user-visible highlights, real app routes in `where`, and
  real changed files in `sourceLinks`.
- After the first push succeeds, update the shipped entry (or entries) with the
  deployed commit's short SHA in `commit`, commit that post-push changelog
  update, and push it to `main` so the ledger links to the release that shipped.
- The local `pre-push` hook in `.githooks/pre-push` enforces changelog coverage
  for `main`. If the hook path is not configured in a fresh clone, run
  `git config core.hooksPath .githooks`.

Do not ship a dashboard, API, copy or workflow change without the matching
changelog entry, even when the user does not mention the changelog.

## Worktree isolation for parallel agent work

Multiple agents may work on this repository simultaneously. To prevent one
agent's uncommitted working-tree changes from leaking into another agent's
commits, **always work in an isolated git worktree** when the task involves
more than trivial edits:

1. **Create a worktree before starting work** using the `vibe:worktree` skill
   or manually:
   ```bash
   git worktree add ../germany-assist-<task-slug> main
   cd ../germany-assist-<task-slug>
   ```
2. **Do all work inside the worktree** — edits, builds, tests, commits.
3. **Push from the worktree** — `git push origin main` from the worktree
   directory pushes only that worktree's commits.
4. **Clean up when done**:
   ```bash
   git worktree remove ../germany-assist-<task-slug>
   ```
5. **Never stage files from the main working tree** that you did not edit
   yourself in your worktree. If `git status` in the main tree shows
   modifications from another agent, leave them alone — they are not yours
   to commit, fix, or report on unless the user explicitly asks.

This prevents the class of bug where `git add <file>` picks up another
session's uncommitted edits to the same file, contaminating the commit with
references to files that do not exist on `main` yet.

## Delivery policy — ship to staging; promote production only when asked

Every code change in this repository is finished only when it is verified,
committed, pushed to `main`, and the **staging** deployment has succeeded.

**Production is opt-in.** `main` is the staging deploy branch. A push to `main`
runs `verify` and `deploy-staging` only; it never deploys production. Production
is updated only when the user explicitly asks for a production deployment or
promotion in the current request (for example "deploy this to production").
Words like "ship", "deploy", "push" or "finish" without an explicit mention of
production mean staging only.

Agents must not merge, push to, trigger or deploy a production branch, and must
not trigger `deploy-production` (including
`gh workflow run deploy.yml -f deploy_production=true`), as part of adding,
fixing, deleting, refactoring or documenting something unless the user
explicitly requested production in that same task.

After making changes:

1. **Verify before committing**
   ```bash
   cd client && npm run i18n:check
   cd client && npx eslint src
   cd client && npm run build
   cd client && npx playwright test --reporter=line --workers=2
   ```
   Also run `node --check` on changed server files. Do not commit known
   failures; fix them or report the exact blocker.

2. **Commit all related changes**
   - Use a Conventional Commit message.
   - Never commit secrets, `.env` files, logs, or `server/public` build output.
   - Work in an isolated worktree (see "Worktree isolation" above). Never
     stage or commit files you did not edit yourself. Changes from other
     agents in the main working tree are not yours — leave them untouched
     and do not report on them unless the user explicitly asks.

3. **Push to `main` (staging)**
   ```bash
   git push origin main
   ```
   `main` is the staging deploy branch. Do not deploy production from a push.

4. **Deploy and monitor staging**
   - Pushing to `main` triggers `.github/workflows/deploy.yml` (`verify` →
     `deploy-staging`).
   - Watch the workflow until both `verify` and `deploy-staging` succeed:
     ```bash
     gh run list --branch main --limit 3
     gh run watch <run-id>
     ```
   - If CI fails, fix the problem, commit, push again, and keep watching. Do not
     claim a deployment succeeded until the workflow is green.

5. **Verify staging**
   - Confirm `https://staging.germany-assist.com/` and the affected page load.
   - Confirm `https://staging.germany-assist.com/health` responds.
   - For provider changes, sign in with the provider staging account (or local
     test account) and walk the affected route.
   - Do not verify or touch production unless a production promotion was
     explicitly requested.

6. **Production promotion — only when explicitly requested**
   - After the commit is verified on staging, dispatch the manual production
     workflow from `main`:
     ```bash
     gh workflow run deploy.yml --ref main -f deploy_production=true
     gh run list --branch main --limit 3
     gh run watch <run-id>
     ```
   - The `deploy-production` job depends on `deploy-staging` and the `production`
     GitHub environment. Wait for it to succeed.
   - Confirm `https://germany-assist.com/` and the affected page load, and
     `https://germany-assist.com/health` responds.

7. **Report documentation coverage**
   - State which guide/section under `client/src/features/documentation/` was
     updated, or why no guide change was needed.

If any step is blocked (no push access, CI failure, server unreachable), stop
and report the exact step and error instead of leaving the change half-delivered.

For infrastructure details, test accounts, SSH, nginx and compose commands, use
the `deployment` skill in `.agents/skills/deployment/`.
