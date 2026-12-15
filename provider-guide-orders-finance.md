# Proposed provider guide updates — Orders + Finance

The integration agent should update `client/src/features/documentation/providerDocs.js` and the matching `provider.docs.*` copy in the locale files (EN/DE/AR). The existing section ids can stay; the copy below reflects the behaviour shipped in this branch.

## Work → Orders (`provider.docs.orders.*`)

### Step `orders-1` — "Accept or decline."
Suggested copy:
> New orders sit under Pending with an acceptance countdown. Accept order starts the work; Decline needs a reason and refunds the client. Once the acceptance deadline passes, Accept and Decline are unavailable and the server rejects late responses.

### Step `orders-3` — "Handle a cancellation."
Suggested copy:
> If the client requests cancellation, agree to cancel and refund or keep the order, with an optional note. On an active order you can also cancel it yourself with Cancel order; confirming refunds the client and closes the order.

### Step `orders-4` or `orders-5` / note — tabs, deep links and mobile parity.
Suggested addition (extend `provider.docs.orders.note` or add a step):
> The order tabs mirror the page address (`?status=…`) and show live counts from the server, so reloading, browser back/forward and shared deep links keep the selected view. Acceptance deadlines, countdowns and actions are shown on both desktop and mobile.

## Money → Finance (`provider.docs.finance.*`)

### Step `finance-2` — "Request a withdrawal."
Suggested copy (add the withdrawal record fields):
> Select Withdraw Funds, enter an amount up to your available balance and confirm. The minimum is €50 and no fee is added. Each withdrawal shows its reference, and when an admin has processed it also shows the payout reference and any admin note on desktop and mobile.

### Step `finance-3` — "Keep the record."
Suggested copy:
> Transactions can be filtered by status and a from/to date range; changing a filter returns to page 1 and Clear filters resets the view. Transactions show gross and net amounts, with page controls for longer histories. Print a receipt per row or export the filtered transactions as CSV.

### Step `finance-4` — keep owner-only rule.
Keep existing owner-only copy:
> Only the provider owner account can view and save payout details or request and cancel withdrawals. Team representatives can still view the finance summary and transaction history.

### `provider.docs.finance.note` — add partial-load behaviour.
Suggested addition:
> The wallet summary, transactions, withdrawals and payout settings load independently. If one section fails, the others stay usable and the failed section shows its error with a Try again action.
