# Phase 7 — Validation & Security Gate

## Status
Audit notes and safety checklist. No claim of automated build or runtime testing is made from GitHub API-only commits.

## Findings from source inspection
- Campaign draft API is disabled unless CAMPAIGN_DRAFT_API_ENABLED=true and requires admin authorization.
- Financial tables and allocation/withdrawal reservation schema remain drafts, not applied.
- The withdrawal validation module accepts an available-balance argument for pure validation; server implementations must not trust client-supplied balance values.
- No live payout or funding provider is enabled in this phase.

## Required security/integration tests before activation
1. Authentication and admin-role enforcement on every mutation route.
2. Balance derivation from ledger only, never from request/client data.
3. Transactional account locking and concurrent request tests.
4. Idempotency tests for duplicate submissions, approvals, payout webhooks and retries.
5. Journal balance invariants and compensation/reversal tests.
6. Webhook signature verification and replay protection.
7. Abuse/rate-limit, input validation, privacy, audit log and reconciliation tests.
8. Schema review and deployment rehearsal on an isolated Neon branch.
9. India legal, tax, consumer protection, KYC, AML and payment-provider review.

## Safe defaults
- Real-money processing disabled.
- Do not enable campaign APIs or apply draft SQL to production.
- Treat any provider status as untrusted until signature and reconciliation checks pass.
