# Financial workflows foundation (inactive)

## Scope and safety
This is an architecture and database foundation for a future compliant advertiser-funded rewards product. It is NOT a deposit-for-fixed-return product. Participant deposits, investment-like returns, paid task unlocks, recruitment-funded rewards, payment collection, and payouts remain disabled. No payment provider is connected and this draft migration is not applied to production.

Before enabling real money, obtain qualified India-specific legal/regulatory, tax, KYC/AML, consumer-protection and payment-provider review; document the approved business model and funds flow. Only rewards funded by verified advertiser/campaign budgets for legitimate tasks should be considered.

## Funds flow (proposed, gated)
1. Advertiser funding is reconciled against a provider settlement and campaign budget.
2. Campaign budget is earmarked; tasks have eligibility, completion evidence and review controls.
3. Accepted tasks generate ledger entries only after validation and atomic review.
4. Withdrawals are requests against eligible, advertiser-funded rewards—not deposits or referral recruitment.
5. A licensed/authorized provider executes payouts; callbacks are verified and idempotent.
6. Admin reconciliation, audit trail, dispute and reversal controls are mandatory.

## Financial state machine
- Funding: created -> pending -> confirmed / failed / reversed / disputed.
- Withdrawal: requested -> review -> approved -> processing -> paid; reject/cancel/fail/reversal/dispute branches.
- Ledger: append-only; never edit/delete entries to alter a balance. Use compensating entries.
- Balances: derive from ledger; distinguish pending, available, reserved, paid and reversed. Reserve funds atomically when a withdrawal is approved.

## Security invariants
- Never accept balance, amount, status, role, beneficiary or provider transaction IDs as trusted client input.
- Authenticate and authorize every server action; admin permissions are server-side.
- Amounts are integer paise, never floating-point values.
- Use DB transactions, unique idempotency keys, provider signature verification, row locking/atomic reservations and audit events.
- Keep provider secrets server-only; redact them from logs.
- Separate simulated reward ledger from any future financial ledger.
- No migration is applied to the live database by this document.

## Delivery gates
1. Legal/business model approval and provider selection.
2. Provider integration in sandbox only, webhook verification and reconciliation.
3. Security review, fraud controls, limits, dispute handling and monitoring.
4. QA and signed-off deployment plan.
5. Explicit feature flag and approval before real-money activation.
