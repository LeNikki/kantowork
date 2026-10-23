const pool = require('../../db');

const listJobs = ({ search, category, arrangement, status, employerId } = {}) => {
    const conditions = [];
    const values = [];

    const param = (value) => {
        values.push(value);
        return `$${values.length}`;
    };

    if (search) {
        const pattern = param(`%${search}%`);
        conditions.push(
            `(j.title ILIKE ${pattern} OR j.description ILIKE ${pattern} OR j.category ILIKE ${pattern})`
        );
    }

    if (category) conditions.push(`j.category = ${param(category)}`);
    if (arrangement) conditions.push(`j.arrangement = ${param(arrangement)}`);

    // "open" is the freelancer-facing shorthand for both live states; without
    // it the search would silently hide posts marked "hiring".
    if (status === 'open') {
        conditions.push(`j.status IN ('active', 'hiring')`);
    } else if (status) {
        conditions.push(`j.status = ${param(status)}`);
    }

    if (employerId) conditions.push(`j.employer_id = ${param(employerId)}`);

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    return pool.query(
        `SELECT j.*, u.name AS employer_name
           FROM kantowork.job_posts j
           LEFT JOIN kantowork.users u ON u.id = j.employer_id
           ${where}
          ORDER BY j.created_at DESC`,
        values
    );
};

const findJobById = (id) => {
    return pool.query(
        `SELECT j.*, u.name AS employer_name
           FROM kantowork.job_posts j
           LEFT JOIN kantowork.users u ON u.id = j.employer_id
          WHERE j.id = $1`,
        [id]
    );
};

const createJob = (employerId, job) => {
    return pool.query(
        `INSERT INTO kantowork.job_posts
            (employer_id, title, description, category, budget, location,
             arrangement, status, applicants)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'active', 0)
         RETURNING *`,
        [
            employerId,
            job.title,
            job.description,
            job.category,
            job.budget,
            job.location,
            job.arrangement,
        ]
    );
};

module.exports = { listJobs, findJobById, createJob };
