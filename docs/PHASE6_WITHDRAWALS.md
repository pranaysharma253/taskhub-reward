# Phase 6 — Withdrawal workflow foundation

Pure workflow validation and a draft reservation table only. No payout provider is integrated.

- Withdrawal amount validation in integer paise with configurable minimum/maximum defaults.
- Reject requests that exceed derived available balance.
- State transition allowlist: requested/review/approved/processing/paid with terminal and dispute/reversal branches.
- Supplementary reservation schema enforces one reservation record per withdrawal and a unique idempotency key.
- Actual available balance must be derived from approved ledger semantics; client-provided balance is never trusted.

## Activation requirements
Implement atomic DB transactions and account row locking; ledger reservation/release/settlement postings; admin authorization; verified provider callbacks; reconciliation; rate limits; audit logging; and India-specific legal, tax, KYC and provider review. Draft SQL is not applied and payouts remain disabled.