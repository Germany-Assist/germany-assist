# Evals and the living standards builder

Germany Assist keeps its standards in one place and turns every new session,
ADR and release into reusable checks. The goal: before a new feature or fix
reaches `main` (and therefore staging), it has to satisfy the rules the team
already learned the hard way.

## Quick start

From the repository root:

```bash
npm run eval            # run every gate: changelog, service creation, standards
npm run eval:standards  # run only the standards/checks + knowledge freshness
npm run eval:evolve     # ingest new sessions, ADRs and changelog entries
npm run eval:status     # show standards, lessons and freshness
npm run eval:builder -- link <lesson-id> <standard-id>
npm run eval:builder -- dismiss <lesson-id> --reason "why no new check is needed"
```

`npm run eval` is the gate. On pushes, CI runs all three evals before building
and deploying staging (the standards and service-creation evals also run on
pull requests), and the `main` pre-push hook runs them after its secret scan.

## Where knowledge lives

- `scripts/evals/knowledge/standards.json` — curated active standards. Every
  automated standard maps to a check id implemented in
  `scripts/evals/checks/`; manual standards carry guidance for reviewers.
- `scripts/evals/knowledge/lessons.json` — auto-captured lessons from the
  platform changelog (past bugs/features) and local ADRs. New non-maintenance
  changelog entries and new ADRs are gated: they must be linked to a standard
  or dismissed with a reason before the eval passes.
- `scripts/evals/knowledge/session-notes.json` — redacted notes from every
  project-relevant top-level OpenCode session for this repository (date, topic,
  categories, extracted requirements, outcome summary, fingerprint). Clearly
  unrelated personal sessions started in the repo directory are skipped.
- `scripts/evals/knowledge/sources.json` — source fingerprints and the sealed
  baseline from the historical corpus.
- `scripts/evals/knowledge/STANDARDS.md` — generated human-readable digest of
  all standards, lessons and session notes. Read this before starting a
  feature or fix.

## Sources the builder reads

1. **OpenCode sessions** — read-only from
   `~/.local/share/opencode/opencode.db` (override with `EVAL_SESSIONS_DB` or
   `--sessions-db <path>`; skip with `--no-sessions`). Subagent transcripts are
   skipped. Messages with emails, credentials, tokens or secrets are skipped;
   summaries are redacted before storage. Raw transcripts never leave the
   machine and are never written to the repository.
2. **Local ADRs** — `docs/adr/engineering`, `docs/adr/design` and
   `docs/adr/security`. ADRs stay untracked and local-only (see `AGENTS.md`);
   the builder records compact decision statements and provenance references.
   Security records are summarized generically so vulnerability details never
   leak into tracked files. In CI the ADR folder is absent, so ADR freshness is
   checked locally only.
3. **Platform changelog** — `server/src/modules/changelog/changelog.json`.
   Every release entry becomes a lesson; the builder hashes meaningful content
   (excluding `commit`, which is linked after the push).
4. **Curated standards** — hand-written checks and metadata.

## The evolution loop

After implementing a feature or fix:

1. Add/update the changelog entry as usual.
2. Run `npm run eval:evolve`. New changelog entries and new local ADRs appear
   as gated lessons; sessions are refreshed.
3. For each gated lesson either:
   - link it to an existing standard that already covers it:
     `npm run eval:builder -- link <lesson-id> <standard-id>`, or
   - add/extend an automated check in `scripts/evals/checks/` and a standard in
     `standards.json`, then link the lesson to it (or raise a new standard),
   - or dismiss it with a concrete reason when no durable rule changed:
     `npm run eval:builder -- dismiss <lesson-id> --reason "..."`.
4. Run `npm run eval` and the normal verification commands from `AGENTS.md`.
5. Commit the evals/knowledge changes with the fix and push to `main`.
   The pre-push hook and CI reject a push whose knowledge is stale, unindexed
   or has untriaged lessons.

If a rule genuinely changes, update the standard's statement/rationale, its
check, the affected skills and the CI wiring in the same commit; never weaken
a check just to pass.

## Adding a check

1. Add a function to `scripts/evals/checks/release.mjs`, `security.mjs`,
   `product.mjs` or `quality.mjs` under an id, using `node:assert/strict` and
   returning a helpful assertion message on failure. Checks receive
   `(repoRoot, context)`; `context` exposes loaded `knowledge`, `freshness`,
   `validation`, `changelogEntries`, `adrCollection`, `sessionCollection`.
2. Add or extend a standard in `standards.json` with
   `"enforcement": { "type": "automated", "check": "<id>" }` and evidence.
3. Run `npm run eval:evolve` (regenerates `STANDARDS.md`) and
   `npm run eval:standards`.

Keep checks deterministic and fast — no database or network required — so they
can run in CI on every pull request and push. Browser/API behaviour keeps its
dedicated Playwright and server E2E suites; standards checks guard the durable
invariants and wiring.

## Freshness and baseline rules

- The first `eval:evolve` run sealed existing changelog entries and ADRs as the
  historical baseline. Baseline lessons are captured for context but do not
  require retroactive triage.
- New non-maintenance changelog entries and new ADRs after the baseline are
  gated until linked or dismissed.
- Unindexed or changed changelog entries block the eval; changed local ADRs and
  sessions block locally (unavailable in CI) after a 15-minute grace window for
  active sessions.
- Knowledge files are scanned for secret-shaped strings and emails; session
  notes with sensitive content are never stored.

## Existing evals

- `scripts/evals/changelog.eval.mjs` (`npm run eval:changelog`) — platform
  changelog schema, routes, source files, HEAD coverage, push-range update.
- `scripts/evals/serviceCreation.eval.mjs` (`npm run eval:services`) — provider
  service creation validation contract and error parsing.
- `scripts/evals/standards.eval.mjs` (`npm run eval:standards`) — active
  standards checks, knowledge integrity and freshness.
