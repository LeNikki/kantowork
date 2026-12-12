import pool from '../../db';
import { QueryResult } from 'pg';

const participantIdOf = `
    CASE WHEN c.employer_id = $1 THEN c.freelancer_id ELSE c.employer_id END
`;

export const listConversations = (userId: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT c.id,
                c.job_id,
                c.created_at,
                c.last_message_at,
                j.title AS job_title,
                p.id    AS participant_id,
                p.name  AS participant_name,
                p.role  AS participant_role,
                m.body       AS last_body,
                m.created_at AS last_message_created_at,
                m.sender_id  AS last_sender_id,
                COALESCE(unread.count, 0)::int AS unread_count
           FROM kantowork.conversations c
           JOIN kantowork.job_posts j ON j.id = c.job_id
           JOIN kantowork.users p ON p.id = ${participantIdOf}
           LEFT JOIN LATERAL (
                SELECT body, created_at, sender_id
                  FROM kantowork.messages
                 WHERE conversation_id = c.id
                 ORDER BY created_at DESC, id DESC
                 LIMIT 1
           ) m ON TRUE
           LEFT JOIN LATERAL (
                SELECT COUNT(*) AS count
                  FROM kantowork.messages
                 WHERE conversation_id = c.id
                   AND sender_id <> $1
                   AND read_at IS NULL
           ) unread ON TRUE
          WHERE c.employer_id = $1 OR c.freelancer_id = $1
          ORDER BY c.last_message_at DESC, c.id DESC`,
        [userId]
    );
};

export const findConversationForUser = (
    conversationId: number | string,
    userId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `SELECT c.id,
                c.job_id,
                c.created_at,
                c.last_message_at,
                j.title AS job_title,
                p.id    AS participant_id,
                p.name  AS participant_name,
                p.role  AS participant_role
           FROM kantowork.conversations c
           JOIN kantowork.job_posts j ON j.id = c.job_id
           JOIN kantowork.users p ON p.id = ${participantIdOf}
          WHERE c.id = $2
            AND (c.employer_id = $1 OR c.freelancer_id = $1)`,
        [userId, conversationId]
    );
};

export const findJobForConversation = (jobId: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT id, employer_id, title
           FROM kantowork.job_posts
          WHERE id = $1`,
        [jobId]
    );
};

export const hasApprovedApplication = (
    jobId: number | string,
    freelancerId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `SELECT id
           FROM kantowork.applications
          WHERE job_id = $1 AND freelancer_id = $2 AND status = 'approved'
          LIMIT 1`,
        [jobId, freelancerId]
    );
};

export const insertConversation = (
    jobId: number | string,
    employerId: number | string,
    freelancerId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `INSERT INTO kantowork.conversations (job_id, employer_id, freelancer_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (job_id, employer_id, freelancer_id) DO NOTHING
         RETURNING id`,
        [jobId, employerId, freelancerId]
    );
};

export const findConversationByPair = (
    jobId: number | string,
    employerId: number | string,
    freelancerId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `SELECT id
           FROM kantowork.conversations
          WHERE job_id = $1 AND employer_id = $2 AND freelancer_id = $3`,
        [jobId, employerId, freelancerId]
    );
};

export const listMessages = (conversationId: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT id, body, sender_id, created_at
           FROM kantowork.messages
          WHERE conversation_id = $1
          ORDER BY created_at ASC, id ASC
          LIMIT 500`,
        [conversationId]
    );
};

export const createMessage = async (
    conversationId: number | string,
    senderId: number | string,
    body: string
): Promise<QueryResult> => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const inserted = await client.query(
            `INSERT INTO kantowork.messages (conversation_id, sender_id, body)
             VALUES ($1, $2, $3)
             RETURNING id, body, sender_id, created_at`,
            [conversationId, senderId, body]
        );

        await client.query(
            `UPDATE kantowork.conversations
                SET last_message_at = $2
              WHERE id = $1`,
            [conversationId, inserted.rows[0].created_at]
        );

        await client.query('COMMIT');
        return inserted;
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
};

export const markConversationRead = (
    conversationId: number | string,
    userId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `UPDATE kantowork.messages
            SET read_at = NOW()
          WHERE conversation_id = $1
            AND sender_id <> $2
            AND read_at IS NULL`,
        [conversationId, userId]
    );
};

export const countUnread = (userId: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT COUNT(*)::int AS count
           FROM kantowork.messages m
           JOIN kantowork.conversations c ON c.id = m.conversation_id
          WHERE (c.employer_id = $1 OR c.freelancer_id = $1)
            AND m.sender_id <> $1
            AND m.read_at IS NULL`,
        [userId]
    );
};

