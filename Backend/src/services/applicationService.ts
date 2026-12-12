import path from 'path';
import pool from '../db';
import * as applicationQueries from '../db/queries/applicationQueries';
import * as notificationQueries from '../db/queries/notificationQueries';
import * as userQueries from '../db/queries/userQueries';
import {
    MAX_FILE_BYTES,
    MAX_FILE_LABEL,
    isAllowedExtension,
} from '../middleware/applicationUpload';

export interface HttpError extends Error {
    status?: number;
    preserveFiles?: boolean;
}

export const STATUS_LABELS: Record<string, string> = {
    pending: 'Pending review',
    reviewing: 'In review',
    shortlisted: 'Shortlisted',
    approved: 'Approved',
    rejected: 'Rejected',
};

export const OPEN_JOB_STATUSES = new Set(['active', 'hiring']);

const httpError = (status: number, message: string): HttpError => {
    const err: HttpError = new Error(message);
    err.status = status;
    return err;
};

const toIso = (value: any): string =>
    value instanceof Date ? value.toISOString() : value;

const snippet = (text?: string | null, length: number = 140): string => {
    const clean = (text ?? '').replace(/\s+/g, ' ').trim();
    return clean.length > length ? `${clean.slice(0, length - 1)}…` : clean;
};

const safeOriginalName = (name?: string | null): string => {
    const base = path
        .basename(name ?? '')
        .replace(/[\u0000-\u001f]/g, '')
        .trim()
        .slice(0, 255);

    return base || 'attachment';
};

const toAttachment = (row: any) => ({
    id: row.id,
    originalName: row.original_name,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    createdAt: toIso(row.created_at),
});

const toApplication = (row: any, attachments: any[]) => ({
    id: row.id,
    jobId: row.job_id,
    jobTitle: row.job_title,
    jobBudget: row.job_budget,
    jobLocation: row.job_location,
    jobArrangement: row.job_arrangement,
    jobStatus: row.job_status,
    employer: {
        id: row.employer_id,
        name: row.employer_name,
    },
    freelancer: {
        id: row.freelancer_id,
        name: row.freelancer_name,
        email: row.freelancer_email,
        headline: row.headline ?? '',
        bio: row.bio ?? '',
        skills: row.skills ?? [],
        hourlyRate: row.hourly_rate ?? '',
        location: row.freelancer_location ?? '',
        availability: row.availability ?? '',
    },
    coverLetter: row.cover_letter,
    status: row.status,
    gigStatus: row.gig_status ?? null,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    attachments: attachments.map(toAttachment),
    canManage: Boolean(row.can_manage),
    mine: Boolean(row.mine),
});

export const listApplicationsForJobService = async (
    userId: number | string,
    jobId: number | string
) => {
    const jobResult = await applicationQueries.findJobForApplication(jobId);

    if (!jobResult.rows.length || jobResult.rows[0].employer_id !== userId) {
        throw httpError(404, 'Job post not found');
    }

    const result = await applicationQueries.listApplicationsForJob(jobId, userId);

    return result.rows.map((row) => ({
        id: row.id,
        freelancerId: row.freelancer_id,
        freelancerName: row.freelancer_name,
        freelancerEmail: row.freelancer_email,
        headline: row.headline ?? '',
        status: row.status,
        gigStatus: row.gig_status ?? null,
        createdAt: toIso(row.created_at),
        attachmentCount: row.attachment_count,
    }));
};

export const listMyApplicationsService = async (userId: number | string) => {
    const result = await applicationQueries.listApplicationsForFreelancer(userId);
    return result.rows.map((row) => ({
        id: row.id,
        jobId: row.job_id,
        status: row.status,
        gigStatus: row.gig_status ?? null,
        coverLetter: row.cover_letter,
        createdAt: toIso(row.created_at),
        updatedAt: toIso(row.updated_at),
        job: {
            id: row.job_id,
            title: row.job_title,
            description: row.job_description,
            budget: row.job_budget,
            location: row.job_location,
            arrangement: row.job_arrangement,
            category: row.job_category,
            status: row.job_status,
            employerName: row.employer_name,
        },
    }));
};

export const getApplicationService = async (
    userId: number | string,
    applicationId: number | string
) => {
    const result = await applicationQueries.findApplicationForViewer(
        applicationId,
        userId
    );

    if (!result.rows.length) {
        throw httpError(404, 'Application not found');
    }

    const attachments = await applicationQueries.listAttachments(applicationId);

    return toApplication(result.rows[0], attachments.rows);
};

export interface CreateApplicationInput {
    jobId: number | string;
    coverLetter: string;
    files?: Express.Multer.File[];
}

export const createApplicationService = async (
    userId: number | string,
    { jobId, coverLetter, files = [] }: CreateApplicationInput
) => {
    const jobResult = await applicationQueries.findJobForApplication(jobId);

    if (!jobResult.rows.length) {
        throw httpError(404, 'Job post not found');
    }

    const job = jobResult.rows[0];

    if (!OPEN_JOB_STATUSES.has(job.status)) {
        throw httpError(409, 'This job is no longer accepting applications');
    }

    if (job.employer_id === userId) {
        throw httpError(409, 'You cannot apply to your own job post');
    }

    const existing = await applicationQueries.findByJobAndFreelancer(jobId, userId);
    if (existing.rows.length) {
        throw httpError(409, 'You have already applied to this job');
    }

    for (const file of files) {
        if (file.size > MAX_FILE_BYTES) {
            throw httpError(
                413,
                `"${file.originalname}" is larger than the ${MAX_FILE_LABEL} limit.`
            );
        }

        if (!isAllowedExtension(file.originalname)) {
            throw httpError(
                400,
                `"${file.originalname}" is not a supported file type.`
            );
        }
    }

    const userResult = await userQueries.findById(userId);
    const applicant = userResult.rows[0];

    const client = await pool.connect();
    let application: any;

    try {
        await client.query('BEGIN');

        const created = await applicationQueries.createApplication(
            client,
            jobId,
            userId,
            coverLetter.trim()
        );
        application = created.rows[0];

        for (const file of files) {
            await applicationQueries.createAttachment(client, application.id, {
                originalName: safeOriginalName(file.originalname),
                storedName: file.filename,
                mimeType: file.mimetype || 'application/octet-stream',
                sizeBytes: file.size,
            });
        }

        await notificationQueries.createNotification(
            {
                userId: job.employer_id,
                type: 'application',
                title: `New application for ${job.title}`,
                body: `${applicant?.name ?? 'A freelancer'} applied: “${snippet(
                    coverLetter
                )}”`,
                link: `/applications/${application.id}`,
                entityType: 'application',
                entityId: application.id,
            },
            client
        );

        await client.query('COMMIT');
    } catch (err: any) {
        await client.query('ROLLBACK');

        if (err.code === '23505') {
            throw httpError(409, 'You have already applied to this job');
        }

        throw err;
    } finally {
        client.release();
    }

    return getApplicationService(userId, application.id).catch((err: any) => {
        err.preserveFiles = true;
        throw err;
    });
};

export const updateApplicationStatusService = async (
    userId: number | string,
    applicationId: number | string,
    status: string
) => {
    const existing = await applicationQueries.findApplicationForViewer(
        applicationId,
        userId
    );

    if (!existing.rows.length) {
        throw httpError(404, 'Application not found');
    }

    if (!existing.rows[0].can_manage) {
        throw httpError(403, 'Only the employer who owns the job can update this application');
    }

    if (existing.rows[0].status === status) {
        return getApplicationService(userId, applicationId);
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const updated = await applicationQueries.updateStatusForOwner(
            client,
            applicationId,
            userId,
            status
        );

        if (!updated.rows.length) {
            throw httpError(403, 'You do not have access to this application');
        }

        const application = updated.rows[0];
        const label = STATUS_LABELS[status] ?? status;

        await notificationQueries.createNotification(
            {
                userId: application.freelancer_id,
                type: 'application_status',
                title: `Application ${label.toLowerCase()}`,
                body: `Your application for “${existing.rows[0].job_title}” is now ${label.toLowerCase()}.`,
                link: `/applications/${application.id}`,
                entityType: 'application',
                entityId: application.id,
            },
            client
        );

        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }

    return getApplicationService(userId, applicationId);
};

export const listEmployerBillablesService = async (userId: number | string) => {
    const result = await applicationQueries.listBillablesForEmployer(userId);
    return result.rows.map((row) => ({
        id: row.id,
        jobId: row.job_id,
        status: row.status,
        gigStatus: row.gig_status,
        createdAt: toIso(row.created_at),
        updatedAt: toIso(row.updated_at),
        jobTitle: row.job_title,
        jobBudget: row.job_budget,
        jobLocation: row.job_location,
        jobArrangement: row.job_arrangement,
        jobCategory: row.job_category,
        freelancerName: row.freelancer_name,
        freelancerEmail: row.freelancer_email,
    }));
};

export const updateGigStatusService = async (
    userId: number | string,
    applicationId: number | string,
    gigStatus: string
) => {
    const allowed = new Set(['not_started', 'ongoing', 'for_review', 'done']);
    if (!allowed.has(gigStatus)) {
        throw httpError(400, 'Invalid gig status');
    }

    const result = await applicationQueries.findApplicationById(applicationId);
    if (!result.rows.length) {
        throw httpError(404, 'Application not found');
    }

    const app = result.rows[0];
    const isEmployer = app.employer_id === userId;
    const isFreelancer = app.freelancer_id === userId;

    if (!isEmployer && !isFreelancer) {
        throw httpError(404, 'Application not found');
    }

    if (app.status !== 'approved') {
        throw httpError(409, 'Gig status can only be updated for approved applications');
    }

    if (isFreelancer && !['not_started', 'ongoing', 'for_review'].includes(gigStatus)) {
        throw httpError(403, 'Only the employer can mark a gig as done');
    }

    if (isEmployer && gigStatus !== 'done') {
        throw httpError(403, 'Employers can only set the gig status to done');
    }

    const updated = await applicationQueries.updateGigStatus(applicationId, gigStatus);
    return {
        id: updated.rows[0].id,
        status: updated.rows[0].status,
        gigStatus: updated.rows[0].gig_status,
        updatedAt: toIso(updated.rows[0].updated_at),
    };
};

export const findAttachmentForDownloadService = async (
    userId: number | string,
    applicationId: number | string,
    attachmentId: number | string
) => {
    const result = await applicationQueries.findAttachmentForViewer(
        applicationId,
        attachmentId,
        userId
    );

    if (!result.rows.length) {
        throw httpError(404, 'Attachment not found');
    }

    const attachment = result.rows[0];

    if (path.basename(attachment.stored_name) !== attachment.stored_name) {
        throw httpError(404, 'Attachment not found');
    }

    return attachment;
};

