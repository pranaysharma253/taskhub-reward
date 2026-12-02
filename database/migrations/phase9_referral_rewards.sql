-- Phase 9: referral rewards (demo reward credits, non-cash).
-- A referrer earns one reward per invited user, posted when that user's first task submission is approved.

ALTER TABLE public.reward_ledger
  ADD COLUMN IF NOT EXISTS source_referred_user_id uuid REFERENCES neon_auth."user"(id) ON DELETE SET NULL;

ALTER TABLE public.reward_ledger DROP CONSTRAINT IF EXISTS reward_ledger_entry_type_check;

ALTER TABLE public.reward_ledger
  ADD CONSTRAINT reward_ledger_entry_type_check
  CHECK (entry_type IN ('task_reward','adjustment','reversal','referral_reward'));

-- Idempotency: at most one referral reward per invited user.
CREATE UNIQUE INDEX IF NOT EXISTS uq_ledger_referral_per_invitee
  ON public.reward_ledger (source_referred_user_id)
  WHERE entry_type = 'referral_reward';

CREATE INDEX IF NOT EXISTS idx_profiles_referred_by ON public.user_profiles (referred_by);
