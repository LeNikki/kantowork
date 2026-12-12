-- Gig workflow status for approved applications.
-- Freelancer can move: not_started -> ongoing -> for_review.
-- Employer can mark: done (moves to billables).

ALTER TABLE kantowork.applications
    ADD COLUMN IF NOT EXISTS gig_status VARCHAR(20)
        CHECK (gig_status IN ('not_started', 'ongoing', 'for_review', 'done'));

-- Backfill approved applications so they appear as active gigs.
UPDATE kantowork.applications
   SET gig_status = 'not_started'
 WHERE status = 'approved' AND gig_status IS NULL;
