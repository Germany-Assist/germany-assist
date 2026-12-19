# Session handoff notes

One page per session, written **before the session ends** and read by the next
session **before exploring** (see root `AGENTS.md` → "Session start").

- **Filename:** `YYYY-MM-DD-<short-slug>.md` (UTC date of the session).
- **Template:** copy `TEMPLATE.md`; keep the note under one page — capture
  state, not history.
- **Content:** goal, done + how it was verified, exact next step, key
  decisions, files explored/touched, open questions/blockers, how to verify.
- **Hygiene:** never include secrets, credentials, tokens, personal data or
  customer details — the pre-push secret scan runs on all tracked files.
- **Lifecycle:** when a note's "next step" is done or superseded, delete the
  note in the same commit that finishes the work; keep only notes whose next
  step is still pending so "read the newest note" stays cheap and truthful.
