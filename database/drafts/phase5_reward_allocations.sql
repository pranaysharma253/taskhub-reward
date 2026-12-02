-- Phase 5 draft reservation table; NOT APPLIED to production.
-- Reservations are planning holds, not payouts or proof of funding.
CREATE TABLE IF NOT EXISTS public.reward_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaign_budgets(id),
  task_id uuid REFERENCES public.tasks(id),
  allocation_key text NOT NULL UNIQUE,
  reward_per_completion_paise bigint NOT NULL CHECK(reward_per_completion_paise > 0),
  completion_limit integer NOT NULL CHECK(completion_limit > 0),
  reserved_total_paise bigint NOT NULL CHECK(reserved_total_paise > 0),
  status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','reserved','released','cancelled')),
  created_by uuid REFERENCES neon_auth."user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK(reserved_total_paise = reward_per_completion_paise * completion_limit)
);
CREATE INDEX IF NOT EXISTS idx_reward_alloc_campaign_status ON public.reward_allocations(campaign_id,status);
CREATE INDEX IF NOT EXISTS idx_reward_alloc_task ON public.reward_allocations(task_id);
-- Application must lock campaign row and recompute sum of active reservations within
-- a transaction before reserving; unique allocation_key prevents duplicate requests.
