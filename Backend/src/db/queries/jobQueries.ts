import pool from '../../db';
import { QueryResult } from 'pg';

export interface ListJobsParams {
    search?: string;
    category?: string;
    arrangement?: string;
    status?: string;
    employerId?: number | string;
}

export interface CreateJobInput {
    title: string;
    description: string;
    category: string;
    budget: string;
    location: string;
    arrangement: string;
}

export const listJobs = ({
    search,
    category,
    arrangement,
    status,
    employerId,
}: ListJobsParams = {}): Promise<QueryResult> => {
    const conditions: string[] = [];
    const values: any[] = [];

    const param = (value: any) => {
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
        `SELECT j.*, u.name AS employer_name,
                COALESCE(ac.count, 0)::int AS applicant_count
           FROM kantowork.job_posts j
           LEFT JOIN kantowork.users u ON u.id = j.employer_id
           LEFT JOIN LATERAL (
                SELECT COUNT(*) AS count
                  FROM kantowork.applications a
                 WHERE a.job_id = j.id
           ) ac ON TRUE
           ${where}
          ORDER BY j.created_at DESC`,
        values
    );
};

export const findJobById = (id: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT j.*, u.name AS employer_name,
                COALESCE(ac.count, 0)::int AS applicant_count
           FROM kantowork.job_posts j
           LEFT JOIN kantowork.users u ON u.id = j.employer_id
           LEFT JOIN LATERAL (
                SELECT COUNT(*) AS count
                  FROM kantowork.applications a
                 WHERE a.job_id = j.id
           ) ac ON TRUE
          WHERE j.id = $1`,
        [id]
    );
};

export const createJob = (
    employerId: number | string,
    job: CreateJobInput
): Promise<QueryResult> => {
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

export interface UpdateJobInput {
    title: string;
    description: string;
    category: string;
    budget: string;
    location: string;
    arrangement: string;
    status?: string;
}

export const updateJob = (
    id: number | string,
    employerId: number | string,
    job: UpdateJobInput
): Promise<QueryResult> => {
    return pool.query(
        `UPDATE kantowork.job_posts
            SET title = $3,
                description = $4,
                category = $5,
                budget = $6,
                location = $7,
                arrangement = $8,
                status = COALESCE($9, status)
          WHERE id = $1 AND employer_id = $2
          RETURNING *`,
        [
            id,
            employerId,
            job.title,
            job.description,
            job.category,
            job.budget,
            job.location,
            job.arrangement,
            job.status ?? null,
        ]
    );
};

export const deleteJob = (
    id: number | string,
    employerId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `DELETE FROM kantowork.job_posts
          WHERE id = $1 AND employer_id = $2 AND status <> 'ongoing'
          RETURNING id`,
        [id, employerId]
    );
};

