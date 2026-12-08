-- TaskHub application schema for Neon Postgres.
-- Neon Auth owns identity records in neon_auth; app tables reference neon_auth."user"(id).
-- Do not modify the managed neon_auth schema. Mirrors the live database (roles: user/admin).

CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id uuid PRIMARY KEY REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  referral_code text UNIQUE,
  referred_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'General',
  reward_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (reward_amount >= 0),
  estimated_minutes integer NOT NULL DEFAULT 5 CHECK (estimated_minutes > 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','paused','archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.tasks(id) ,
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  evidence_url text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES neon_auth."user"(id),
  review_note text,
  UNIQUE(task_id,user_id)
);

-- Append-only reward ledger. Balances are derived from ledger entries.
CREATE TABLE IF NOT EXISTS public.reward_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  entry_type text NOT NULL CONSTRAINT reward_ledger_entry_type_check CHECK (entry_type IN ('task_reward','adjustment','reversal','referral_reward','referral_milestone')),
  amount numeric(12,2) NOT NULL CHECK (amount <> 0),
  source_submission_id uuid REFERENCES public.task_submissions(id) ,
  source_referred_user_id uuid REFERENCES neon_auth."user"(id) ON DELETE SET NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(source_submission_id,entry_type)
);

CREATE INDEX IF NOT EXISTS idx_tasks_status_created ON public.tasks(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_user_status ON public.task_submissions(user_id,status,submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_user_created ON public.reward_ledger(user_id,created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_ledger_referral_per_invitee ON public.reward_ledger(source_referred_user_id) WHERE entry_type = 'referral_reward';
CREATE INDEX IF NOT EXISTS idx_profiles_referred_by ON public.user_profiles(referred_by);
CREATE UNIQUE INDEX IF NOT EXISTS uq_ledger_referral_milestone_per_user ON public.reward_ledger(user_id) WHERE entry_type = 'referral_milestone';


-- Append-only administrator activity history used by the admin workspace.
CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES neon_auth."user"(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_log_created_at
  ON public.admin_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_action_created
  ON public.admin_audit_log(action, created_at DESC);


-- Idempotent, auditable grants of non-cash demo credits by administrators.
CREATE TABLE IF NOT EXISTS public.demo_credit_grants (
  request_id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  admin_user_id uuid NOT NULL REFERENCES neon_auth."user"(id),
  amount numeric(12,2) NOT NULL CHECK (amount > 0 AND amount <= 5000),
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_demo_credit_grants_user_created
  ON public.demo_credit_grants(user_id, created_at DESC);


-- Proof screenshots for task submissions (served to administrators only).
CREATE TABLE IF NOT EXISTS public.submission_screenshots (
  submission_id uuid PRIMARY KEY REFERENCES public.task_submissions(id) ON DELETE CASCADE,
  content_type text NOT NULL CHECK (content_type IN ('image/jpeg','image/png','image/webp')),
  size_bytes integer NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 2097152),
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
