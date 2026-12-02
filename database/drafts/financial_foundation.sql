-- DRAFT ONLY: financial foundation for a future compliant, advertiser-funded rewards model.
-- Not applied to production. Do not enable real-money processing without legal/provider/security sign-off.
-- Uses integer paise. Does not alter existing simulated reward tables.

CREATE TABLE IF NOT EXISTS public.financial_feature_flags (
  key text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES neon_auth."user"(id)
);
INSERT INTO public.financial_feature_flags(key, enabled)
VALUES ('real_money_enabled', false)
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.campaign_budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  advertiser_reference text NOT NULL,
  campaign_name text NOT NULL,
  currency char(3) NOT NULL DEFAULT 'INR' CHECK(currency='INR'),
  budget_paise bigint NOT NULL CHECK(budget_paise > 0),
  status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending_funding','funded','active','paused','closed','disputed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.funding_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaign_budgets(id),
  provider text,
  provider_reference text,
  idempotency_key text NOT NULL UNIQUE,
  amount_paise bigint NOT NULL CHECK(amount_paise > 0),
  status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','failed','reversed','disputed')),
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(provider, provider_reference)
);

CREATE TABLE IF NOT EXISTS public.financial_ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_kind text NOT NULL CHECK(account_kind IN ('campaign','user','platform','payout_clearing')),
  account_reference uuid,
  entry_kind text NOT NULL CHECK(entry_kind IN ('funding','reward','reservation','release','payout','reversal','adjustment')),
  amount_paise bigint NOT NULL CHECK(amount_paise <> 0),
  currency char(3) NOT NULL DEFAULT 'INR' CHECK(currency='INR'),
  source_type text NOT NULL,
  source_id uuid NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.withdrawal_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id),
  amount_paise bigint NOT NULL CHECK(amount_paise > 0),
  status text NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','review','approved','processing','paid','rejected','cancelled','failed','reversed','disputed')),
  provider text,
  provider_reference text,
  idempotency_key text NOT NULL UNIQUE,
  reviewed_by uuid REFERENCES neon_auth."user"(id),
  reviewed_at timestamptz,
  review_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(provider, provider_reference)
);

CREATE TABLE IF NOT EXISTS public.financial_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES neon_auth."user"(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_funding_campaign_status ON public.funding_records(campaign_id,status);
CREATE INDEX IF NOT EXISTS idx_financial_ledger_account ON public.financial_ledger_entries(account_kind,account_reference,created_at);
CREATE INDEX IF NOT EXISTS idx_withdrawal_user_status ON public.withdrawal_requests(user_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON public.financial_audit_events(entity_type,entity_id,created_at);
