import pool from '../../db';
import { QueryResult, PoolClient } from 'pg';

export interface AttachmentInput {
    originalName: string;
    storedName: string;
    mimeType: string;
    sizeBytes: number;
}

export type DbClient = { query: (text: string, params?: any[]) => Promise<QueryResult> } | PoolClient;

export const findJobForApplication = (jobId: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT j.id, j.employer_id, j.title, j.status, u.name AS employer_name
           FROM kantowork.job_posts j
           LEFT JOIN kantowork.users u ON u.id = j.employer_id
          WHERE j.id = $1`,
        [jobId]
    );
};

export const findByJobAndFreelancer = (
    jobId: number | string,
    freelancerId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `SELECT id
           FROM kantowork.applications
          WHERE job_id = $1 AND freelancer_id = $2`,
        [jobId, freelancerId]
    );
};

export const createApplication = (
    db: DbClient,
    jobId: number | string,
    freelancerId: number | string,
    coverLetter: string
): Promise<QueryResult> => {
    return db.query(
        `INSERT INTO kantowork.applications (job_id, freelancer_id, cover_letter)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [jobId, freelancerId, coverLetter]
    );
};

export const createAttachment = (
    db: DbClient,
    applicationId: number | string,
    attachment: AttachmentInput
): Promise<QueryResult> => {
    return db.query(
        `INSERT INTO kantowork.application_attachments
            (application_id, original_name, stored_name, mime_type, size_bytes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
            applicationId,
            attachment.originalName,
            attachment.storedName,
            attachment.mimeType,
            attachment.sizeBytes,
        ]
    );
};

// Employer-facing applicant list for one of their own posts.
export const listApplicationsForJob = (
    jobId: number | string,
    employerId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `SELECT a.id,
                a.freelancer_id,
                a.status,
                a.gig_status,
                a.created_at,
                u.name  AS freelancer_name,
                u.email AS freelancer_email,
                fp.headline,
                COALESCE(att.count, 0)::int AS attachment_count
           FROM kantowork.applications a
           JOIN kantowork.job_posts j ON j.id = a.job_id
           JOIN kantowork.users u ON u.id = a.freelancer_id
           LEFT JOIN kantowork.freelancer_profiles fp ON fp.user_id = a.freelancer_id
           LEFT JOIN LATERAL (
                SELECT COUNT(*) AS count
                  FROM kantowork.application_attachments aa
                 WHERE aa.application_id = a.id
           ) att ON TRUE
          WHERE a.job_id = $1
            AND j.employer_id = $2
          ORDER BY a.created_at DESC, a.id DESC`,
        [jobId, employerId]
    );
};

// One query for both roles.
export const findApplicationForViewer = (
    applicationId: number | string,
    userId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `SELECT a.*,
                j.title       AS job_title,
                j.budget      AS job_budget,
                j.location    AS job_location,
                j.arrangement AS job_arrangement,
                j.status      AS job_status,
                j.employer_id AS employer_id,
                e.name        AS employer_name,
                f.name        AS freelancer_name,
                f.email       AS freelancer_email,
                fp.headline,
                fp.bio,
                fp.skills,
                fp.hourly_rate,
                fp.location   AS freelancer_location,
                fp.availability,
                fp.gcash_number AS freelancer_gcash_number,
                (j.employer_id = $2) AS can_manage,
                (a.freelancer_id = $2) AS mine
           FROM kantowork.applications a
           JOIN kantowork.job_posts j ON j.id = a.job_id
           JOIN kantowork.users e ON e.id = j.employer_id
           JOIN kantowork.users f ON f.id = a.freelancer_id
           LEFT JOIN kantowork.freelancer_profiles fp ON fp.user_id = a.freelancer_id
          WHERE a.id = $1
            AND (a.freelancer_id = $2 OR j.employer_id = $2)`,
        [applicationId, userId]
    );
};

export const listAttachments = (applicationId: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT id, original_name, mime_type, size_bytes, created_at
           FROM kantowork.application_attachments
          WHERE application_id = $1
          ORDER BY id ASC`,
        [applicationId]
    );
};

export const listApplicationsForFreelancer = (
    freelancerId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `SELECT a.id,
                a.job_id,
                a.status,
                a.gig_status,
                a.cover_letter,
                a.created_at,
                a.updated_at,
                a.payment_reference,
                a.payment_proof_name,
                a.payment_submitted_at,
                a.payment_received_at,
                a.completed_at,
                j.title       AS job_title,
                j.description AS job_description,
                j.budget      AS job_budget,
                j.location    AS job_location,
                j.arrangement AS job_arrangement,
                j.category    AS job_category,
                j.status      AS job_status,
                e.name        AS employer_name
           FROM kantowork.applications a
           JOIN kantowork.job_posts j ON j.id = a.job_id
           JOIN kantowork.users e ON e.id = j.employer_id
          WHERE a.freelancer_id = $1
          ORDER BY a.updated_at DESC, a.created_at DESC`,
        [freelancerId]
    );
};

export const findAttachmentForViewer = (
    applicationId: number | string,
    attachmentId: number | string,
    userId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `SELECT aa.id,
                aa.original_name,
                aa.stored_name,
                aa.mime_type,
                aa.size_bytes
           FROM kantowork.application_attachments aa
           JOIN kantowork.applications a ON a.id = aa.application_id
           JOIN kantowork.job_posts j ON j.id = a.job_id
          WHERE aa.id = $1
            AND aa.application_id = $2
            AND (a.freelancer_id = $3 OR j.employer_id = $3)`,
        [attachmentId, applicationId, userId]
    );
};

export const updateStatusForOwner = (
    db: DbClient,
    applicationId: number | string,
    employerId: number | string,
    status: string
): Promise<QueryResult> => {
    return db.query(
        `UPDATE kantowork.applications a
            SET status = $1,
                gig_status = CASE
                    WHEN $1 = 'approved' THEN COALESCE(a.gig_status, 'not_started')
                    ELSE a.gig_status
                END,
                updated_at = NOW()
           FROM kantowork.job_posts j
          WHERE a.id = $2
            AND a.job_id = j.id
            AND j.employer_id = $3
          RETURNING a.*`,
        [status, applicationId, employerId]
    );
};

export const findApplicationById = (applicationId: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT a.*, j.employer_id, j.title AS job_title
           FROM kantowork.applications a
           JOIN kantowork.job_posts j ON j.id = a.job_id
          WHERE a.id = $1`,
        [applicationId]
    );
};

export const updateGigStatus = (
    applicationId: number | string,
    gigStatus: string
): Promise<QueryResult> => {
    return pool.query(
        `UPDATE kantowork.applications
            SET gig_status = $1,
                updated_at = NOW()
          WHERE id = $2
          RETURNING *`,
        [gigStatus, applicationId]
    );
};

export const submitPayment = (
    applicationId: number | string,
    data: { reference: string; proofPath: string; proofName: string }
): Promise<QueryResult> => {
    return pool.query(
        `UPDATE kantowork.applications
            SET payment_reference = $2,
                payment_proof_path = $3,
                payment_proof_name = $4,
                payment_submitted_at = NOW(),
                gig_status = 'payment_submitted',
                updated_at = NOW()
          WHERE id = $1
          RETURNING *`,
        [applicationId, data.reference, data.proofPath, data.proofName]
    );
};

export const confirmPaymentReceived = (
    applicationId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `UPDATE kantowork.applications
            SET payment_received_at = NOW(),
                completed_at = NOW(),
                gig_status = 'completed',
                updated_at = NOW()
          WHERE id = $1
          RETURNING *`,
        [applicationId]
    );
};

export const createApplicationEvent = (
    applicationId: number | string,
    stage: string,
    reference = '',
    proofName = ''
): Promise<QueryResult> => {
    return pool.query(
        `INSERT INTO kantowork.application_events (application_id, stage, reference, proof_name)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [applicationId, stage, reference, proofName]
    );
};

export const listApplicationEvents = (applicationId: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT id, stage, reference, proof_name, created_at
           FROM kantowork.application_events
          WHERE application_id = $1
          ORDER BY created_at ASC, id ASC`,
        [applicationId]
    );
};

export const listBillablesForEmployer = (employerId: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT a.id,
                a.job_id,
                a.status,
                a.gig_status,
                a.updated_at,
                a.created_at,
                a.payment_reference,
                a.payment_proof_name,
                a.payment_submitted_at,
                a.payment_received_at,
                a.completed_at,
                j.title       AS job_title,
                j.budget      AS job_budget,
                j.location    AS job_location,
                j.arrangement AS job_arrangement,
                j.category    AS job_category,
                u.name        AS freelancer_name,
                u.email       AS freelancer_email,
                fp.gcash_number AS freelancer_gcash_number
           FROM kantowork.applications a
           JOIN kantowork.job_posts j ON j.id = a.job_id
           JOIN kantowork.users u ON u.id = a.freelancer_id
           LEFT JOIN kantowork.freelancer_profiles fp ON fp.user_id = a.freelancer_id
          WHERE j.employer_id = $1
            AND a.gig_status IN ('done', 'payment_submitted', 'completed')
          ORDER BY a.updated_at DESC`,
        [employerId]
    );
};

