# Phase 4 — Campaign draft admin

- Admin-only campaign list/create endpoints under `/api/admin/campaigns`.
- Admin UI section integrated into `/admin`.
- Draft creation stores integer paise, campaign name, and internal advertiser reference.
- `CAMPAIGN_DRAFT_API_ENABLED` defaults off. Set it to `true` only in an isolated test environment after reviewed draft schema application.
- API does not allow activation, funding confirmation, payment capture, user deposits, or payouts.
- When schema is missing or database access fails, API responds with a service error and does not report creation success.
- This work was committed through GitHub; no local build/test execution was available for this batch.
