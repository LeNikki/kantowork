-- Applications, private attachments, and per-user notifications.
--
-- Applications are one per (job, freelancer): the UNIQUE constraint is what
-- prevents a freelancer from applying to the same post twice, even if two
-- requests race. Attachments live on disk outside public/ and are only served
-- through an authenticated download endpoint.
--
-- Existing databases: docker-entrypoint-initdb.d only runs on a fresh volume,
-- so apply this by hand once:
--   docker exec -i kantowork-db sh -c \
--     'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
--     < Backend/migrations/005_add_applications_and_notifications.sql

CREATE TABLE IF NOT EXISTS kantowork.applications (
    id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    job_id        INTEGER NOT NULL
                  REFERENCES kantowork.job_posts(id) ON DELETE CASCADE,
    freelancer_id INTEGER NOT NULL
                  REFERENCES kantowork.users(id) ON DELETE CASCADE,
    cover_letter  TEXT NOT NULL
                  CHECK (char_length(cover_letter) BETWEEN 20 AND 5000),
    status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'reviewing', 'shortlisted',
                                    'approved', 'rejected')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT applications_one_per_job
        UNIQUE (job_id, freelancer_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_job
    ON kantowork.applications (job_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_freelancer
    ON kantowork.applications (freelancer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS kantowork.application_attachments (
    id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    application_id INTEGER NOT NULL
                   REFERENCES kantowork.applications(id) ON DELETE CASCADE,
    -- Shown to the user; never used to build a filesystem path.
    original_name  VARCHAR(255) NOT NULL,
    -- Server-generated basename inside Backend/uploads/applications.
    stored_name    VARCHAR(255) NOT NULL UNIQUE,
    mime_type      VARCHAR(120) NOT NULL,
    -- 15 MB = 15728640 bytes. The CHECK is the last line of defence after
    -- multer and the service-level validation.
    size_bytes     INTEGER NOT NULL
                   CHECK (size_bytes > 0 AND size_bytes <= 15728640),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_application_attachments_application
    ON kantowork.application_attachments (application_id);

CREATE TABLE IF NOT EXISTS kantowork.notifications (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     INTEGER NOT NULL
                REFERENCES kantowork.users(id) ON DELETE CASCADE,
    type        VARCHAR(40) NOT NULL
                CHECK (type IN ('message', 'application', 'application_status')),
    title       VARCHAR(160) NOT NULL,
    body        TEXT NOT NULL DEFAULT '',
    -- Frontend path, e.g. /messages?conversation=12. Stored so the click
    -- target survives refreshes and sign-ins.
    link        VARCHAR(255) NOT NULL,
    entity_type VARCHAR(30),
    entity_id   INTEGER,
    read_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created
    ON kantowork.notifications (user_id, created_at DESC);
-- Unread counts only look at read_at IS NULL; keep the rest out of the index.
CREATE INDEX IF NOT EXISTS idx_notifications_unread
    ON kantowork.notifications (user_id)
    WHERE read_at IS NULL;
