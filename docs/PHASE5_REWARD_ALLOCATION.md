# Phase 5 — Reward allocation groundwork

This phase provides pure allocation validation and a draft reservation table. It does not post ledger entries, pay users, or enable live reward allocation.

## Rules
- Campaign must be funded or active before an allocation can be validated.
- Values are integer paise (BigInt).
- Completion count is bounded and integer-only.
- Allocation total is computed as reward per completion multiplied by completion limit.
- The validator rejects totals exceeding the remaining budget.
- Database reservation must lock campaign budget, recompute reservations in the transaction, and use an idempotency key.

## Release gate
The SQL is draft-only and not applied. Do not use this for real-money rewards until schema, campaign funding verification, DB transaction implementation, ledger posting, fraud controls, and India-specific legal/provider review are complete.