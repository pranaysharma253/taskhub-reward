-- Phase 10: one-time referral milestone bonus (demo reward credits, non-cash).
-- A referrer earns a single bonus when 10 of their invited members have been rewarded.

ALTER TABLE public.reward_ledger DROP CONSTRAINT IF EXISTS reward_ledger_entry_type_check;

ALTER TABLE public.reward_ledger
  ADD CONSTRAINT reward_ledger_entry_type_check
  CHECK (entry_type IN ('task_reward','adjustment','reversal','referral_reward','referral_milestone'));

-- Idempotency: at most one milestone bonus per user.
CREATE UNIQUE INDEX IF NOT EXISTS uq_ledger_referral_milestone_per_user
  ON public.reward_ledger (user_id)
  WHERE entry_type = 'referral_milestone';
