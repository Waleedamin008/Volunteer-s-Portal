ALTER TABLE public.applications
    ALTER COLUMN team_id DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS answers JSONB NOT NULL DEFAULT '{}'::jsonb;

NOTIFY pgrst, 'reload schema';
