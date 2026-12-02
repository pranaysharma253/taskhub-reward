-- Admin audit log draft for isolated preview review.
-- This file is intentionally NOT applied to any Neon database.
-- Apply only after reviewing the schema and authorization model on a disposable preview branch.

CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN (
    'task.created',
    'task.status_changed',
    'submission.approved',
    'submission.rejected'
  )),
  entity_type text NOT NULL CHECK (entity_type IN ('task', 'task_submission')),
  entity_id uuid NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_created
  ON public.admin_audit_log (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_actor_created
  ON public.admin_audit_log (actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_entity
  ON public.admin_audit_log (entity_type, entity_id, created_at DESC);

-- Enforce append-only behavior even if an application query is accidentally changed.
CREATE OR REPLACE FUNCTION public.prevent_admin_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'admin_audit_log is append-only';
END;
$$;

DROP TRIGGER IF EXISTS trg_admin_audit_no_update ON public.admin_audit_log;
CREATE TRIGGER trg_admin_audit_no_update
  BEFORE UPDATE OR DELETE ON public.admin_audit_log
  FOR EACH ROW EXECUTE FUNCTION public.prevent_admin_audit_mutation();

-- Restrict routine app role operations to inserts/selects. Review actual Neon roles
-- and grants before applying; do not assume a role name in this draft.
-- The trigger is a second guard, not a substitute for least-privilege grants.
