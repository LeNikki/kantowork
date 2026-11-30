-- Freelancer profiles and persistent job posts.
--
-- Existing databases: docker-entrypoint-initdb.d only runs on a fresh volume,
-- so apply this by hand once:
--   docker exec -i kantowork-db sh -c \
--     'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
--     < Backend/migrations/003_add_freelancer_profiles_and_jobs.sql

CREATE TABLE IF NOT EXISTS kantowork.freelancer_profiles (
    user_id          INTEGER PRIMARY KEY
                     REFERENCES kantowork.users(id) ON DELETE CASCADE,
    headline         VARCHAR(120) NOT NULL DEFAULT '',
    bio              TEXT NOT NULL DEFAULT '',
    skills           TEXT[] NOT NULL DEFAULT '{}',
    hourly_rate      VARCHAR(50) NOT NULL DEFAULT '',
    location         VARCHAR(120) NOT NULL DEFAULT '',
    availability     VARCHAR(30) NOT NULL DEFAULT '',
    experience_years INTEGER NOT NULL DEFAULT 0,
    portfolio_url    VARCHAR(255) NOT NULL DEFAULT '',
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS kantowork.job_posts (
    id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    employer_id  INTEGER REFERENCES kantowork.users(id) ON DELETE CASCADE,
    title        VARCHAR(120) NOT NULL,
    description  TEXT NOT NULL,
    category     VARCHAR(80) NOT NULL,
    budget       VARCHAR(80) NOT NULL,
    location     VARCHAR(120) NOT NULL,
    arrangement  VARCHAR(20) NOT NULL CHECK (arrangement IN ('Remote', 'On-site')),
    status       VARCHAR(20) NOT NULL DEFAULT 'active'
                 CHECK (status IN ('active', 'hiring', 'closed', 'expired')),
    applicants   INTEGER NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expired_at   TIMESTAMPTZ 
);

CREATE INDEX IF NOT EXISTS idx_job_posts_created_at
    ON kantowork.job_posts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_posts_category
    ON kantowork.job_posts (category);
CREATE INDEX IF NOT EXISTS idx_job_posts_employer
    ON kantowork.job_posts (employer_id);

-- Seed the demo listings once, owned by the first employer account so they
-- show up in that account's "My Job Posts" and in freelancer search. On a
-- database with no employer yet this inserts nothing.
INSERT INTO kantowork.job_posts
    (employer_id, title, description, category, budget, location,
     arrangement, status, applicants, created_at)
SELECT u.id, v.title, v.description, v.category, v.budget, v.location,
       v.arrangement, v.status, v.applicants, NOW() - v.age
FROM (VALUES
    ('Flutter Developer',
     'Looking for a Flutter developer to help build a mobile application for our local delivery service.',
     'Tech & Development', '₱20,000 – ₱30,000', 'Cebu / Remote',
     'Remote', 'active', 12, INTERVAL '2 days'),
    ('Social Media Manager',
     'Manage our daily posts, stories, and community replies for a growing food brand in Quezon City.',
     'Sales & Marketing', '₱18,000 / month', 'Quezon City',
     'On-site', 'hiring', 9, INTERVAL '5 days'),
    ('House Painter',
     'Repaint a two-storey townhouse. Materials provided — just bring your own tools and ladder.',
     'Home Services', '₱1,500 / day', 'Cebu City',
     'On-site', 'active', 4, INTERVAL '7 days'),
    ('Content Writer',
     'Write SEO-friendly articles for a Philippine travel blog. Three articles per week.',
     'Creative & Design', '₱10,000 – ₱15,000', 'Remote',
     'Remote', 'closed', 21, INTERVAL '14 days'),
    ('Delivery Rider',
     'Part-time motorcycle rider for same-day parcels around Davao City. Fuel allowance included.',
     'Transport & Delivery', '₱12,000 / month', 'Davao City',
     'On-site', 'expired', 3, INTERVAL '21 days')
) AS v(title, description, category, budget, location,
       arrangement, status, applicants, age)
JOIN (SELECT id FROM kantowork.users WHERE role = 'employer' ORDER BY id LIMIT 1) u
  ON TRUE
WHERE NOT EXISTS (SELECT 1 FROM kantowork.job_posts);
