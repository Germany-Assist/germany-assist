---
name: changelog
description: Keep the admin and super admin platform changelog up to date on every push and deploy. Use whenever a platform-visible change, fix, improvement or maintenance change is made to Germany Assist, before committing and pushing to main.
---

# Platform changelog

Admins and super admins read the platform release ledger at
`/dashboard/changelog`. It is the human-friendly record of what changed in
Germany Assist, where the change lives, who it affects and who shipped it.
The data ships with the app and is served by `GET /api/changelog/` to admins
and super admins only.

## Source of truth

- Data: `server/src/modules/changelog/changelog.json`
- API: `server/src/modules/changelog/changelog.controller.js`
- UI: `client/src/features/changelog/ChangelogPage.jsx`
- Eval: `scripts/evals/changelog.eval.mjs`, run with
  `npm run eval:changelog` from the repo root.
- Living standards/eval knowledge: `npm run eval:evolve` indexes every
  changelog entry into `scripts/evals/knowledge/lessons.json`; `npm run eval`
  runs the changelog, service-creation and standards evals.
- Deployment metadata: `APP_COMMIT_SHA` and `APP_BUILD_TIME` are written to
  the server `.env` by `.github/workflows/deploy.yml`, so the page can link the
  live release to GitHub.

## Non-negotiables

1. **Every push to `main` updates the changelog.** `main` deploys staging only;
   production is a separate manual promotion. The staging CI job runs the eval
   before it builds, and the deploy waits on staging. If the push range does not
   touch `server/src/modules/changelog/changelog.json`, or the newest entry does
   not represent the pushed head (by commit SHA or release date), the pipeline
   fails and nothing is deployed.
2. **Write for a busy admin.** The title says what changed in plain language.
   The summary explains the outcome in one or two sentences. Highlights are
   concrete, user-visible facts — no internal jargon, no invented metrics, no
   promises the code does not keep.
3. **Newest first.** Add new entries at the top of `entries`. Keep the array
   sorted by `date` descending; same-day entries keep their written order.
4. **Link where it happened.** `where` items are app routes that exist in
   `client/src/config/routesConfig.js`. Use a concrete page when there is one
   (`/dashboard/services/new`), or a route pattern for record pages
   (`/dashboard/orders/:orderId`). The UI renders concrete routes as links.
5. **Name the actors.** `actors` lists the roles whose experience changed:
   `admin`, `super_admin`, `client`, `service_provider`,
   `service_provider_root`, `service_provider_rep`, `guest`, `affiliate`,
   `employer_root`, `employer_rep`.
6. **Credit the humans and the code.** `authors` are GitHub profiles with a
   name and URL. `sourceLinks` point at the changed files on `main`
   (`https://github.com/Germany-Assist/germany-assist/blob/main/<path>`) and
   must resolve to real files. Add `commit` with the short SHA of the commit
   on `main` when it is already known; leave it off for the very commit that
   adds the entry, since a commit cannot contain its own SHA.
7. **One push can have more than one entry.** Split distinct user-facing
   changes into separate entries on the same date. A pure internal change
   still gets a short `maintenance` entry so every push stays accounted for.
8. **Never include secrets, personal data, customer names, emails, access
   tokens or internal incident details.** Refer to roles, not people, unless
   the author is being credited.

## Entry schema

```json
{
  "id": "stable-kebab-id",
  "date": "2026-12-14",
  "type": "feature",
  "title": "Plain-language outcome",
  "summary": "One or two sentences about what changed and why it matters.",
  "highlights": ["Concrete change one.", "Concrete change two."],
  "where": [
    { "label": "Changelog", "to": "/dashboard/changelog" }
  ],
  "actors": ["admin", "super_admin"],
  "authors": [
    { "name": "Amr Imad", "url": "https://github.com/amr-imad" }
  ],
  "commit": "0883a1d",
  "sourceLinks": [
    {
      "label": "Changelog page",
      "href": "https://github.com/Germany-Assist/germany-assist/blob/main/client/src/features/changelog/ChangelogPage.jsx"
    }
  ]
}
```

- `type` is one of `feature`, `fix`, `improvement`, `maintenance`.
- `date` is the release date in `YYYY-MM-DD` (UTC date of the push is fine).
- `id` is unique and kebab-case; never reuse or rename an old id.
- `highlights` needs at least one item. `where`, `actors`, `authors` and
  `sourceLinks` each need at least one item.
- `commit` is optional; when present it is 7–40 lowercase hex characters and
  must resolve in git history.

## Workflow for every change

1. Inspect the diff you are about to ship (`git status`, `git diff`,
   `git log -1`). List what an admin, provider or client will notice.
2. If the change alters dashboard behaviour, permissions, labels or states,
   update the owning in-app guide first (see `AGENTS.md` → "Documentation is
   part of the feature"). For admin changes that is
   `client/src/features/documentation/adminDocs.js` plus EN/DE/AR keys.
3. Add one or more entries at the top of
   `server/src/modules/changelog/changelog.json`. Use today's date and the
   real changed files in `sourceLinks`. For the current commit, omit `commit`.
4. If the UI or documentation copy changes, add EN/DE/AR keys in the same
   change and run `npm run i18n:check --prefix client`.
5. Run the eval from the repo root:

   ```bash
   npm run eval:evolve
   npm run eval
   ```

   `eval:evolve` captures the new entry as a lesson in
   `scripts/evals/knowledge/`; triage it (link it to an active standard or
   dismiss it with a reason — see `.agents/skills/evals/SKILL.md`) before
   `npm run eval` can pass. The changelog eval validates the schema, routes,
   actors, authors, source files, commit references, descending dates, and
   that this push changed the changelog and its newest entry represents
   `HEAD`. Locally uncommitted changelog edits are recognised; in CI only
   committed changes count.
6. Add docs/guide coverage for the feature and commit everything together,
   including the updated `scripts/evals/knowledge/` files. A Conventional
   Commit such as `feat(admin): add platform changelog` is a good fit.
7. Push to `main`. The pre-push hook and deploy workflow run the evals again
   before building staging; if one fails, fix the changelog/knowledge, commit
   and push again. The push updates staging only; never trigger production
   promotion unless the user explicitly requested it.

## Fixing a failed eval

Run `npm run eval:changelog` and read the listed problems. Typical fixes:

- Missing current release: add a new entry dated today with today's changes.
- Unknown route in `where`: open `client/src/config/routesConfig.js` and use a
  path that actually exists, including its parent segments.
- Missing source file: update the GitHub blob path to the real path or drop
  stale links.
- Unknown commit: check `git log --oneline` for the short SHA.
- Unsorted dates: move the newest entry to the top of `entries`.

Do not weaken or bypass the eval to make a push pass. If the rule genuinely
changes, update this skill, the eval, and the CI workflow in the same commit.
