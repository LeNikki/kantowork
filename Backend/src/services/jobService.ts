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

