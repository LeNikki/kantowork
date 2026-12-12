-- Social login (Google).
--
-- Existing databases: docker-entrypoint-initdb.d only runs on a fresh volume,
-- so apply this by hand once:
--   docker exec -i kantowork-db sh -c \
--     'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
--     < Backend/migrations/006_add_social_login_to_users.sql

-- Social-only accounts have no password.
ALTER TABLE kantowork.users
    ALTER COLUMN password_hash DROP NOT NULL;

-- Provider subject identifier (the stable "sub" claim). One account per
-- Google identity; NULL means Google was never linked.
ALTER TABLE kantowork.users
    ADD COLUMN IF NOT EXISTS google_id VARCHAR(255),
    ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(20) NOT NULL DEFAULT 'local';

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id
    ON kantowork.users (google_id)
    WHERE google_id IS NOT NULL;
