# Admin audit log — phase implementation

## Recorded actions

The current admin API writes an audit event in the same Postgres transaction as each supported mutation:

- `task.created`
- `task.status_changed`
- `submission.approved`
- `submission.rejected`

Each event records the authenticated admin user ID, action, entity type and ID, timestamp, and small structured metadata. Submission review events are committed atomically with the review decision and (for approvals) the simulated reward-ledger insertion. If the audit insert fails, the entire mutation transaction rolls back.

## Read access

`GET /api/admin/audit-log` requires the server-side admin guard, validates the optional action filter, and bounds page size to 100. The admin dashboard displays actor, action, timestamp, target record and metadata.

## Schema and deployment gate

- Source draft: `database/drafts/admin_audit_log.sql`.
- Applied and structurally verified on isolated Neon branch `taskhub-preview` (branch ID `br-late-haze-bieanzpf`) in project `rapid-darkness-51857614`, database `neondb`.
- Verified: table and four indexes (including primary key), action/entity/metadata checks, foreign key to `neon_auth.user`, and one UPDATE/DELETE rejection trigger.
- A synthetic temporary-table probe confirmed the append-only trigger function rejects UPDATE. The audit table itself remains empty; no user or audit records were inserted.
- Production/default branch was not targeted or modified. The preview branch is a copy-on-write clone of its parent, so it is isolated for writes but is not an empty database.
- The preview app's admin mutations can now proceed past the missing-table gate, subject to successful deployed-app smoke tests and database role permissions.

## Known limits and next checks

- Only the four actions above are instrumented. Campaign actions are disabled by default and are not recorded.
- Account suspension, deletion, and role changes are not implemented.
- Review actual Neon role grants and trigger ownership before broader testing; the trigger is defense in depth, not a replacement for least-privilege grants.
- Add route-level tests for admin denial, audit insert rollback, and concurrent task/submission mutations.
- Run authenticated admin mutation smoke tests using dedicated synthetic preview accounts only. Do not use existing user accounts or production data.
