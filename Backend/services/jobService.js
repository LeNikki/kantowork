const jobQueries = require('../db/queries/jobQueries');
const JobPost = require('../models/jobPost');

const listJobsService = async ({ search, category, arrangement, status, employerId } = {}) => {
    const result = await jobQueries.listJobs({
        // Never hand unbounded user input to ILIKE; the UI caps the box too.
        search: (search ?? '').trim().slice(0, 100),
        category: category || undefined,
        arrangement: arrangement || undefined,
        status: status || undefined,
        employerId: employerId || undefined,
    });

    return result.rows.map((row) => JobPost.fromRow(row).toJSON());
};

const createJobService = async (employerId, input) => {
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

module.exports = { listJobsService, createJobService };
