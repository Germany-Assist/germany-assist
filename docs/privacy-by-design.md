# Privacy-by-design review gate

Germany Assist processes identity documents, selfies, private call audio, event
recordings, payments and support reports. Every change that adds or changes
personal data, a processor, a storage region, tracking, retention or an
automated decision must pass this review before it ships to `main`.

This is an engineering checklist, not legal advice. Legal positions (legal
bases, Art. 9 conditions, retention durations, international transfers, DPO
necessity and DPIAs) require owner and qualified counsel sign-off recorded
locally under `docs/adr/security/` (never committed).

## When the gate applies

Run the checklist when a change does any of the following:

- adds or changes a personal-data field, model column, upload or export;
- adds or changes a third-party processor, SDK, CDN, font host, image host,
  STUN/TURN server, email/SMS provider or analytics/tag pixel;
- changes where data is stored or processed (region, bucket, self-hosted vs
  external, backup destination);
- adds or changes tracking, analytics events, cookies/local storage identifiers,
  consent copy or consent withdrawal;
- adds or changes a retention period, purge job, deletion/anonymisation flow or
  legal hold;
- introduces an automated decision, scoring, threshold alert or profiling that
  can affect a user;
- adds or materially changes a collection surface (signup, verification,
  checkout, call recording, event registration, support, invites).

## Required checklist

1. **Purpose and legal basis** — the purpose is specified and documented for
   each new data item; the legal basis (contract, legal obligation, legitimate
   interest with a documented assessment, consent) is recorded; no catch-all
   "legitimate interest" without a balancing test.
2. **Minimisation** — only the fields needed for the stated purpose are
   collected; optional/derived fields are avoided; sensitive documents and
   recordings have a narrow purpose and short retention.
3. **Special categories and criminal data** — if the data can reveal health,
   religion, ethnicity, political opinion, union membership, sexual orientation
   or criminal records, the Art. 9/Art. 10 condition and safeguards are recorded
   before shipping; intake copy forbids third-party/criminal documents unless
   authorised.
4. **Transparency** — the privacy notice and just-in-time notice at the
   collection surface describe controller/contact, purpose, recipients,
   transfers, retention and rights; copy matches the code and actual vendors
   (no placeholder tokens, dead links or false claims).
5. **Consent and withdrawal** — consent is explicit, granular, versioned,
   recorded with a timestamp and linked to the user where applicable; refusal is
   as easy as acceptance; withdrawal stops collection and records the decision.
   Terms/age acceptance is persisted server-side.
6. **Processors and transfers** — every new vendor has a recorded role
   (processor/independent controller), DPA/terms evidence, location/transfer
   mechanism (adequacy/DPF/SCC + TIA where needed), subprocessor and retention
   check, and appears in the subprocessor/recipient section of the privacy
   notice.
7. **Retention and erasure** — a retention duration and trigger are defined for
   the new data and implemented by a tested, idempotent purge/erasure path;
   statutory financial records are separated from erasable profile/content data;
   backups and S3 object versions are considered.
8. **Access and security** — least-privilege access, audit logging for sensitive
   document/recording access, encryption in transit and at rest, and no secrets
   or raw PII in logs, analytics, queue payloads or error reports.
9. **DPIA screening** — run the DPIA screening for systematic monitoring,
   sensitive or large-scale processing, vulnerable data subjects, profiling or
   automated decisions; record whether a full DPIA is required and the outcome.
10. **Automated decisions** — document whether any new logic is a solely
    automated decision with legal or similarly significant effect; provide human
    review/contest paths where needed.
11. **Rights operations** — access, portability, rectification, erasure,
    restriction, objection and consent withdrawal paths are updated for the new
    data; DSAR/export/deletion tests cover it.
12. **Records and evidence** — the ROPA/processing inventory, retention schedule
    and local ADR (never committed) are updated; evidence is stored locally
    without secrets or customer PII.

## Verification in this repository

- `npm run eval` runs the privacy-by-design contracts alongside the other
  standards checks; CI and the pre-push hook reject regressions.
- Local ADRs live under `docs/adr/engineering/`, `docs/adr/design/` and
  `docs/adr/security/` and are not tracked in Git.
- Never put real customer data, credentials or secrets in a review record,
  commit message, changelog entry or issue.
