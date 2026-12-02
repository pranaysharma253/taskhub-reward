# Admin member directory — implementation notes

## Included in the prototype

- Admin-only, read-only member directory with bounded search and a maximum of 100 rows per request.
- Member identity summary from Neon Auth and the app-owned profile table.
- Submission totals and approved-submission totals.
- Per-member activity detail: pending/approved/rejected submission counts, the latest 100 submissions, and the latest 100 simulated reward-ledger entries.
- Evidence URLs are displayed as links only; this interface does not fetch or proxy external evidence.
- The simulated ledger is explicitly labelled as prototype data, not withdrawable cash.

## Security boundaries

- Both API routes call the server-side `requireAdmin()` guard before querying member data.
- User IDs are UUID-validated before detail queries.
- Search input is length-limited and SQL values are parameterized by the Postgres client.
- The interface does not expose password/authentication secrets, session tokens, or provider records.
- No account suspension, deletion, role mutation, or bulk export is provided. Neon Auth owns identity lifecycle; these actions require a separately designed and tested administrative workflow.
- No production data was queried as part of this source implementation.

## Audit log follow-on

The append-only audit log for task creation/status changes and submission decisions is now implemented in `docs/ADMIN_AUDIT_LOG.md`. Its SQL remains a draft and has not been applied.

## Remaining work

- Add an append-only admin audit log with actor, action, target, timestamp, request correlation ID, and minimal structured metadata.
- Add audit writes to every admin mutation (task create/status changes and submission decisions) in the same database transaction as the mutation.
- Create and review the audit schema migration, then apply it only to an isolated preview branch after explicit approval.
- Add automated route-level authorization and integration tests, including non-admin denial and pagination/search cases.
- Decide on account lifecycle controls only after confirming the supported Neon Auth administrative APIs and the required privacy/retention policy.
