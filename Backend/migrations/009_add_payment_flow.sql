-- Payment / billables flow.

ALTER TABLE kantowork.freelancer_profiles
    ADD COLUMN IF NOT EXISTS gcash_number VARCHAR(32) NOT NULL DEFAULT '';

ALTER TABLE kantowork.applications
    ADD COLUMN IF NOT EXISTS payment_reference TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS payment_proof_path TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS payment_proof_name TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS payment_submitted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS payment_received_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- Extend gig_status to include payment_submitted and completed (archived).
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'kantowork'
      AND rel.relname = 'applications'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) LIKE '%gig_status%'
  LOOP
    EXECUTE format('ALTER TABLE kantowork.applications DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE kantowork.applications
  ADD CONSTRAINT applications_gig_status_check
  CHECK (gig_status IN ('not_started', 'ongoing', 'for_review', 'done', 'payment_submitted', 'completed'));

-- Chronological stage history for each billable job.
CREATE TABLE IF NOT EXISTS kantowork.application_events (
    id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    application_id INTEGER NOT NULL
                   REFERENCES kantowork.applications(id) ON DELETE CASCADE,
    stage         VARCHAR(40) NOT NULL,
    reference     TEXT NOT NULL DEFAULT '',
    proof_name    TEXT NOT NULL DEFAULT '',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_application_events_app
    ON kantowork.application_events (application_id, created_at);
