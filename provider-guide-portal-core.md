# Provider guide updates — Verification Centre, Messages, Timeline workspace

No guide file was edited in this worktree (shared documentation is owned by the
integration pass). Below are the concise sections and copy changes to merge into
`client/src/features/documentation/providerDocs.js` and the matching provider
guide translations.

## Verification Centre

- **Verification requests section**: explain that each category credential is
  listed with its own status and documents. When a category has several
  credentials, the summary shows a status breakdown (for example approved and
  under review counts) instead of a single category status.
- **Upload form**: explain that the credential options come from the category
  selected and the server's current credential catalogue. Resubmitting a
  rejected request creates a fresh request for that credential; replacing a
  "New document requested" request updates that exact credential request.
- **Action buttons on request rows**: "Upload replacement" pre-fills the form
  for a request needing a new document; "Submit again" pre-fills the form for a
  previously rejected credential. Earlier requests for the same credential are
  available in the collapsible "Earlier requests" disclosure.

## Messages

- **Live updates and read receipts**: document that open conversations update
  live when a new message arrives, unread counters clear when the thread is
  open, and the "Seen" indicator on your own messages updates when the other
  participant reads the thread. Mention that the page also refreshes
  periodically if the live connection drops.
- **Cohort chats**: explain that multi-participant cohort conversations show the
  sender's name and avatar next to messages from other members, while your own
  messages stay on the right without a sender label. One-to-one chats keep the
  single participant header.

## Timeline workspace

- **Cohort chat tab**: explain that opening the tab only checks whether the
  cohort conversation already exists. The conversation is created only when the
  provider clicks "Start cohort chat"; afterwards "Open cohort chat" opens the
  thread in Messages.
- **Update composer attachments**: document the limits enforced before posting:
  images PNG/JPG/WebP up to 6 files and 3 MB each, videos MP4/WebM/MOV up to 2
  files and 15 MB each, and PDF documents up to 3 files and 3 MB each. Invalid
  or excess files are rejected inline next to the composer.
- **Comment attachments and deletion**: comments accept PNG/JPG/WebP up to 4
  images and 3 MB each, one video up to 15 MB, and up to 2 PDFs up to 3 MB each.
  Deleting a client comment also removes all nested replies beneath it; other
  comments stay in the thread.
