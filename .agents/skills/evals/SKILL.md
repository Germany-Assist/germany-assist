---
name: evals
description: Keep the living standards and eval suite current before and after every feature or fix in Germany Assist. Use when implementing any change, adding a check or standard, or triaging lessons produced by npm run eval:evolve.
---

# Living standards and evals

The repository keeps institutional memory in
`scripts/evals/knowledge/STANDARDS.md` (generated digest) and
`scripts/evals/knowledge/standards.json` (curated active standards with
automated checks or manual guidance). Raw local ADRs and OpenCode sessions are
ingested into redacted lessons and session notes by the eval builder.

## Before coding

1. Read the task-relevant sections of `scripts/evals/knowledge/STANDARDS.md`
   (grep the category headings; full read only when changing cross-cutting
   rules — see root `AGENTS.md` → "Session start") and the relevant local ADR
   folder (`docs/adr/engineering`, `docs/adr/design`, `docs/adr/security`).
2. Run `npm run eval` from the repo root. If it fails, fix the knowledge/gate
   state before adding new work (or state the exact blocker in your delivery).
3. List the standards that apply to the files you will touch; they are the
   acceptance criteria for the change.

## After implementing a fix or feature

1. Update the platform changelog entry (see the `changelog` skill) and docs /
   in-app guides as required by `AGENTS.md`.
2. Run:

   ```bash
   npm run eval:evolve
   ```

   This captures new changelog entries, local ADR files and OpenCode session
   conversations. It never copies credentials, emails or raw transcripts into
   the repository.
3. Triage every gated lesson listed by the builder:
   - covered by an existing standard:
     `npm run eval:builder -- link <lesson-id> <standard-id>`
   - new durable rule: implement/extend a check in `scripts/evals/checks/`,
     add the standard in `standards.json` with evidence, then link the lesson
     (or let the new standard's evidence reference the source and re-run
     `eval:evolve`).
   - no durable rule changed:
     `npm run eval:builder -- dismiss <lesson-id> --reason "specific reason"`
4. Run the full gate:

   ```bash
   npm run eval
   ```

   Then run the normal verification commands from `AGENTS.md` (i18n parity,
   eslint, build, Playwright; `node --check` for changed server files).
5. Commit `scripts/evals/knowledge/` changes with the code fix. The `main`
   pre-push hook and CI verify job reject stale knowledge or untriaged lessons.

## Rules

- Never weaken, skip or delete a standard or check to make a push pass. If a
  rule genuinely changed, update the standard statement/rationale, its check,
  the affected skills and CI wiring in the same commit.
- Automated standards must map to an implemented check id; do not add unused
  checks. Checks must be deterministic, fast and network/database-free.
- Manual standards are review obligations; apply their guidance in code review
  and note the result in the delivery summary.
- Keep local ADRs untracked and out of Git. Never put secrets, credentials,
  customer data or vulnerability details in tracked knowledge files.
- `npm run eval:builder -- status` shows counts and freshness; `--json` gives
  machine-readable output for status/check.
