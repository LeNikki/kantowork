-- Job-linked conversations between an employer and a freelancer.
--
-- A conversation is scoped to one job post: the employer who owns the post and
-- one freelancer. The UNIQUE constraint makes "message about this job" open the
-- existing thread instead of creating a duplicate.
--
-- Existing databases: docker-entrypoint-initdb.d only runs on a fresh volume,
-- so apply this by hand once:
--   docker exec -i kantowork-db sh -c \
--     'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
--     < Backend/migrations/004_add_messages.sql

CREATE TABLE IF NOT EXISTS kantowork.conversations (
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    job_id          INTEGER NOT NULL
                    REFERENCES kantowork.job_posts(id) ON DELETE CASCADE,
    employer_id     INTEGER NOT NULL
                    REFERENCES kantowork.users(id) ON DELETE CASCADE,
    freelancer_id   INTEGER NOT NULL
                    REFERENCES kantowork.users(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Denormalized so the list can sort by activity without touching messages.
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT conversations_participants_differ
        CHECK (employer_id <> freelancer_id),
    CONSTRAINT conversations_job_pair_unique
        UNIQUE (job_id, employer_id, freelancer_id)
);

CREATE INDEX IF NOT EXISTS idx_conversations_employer
    ON kantowork.conversations (employer_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_freelancer
    ON kantowork.conversations (freelancer_id, last_message_at DESC);

CREATE TABLE IF NOT EXISTS kantowork.messages (
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id INTEGER NOT NULL
                    REFERENCES kantowork.conversations(id) ON DELETE CASCADE,
    sender_id       INTEGER NOT NULL
                    REFERENCES kantowork.users(id) ON DELETE CASCADE,
    body            TEXT NOT NULL
                    CHECK (char_length(body) BETWEEN 1 AND 4000),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- NULL means the recipient has not opened the thread yet.
    read_at         TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation
    ON kantowork.messages (conversation_id, created_at, id);
-- Unread badges only ever look for read_at IS NULL, so keep those rows out of
-- the index entirely.
CREATE INDEX IF NOT EXISTS idx_messages_unread
    ON kantowork.messages (conversation_id, sender_id)
    WHERE read_at IS NULL;
