# Phase 8 — Testing, Security Review & Deployment Readiness

## Scope and safe boundaries

Phase 8 verifies the existing implementation and closes defects that can be fixed without production data access. Financial SQL under `database/drafts/` remains draft-only. No migration is applied, no Neon production data is changed, no deployment is triggered manually, and no real-money feature or payout provider is enabled.

The current task reward ledger (`public.reward_ledger`) is explicitly simulated and separate from the proposed advertiser-funded financial ledger. Do not treat simulated task rewards as withdrawable cash or merge the two ledgers without a separately reviewed migration and legal/provider sign-off.

## Audit findings

1. The shared journal-balance trigger used `NEW.id` / `OLD.id` for both journal headers and journal lines. On line events this resolved the line UUID, not its parent journal UUID, so the intended balance assertion could silently inspect the wrong journal. The draft trigger now resolves `journal_id` for line-table events.
2. Campaign INR-to-paise conversion used `toFixed(2)`, which can round inputs with excess decimal places and can fail for very large finite numbers. Conversion now rejects values outside the ₹1 crore campaign limit and rejects values with more than two decimal places while tolerating normal IEEE-754 representation noise (for example ₹0.29).
3. Existing API review confirms task submission requires an authenticated user, task ID validation, normalized HTTPS evidence URLs and relies on a database uniqueness constraint for duplicate submissions. JSON payloads are now checked as objects before property access, preventing null/array payloads from becoming unhandled server errors. Admin review requires admin authorization, disallows self-review in the atomic UPDATE predicate (closing the pre-check/update race), and updates the pending row inside a transaction. The approval reward insertion is still the simulated ledger only.
4. The double-entry SQL draft now prevents updates/deletes of posted or reversed journal headers and blocks line insert/update/delete against posted journals. Line mutations lock the parent journal row, serializing them against a concurrent posting transaction. This remains draft SQL and has not been applied or integration-tested against Neon.

## Remaining release blockers

- Exercise the posted-journal immutability and row-locking triggers with real concurrent transactions on an isolated Neon branch; add a reviewed posting function/transaction contract.
- Add database-level idempotency and atomic balance reservation for withdrawal requests before any withdrawal API is enabled.
- Reconcile campaign budget, confirmed advertiser funding, active allocations and journal balances transactionally.
- Add concurrent-request, duplicate-key, rollback, replay, webhook-signature and reconciliation integration tests against an isolated Neon branch.
- Review RLS/privileges and server-only access to financial tables; do not rely only on route-level checks.
- Complete India-specific legal, tax, consumer-protection, KYC/AML and payment-provider review before any real-money activation.

## Verification

The repository CI pipeline is the verification authority for each pushed commit. Unit tests cover campaign conversion, allocation budget boundaries, withdrawal validation/state transitions, JSON-object guards and HTTPS evidence URL normalization. The request-validation and admin self-review hardening changes have passing GitHub Actions runs. The latest SQL draft trigger change is still undergoing CI; CI does not execute draft SQL against Postgres. A green CI run does not constitute production database, payout-provider, legal or regulatory approval.
