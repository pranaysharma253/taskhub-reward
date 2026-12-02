-- Phase 2 draft: double-entry journal primitives. DRAFT ONLY; do not apply to live DB.
-- Prerequisite: financial_foundation.sql must be reviewed and applied first on the same isolated branch.
-- All monetary values are integer paise. Posting requires balanced debit/credit totals.

CREATE TABLE IF NOT EXISTS public.financial_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_code text NOT NULL UNIQUE,
  account_type text NOT NULL CHECK(account_type IN ('asset','liability','income','expense','equity')),
  owner_user_id uuid REFERENCES neon_auth."user"(id),
  campaign_id uuid REFERENCES public.campaign_budgets(id),
  currency char(3) NOT NULL DEFAULT 'INR' CHECK(currency='INR'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.financial_journals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type text NOT NULL,
  source_id uuid NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','posted','reversed')),
  description text NOT NULL DEFAULT '',
  posted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.financial_journal_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_id uuid NOT NULL REFERENCES public.financial_journals(id),
  account_id uuid NOT NULL REFERENCES public.financial_accounts(id),
  debit_paise bigint NOT NULL DEFAULT 0 CHECK(debit_paise >= 0),
  credit_paise bigint NOT NULL DEFAULT 0 CHECK(credit_paise >= 0),
  currency char(3) NOT NULL DEFAULT 'INR' CHECK(currency='INR'),
  memo text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((debit_paise > 0 AND credit_paise = 0) OR (credit_paise > 0 AND debit_paise = 0))
);

CREATE INDEX IF NOT EXISTS idx_journal_lines_journal ON public.financial_journal_lines(journal_id);
CREATE INDEX IF NOT EXISTS idx_journal_lines_account ON public.financial_journal_lines(account_id,created_at);

CREATE OR REPLACE FUNCTION public.assert_journal_balanced()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  journal_uuid uuid;
  journal_status text;
  total_debit bigint;
  total_credit bigint;
  line_count integer;
BEGIN
  -- The trigger is shared by the journal header and line tables. Resolve the
  -- parent journal correctly for each table (a line's own id is not its journal id).
  IF TG_TABLE_NAME = 'financial_journals' THEN
    journal_uuid := COALESCE(NEW.id, OLD.id);
  ELSE
    journal_uuid := COALESCE(NEW.journal_id, OLD.journal_id);
  END IF;

  SELECT status INTO journal_status
    FROM public.financial_journals WHERE id = journal_uuid;

  IF journal_status = 'posted' THEN
    SELECT COALESCE(SUM(debit_paise),0), COALESCE(SUM(credit_paise),0), COUNT(*)
      INTO total_debit,total_credit,line_count
      FROM public.financial_journal_lines WHERE journal_id = journal_uuid;
    IF line_count < 2 OR total_debit <> total_credit OR total_debit <= 0 THEN
      RAISE EXCEPTION 'Journal % is not balanced', journal_uuid;
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS financial_journal_balance_check ON public.financial_journals;
CREATE CONSTRAINT TRIGGER financial_journal_balance_check
AFTER INSERT OR UPDATE ON public.financial_journals
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION public.assert_journal_balanced();

DROP TRIGGER IF EXISTS financial_journal_lines_balance_check ON public.financial_journal_lines;
CREATE CONSTRAINT TRIGGER financial_journal_lines_balance_check
AFTER INSERT OR UPDATE OR DELETE ON public.financial_journal_lines
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION public.assert_journal_balanced();


-- Posted journals are immutable. Corrections must be represented by a new
-- compensating/reversal journal, never by editing posted header or line rows.
CREATE OR REPLACE FUNCTION public.prevent_posted_journal_mutation()
RETURNS trigger LANGUAGE plpgsql AS $guard$
DECLARE
  target_status text;
BEGIN
  IF TG_TABLE_NAME = 'financial_journals' THEN
    IF TG_OP = 'DELETE' THEN
      IF OLD.status IN ('posted','reversed') THEN
        RAISE EXCEPTION 'Posted or reversed journals are immutable';
      END IF;
      RETURN OLD;
    END IF;

    IF OLD.status IN ('posted','reversed') THEN
      RAISE EXCEPTION 'Posted or reversed journals are immutable';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    SELECT status INTO target_status
      FROM public.financial_journals WHERE id = NEW.journal_id FOR UPDATE;
    IF target_status IN ('posted','reversed') THEN
      RAISE EXCEPTION 'Cannot add lines to a posted or reversed journal';
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.journal_id <> OLD.journal_id THEN
      RAISE EXCEPTION 'Journal lines cannot be reassigned; delete and recreate while the journal is draft';
    END IF;
    SELECT status INTO target_status
      FROM public.financial_journals WHERE id = OLD.journal_id FOR UPDATE;
    IF target_status IN ('posted','reversed') THEN
      RAISE EXCEPTION 'Cannot modify lines in a posted or reversed journal';
    END IF;
    RETURN NEW;
  ELSE
    SELECT status INTO target_status
      FROM public.financial_journals WHERE id = OLD.journal_id FOR UPDATE;
    IF target_status IN ('posted','reversed') THEN
      RAISE EXCEPTION 'Cannot delete lines from a posted or reversed journal';
    END IF;
    RETURN OLD;
  END IF;
END;
$guard$;

DROP TRIGGER IF EXISTS financial_journal_immutable ON public.financial_journals;
CREATE TRIGGER financial_journal_immutable
BEFORE UPDATE OR DELETE ON public.financial_journals
FOR EACH ROW EXECUTE FUNCTION public.prevent_posted_journal_mutation();

DROP TRIGGER IF EXISTS financial_journal_lines_immutable ON public.financial_journal_lines;
CREATE TRIGGER financial_journal_lines_immutable
BEFORE INSERT OR UPDATE OR DELETE ON public.financial_journal_lines
FOR EACH ROW EXECUTE FUNCTION public.prevent_posted_journal_mutation();

-- Draft-only access model: the application must enforce authorization, atomic posting,
-- and lock the journal against line mutations once posted. No RLS policies are
-- included until reviewed against the project's server-side auth model.
