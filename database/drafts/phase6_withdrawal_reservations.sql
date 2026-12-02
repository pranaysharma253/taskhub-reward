-- Phase 6 withdrawal reservation/audit draft. NOT APPLIED.
-- This is supplementary workflow scaffolding; financial foundation already contains request records.
CREATE TABLE IF NOT EXISTS public.withdrawal_reservations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 withdrawal_id uuid NOT NULL REFERENCES public.withdrawal_requests(id) UNIQUE,
 user_id uuid NOT NULL REFERENCES neon_auth."user"(id),
 amount_paise bigint NOT NULL CHECK(amount_paise>0),
 status text NOT NULL CHECK(status IN ('reserved','released','settled')),
 idempotency_key text NOT NULL UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_withdrawal_reservations_user_status ON public.withdrawal_reservations(user_id,status);
-- Transaction implementation must lock user financial accounts, derive balance from posted
-- ledger entries, reserve atomically, and use compensating entries to release/settle.
