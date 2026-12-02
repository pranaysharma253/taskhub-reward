# Implementation Roadmap

## M0 — Blueprint
- [x] Architecture, scope and safety gates
- [x] Page inventory and workflows
- [x] Data entities and ledger invariants
- [ ] Confirm branding and compliant business model

## M1 — UX foundation
- [x] Design system and typography (initial styling)
- [x] Responsive navigation and layouts (dashboard shell)
- [ ] Public landing/info pages
- [x] Login/register UI

## M2 — Auth/profile
- [x] Neon Managed Auth provisioned (Better Auth, email/password)
- [x] Neon Auth client, server instance and API route
- [x] Profile page reads authenticated session
- [x] Login-required middleware for profile/admin routes
- [x] Server-side member/admin role helper
- [ ] Live signup/login smoke test and production environment configuration
- [ ] Profile editing and verified admin bootstrap

## M3 — Tasks
- [x] Neon PostgreSQL task catalogue with sample active tasks
- [x] Authenticated task listing API
- [x] Member task submission endpoint with duplicate prevention
- [x] Optional HTTPS evidence-link input and submission feedback
- [x] Admin task creation and status management API/UI
- [x] Admin submission review queue
- [x] Atomic simulated reward ledger entry on approval
- [ ] Evidence file upload/storage and server-enforced task timing
- [x] Member submission history and simulated ledger balance page
- [ ] Automated API/integration tests

## M4 — Admin
- [x] Role-based server authorization for task management and review
- [x] Task create/publish/pause/archive controls
- [x] Submission approval/rejection
- [x] Admin read-only member directory, bounded search and per-member submission/ledger history
- [x] Append-only admin audit log schema, API and transactional task/submission instrumentation
- [x] Apply and structurally verify audit schema on isolated `taskhub-preview` branch
- [ ] Authenticated admin mutation smoke tests with synthetic preview accounts
- [ ] Audited account lifecycle controls (suspension/deletion/role changes)

## M5 — Wallet simulation/referrals
- [x] Initial simulated reward ledger schema
- [x] Idempotent simulated task reward ledger posting on approval
- [ ] Member transaction history and balance view
- [ ] Referral tracking/eligibility
- [ ] Additional fraud safeguards

## M6 — Supporting features
- [ ] Notifications
- [ ] Help/support
- [ ] Terms, rules, FAQ and privacy drafts

## M7 — QA
- [ ] Unit/integration tests
- [ ] Authorization/access tests
- [ ] Responsive testing
- [ ] Accessibility review
- [ ] Security/dependency audit

## M8 — Prototype deployment
- [ ] Vercel deployment
- [ ] Configure DATABASE_URL and Neon Auth environment variables
- [ ] Smoke tests on deployed app

## M9 — Production readiness
- [ ] Legal/financial review
- [ ] Payment provider approval
- [ ] Privacy/data review
- [ ] Go/no-go for real-money features
