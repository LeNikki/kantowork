-- Add "ongoing" job post status (used when a freelancer is hired/approved).
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'kantowork'
      AND rel.relname = 'job_posts'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) LIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE kantowork.job_posts DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE kantowork.job_posts
  ADD CONSTRAINT job_posts_status_check
  CHECK (status IN ('active', 'hiring', 'ongoing', 'closed', 'expired'));

-- Backfill: jobs that already have an approved hire should appear as ongoing.
UPDATE kantowork.job_posts j
SET status = 'ongoing'
WHERE j.status IN ('active', 'hiring')
  AND EXISTS (
    SELECT 1 FROM kantowork.applications a
    WHERE a.job_id = j.id AND a.status = 'approved'
  );
