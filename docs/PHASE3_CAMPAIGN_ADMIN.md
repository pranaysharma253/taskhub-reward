# Phase 3 — Campaign management groundwork

**Status: code groundwork only; database draft remains unapplied and payments disabled.**

## Scope
- Introduce pure server-side input validation for campaign drafts.
- Convert currency to integer paise before persistence.
- Keep advertiser reference as a controlled internal identifier; do not collect customer deposits.
- Campaign records must remain draft until reviewed and advertiser funding is independently verified.

## Guardrails for the future API/UI
1. Admin authorization must be verified server-side on every request.
2. No client-supplied status transition may activate a campaign.
3. Funding confirmation must be verified from provider-side evidence/webhook signatures, never from client input.
4. Require idempotency for funding and budget changes.
5. Store monetary values in paise; never derive financial balances from client UI.
6. Use transaction locks and append-only accounting journals for budget reservation and reward allocation.
7. No payout, deposit, fixed-return, package-purchase, or referral-funded flow is implemented.
8. The financial schema in `database/drafts/` must be reviewed and tested against an isolated Neon branch before application.

## Validation module
`src/lib/financial/campaign-validation.ts` provides a pure validator and rupee-to-paise conversion for future campaign creation. It does not access the database or perform payment actions.

## Next work
Implement a feature-flagged admin campaign UI/API after isolated-schema migration testing and a CI validation harness are available. Production DB migration and live payments remain explicitly disabled.
