# TaskHub Rewards Platform — Product Blueprint

Status: Planning/prototype. Real-money deposits, paid unlocks and payout functions are disabled pending legal, financial and payment-provider review.

## Vision
Responsive task-and-reward portal with public site, authenticated dashboard, tasks, profile, referral tracking, simulated ledger-based wallet, and admin workspace.

## Architecture
- Public: landing, overview, rules, FAQs, login, registration, legal/support.
- User app: dashboard, tasks, detail/submission, history, simulated wallet, referrals, profile, notifications.
- Admin: users, task CRUD, submissions, referrals, ledger audit, reporting, settings, audit logs.
- Backend: authenticated API, role checks, database, task/reward logic, audit trail.

## Stack
Next.js App Router + TypeScript; Tailwind CSS + shadcn/ui; Supabase PostgreSQL/Auth/SSR; Vercel prototype hosting; GitHub.

## Safety gates
- Simulated balances and transactions only for prototype.
- No real deposit or paid unlock of ₹4,200 / ₹7,200 until legal review and provider approval.
- Avoid recruitment/deposit-funded rewards, misleading guaranteed-earning claims, fake traffic/watch-hours or invalid engagement tasks.
- Referral rewards eligibility-based and transparent, not pyramid recruitment.
- Append-only ledger; balance derived rather than edited.
- Admin actions audited; secrets never committed.

## Roles
Guest: public/auth pages. User: only own records. Admin: permissioned, audited operations.

## Pages
Public: /, /about, /how-it-works, /rules, /faq, /terms, /privacy, /login, /register.
User: /app/dashboard, /app/tasks, /app/tasks/[id], /app/submissions, /app/wallet, /app/referrals, /app/profile, /app/notifications.
Admin: /admin, /admin/users, /admin/tasks, /admin/submissions, /admin/ledger, /admin/referrals, /admin/reports, /admin/settings, /admin/audit-log.

## Workflows
1. Registration with unique public user ID, password, optional referral code.
2. Secure login, sessions, logout and password recovery.
3. Task discovery, instructions, timer, submission and review.
4. Prototype reward credited once after verified completion, idempotently.
5. Referral tracking with transparent eligibility.
6. Simulated transaction request screens and wallet ledger.
7. Admin task publishing, review and auditing.
8. Support/dispute handling and notifications.

## Database entities
- profiles: auth user id, public user ID, name/contact, role/status, referral code, referred-by, timestamps.
- tasks: title, description, prototype reward, type, duration, status, limits, creator.
- task_submissions: task/user, start/submitted times, evidence metadata, status, reviewer, review note.
- wallet_ledger: user, direction, amount, source, reference, idempotency key, status, timestamp (append-only).
- transaction_requests: simulated deposit/withdraw request, amount, reference placeholder, status, timestamps.
- referrals: referrer/referred user, eligibility status, bonus ledger reference.
- notifications: user, message, read status.
- audit_logs: actor, action, target, metadata, timestamp.

## Ledger invariants
No direct balance mutation; immutable idempotent entries; server-side validation; RLS; pending requests not spendable; clear units and terms; reconciliation/disputes designed before production.

## Task types
Sponsor-authorized informational visits, content/video, surveys, proof-upload tasks. Avoid artificial traffic or engagement. Enforce limits server-side; manual or legitimate provider verification.

## Security checklist
Secure auth/password hashing; server-side role checks; RLS; secrets in env; session protections; rate limiting; prevent duplicate rewards/races; validation and upload restrictions; audit; backup/privacy/retention; dependency review.

## UX direction
Premium dark-first navy/ink base with restrained teal accent; mobile-first; desktop sidebar and mobile navigation; accessible contrast; loading/error/empty states; no deceptive urgency or guaranteed-return messaging.

## Prototype completion
Deployed public/user/admin shells; auth and role checks; task submissions and review; simulated ledger; transparent referral tracking; responsive and security tests; documentation.

## Local development
See README. Keep local environment secrets untracked.