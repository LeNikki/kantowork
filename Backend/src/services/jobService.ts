import * as jobQueries from '../db/queries/jobQueries';
import { JobPost } from '../models/jobPost';

export interface ListJobsServiceParams {
    search?: any;
    category?: any;
    arrangement?: any;
    status?: any;
    employerId?: any;
}

export const listJobsService = async ({
    search,
    category,
    arrangement,
    status,
    employerId,
}: ListJobsServiceParams = {}) => {
    const result = await jobQueries.listJobs({
        search: typeof search === 'string' ? search.trim().slice(0, 100) : undefined,
        category: typeof category === 'string' && category ? category : undefined,
        arrangement: typeof arrangement === 'string' && arrangement ? arrangement : undefined,
        status: typeof status === 'string' && status ? status : undefined,
        employerId: employerId || undefined,
    });

    return result.rows.map((row) => JobPost.fromRow(row).toJSON());
};

export interface CreateJobServiceInput {
    title: string;
    description: string;
    category: string;
    budget: string;
    location: string;
    arrangement: string;
}

export const createJobService = async (
    employerId: number | string,
    input: CreateJobServiceInput
) => {
    const created = await jobQueries.createJob(employerId, {
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        budget: input.budget.trim(),
        location: input.location.trim(),
        arrangement: input.arrangement,
    });

    // Re-read so the response carries the employer name the cards display.
    const result = await jobQueries.findJobById(created.rows[0].id);

    return JobPost.fromRow(result.rows[0]).toJSON();
};

export const getJobService = async (jobId: number | string) => {
    const result = await jobQueries.findJobById(jobId);

    if (!result.rows.length) {
        const err: any = new Error('Job post not found');
        err.status = 404;
        throw err;
    }

    return JobPost.fromRow(result.rows[0]).toJSON();
};

export interface UpdateJobServiceInput {
    title: string;
    description: string;
    category: string;
    budget: string;
    location: string;
    arrangement: string;
    status?: string;
}

export const updateJobService = async (
    jobId: number | string,
    userId: number | string,
    input: UpdateJobServiceInput,
    isAdmin = false
) => {
    const existing = await jobQueries.findJobById(jobId);
    if (!existing.rows.length) {
        const err: any = new Error('Job post not found');
        err.status = 404;
        throw err;
    }

    const job = existing.rows[0];
    if (!isAdmin && String(job.employer_id) !== String(userId)) {
        const err: any = new Error('Not allowed to edit this job post');
        err.status = 403;
        throw err;
    }

    const status = typeof input.status === 'string' ? input.status : undefined;
    const updated = await jobQueries.updateJob(jobId, job.employer_id, {
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        budget: input.budget.trim(),
        location: input.location.trim(),
        arrangement: input.arrangement,
        status,
    });

    const result = await jobQueries.findJobById(updated.rows[0]?.id ?? jobId);
    return JobPost.fromRow(result.rows[0]).toJSON();
};

export const deleteJobService = async (
    jobId: number | string,
    userId: number | string,
    isAdmin = false
) => {
    const existing = await jobQueries.findJobById(jobId);
    if (!existing.rows.length) {
        const err: any = new Error('Job post not found');
        err.status = 404;
        throw err;
    }

    const job = existing.rows[0];
    if (!isAdmin && String(job.employer_id) !== String(userId)) {
        const err: any = new Error('Not allowed to delete this job post');
        err.status = 403;
        throw err;
    }

    if (job.status === 'ongoing') {
        const err: any = new Error('Ongoing jobs cannot be deleted');
        err.status = 409;
        throw err;
    }

    const deleted = await jobQueries.deleteJob(jobId, job.employer_id);
    if (!deleted.rows.length) {
        const err: any = new Error('Job post could not be deleted');
        err.status = 409;
        throw err;
    }

    return { id: job.id };
};

