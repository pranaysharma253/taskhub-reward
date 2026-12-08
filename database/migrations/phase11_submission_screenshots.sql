-- Phase 11: proof screenshots for task submissions.
-- One screenshot per submission, stored privately in the database and served only to administrators.

CREATE TABLE IF NOT EXISTS public.submission_screenshots (
  submission_id uuid PRIMARY KEY REFERENCES public.task_submissions(id) ON DELETE CASCADE,
  content_type text NOT NULL CHECK (content_type IN ('image/jpeg','image/png','image/webp')),
  size_bytes integer NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 2097152),
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
