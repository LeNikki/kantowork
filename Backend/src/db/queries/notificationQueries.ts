import pool from '../../db';
import { QueryResult } from 'pg';
import { DbClient } from './applicationQueries';

export interface CreateNotificationParams {
    userId: number | string;
    type: string;
    title: string;
    body: string;
    link?: string | null;
    entityType?: string | null;
    entityId?: number | string | null;
}

export const createNotification = (
    { userId, type, title, body, link = null, entityType = null, entityId = null }: CreateNotificationParams,
    db: DbClient = pool
): Promise<QueryResult> => {
    return db.query(
        `INSERT INTO kantowork.notifications
            (user_id, type, title, body, link, entity_type, entity_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [userId, type, title, body, link, entityType, entityId]
    );
};

export const listNotifications = (
    userId: number | string,
    limit: number = 50
): Promise<QueryResult> => {
    return pool.query(
        `SELECT *
           FROM kantowork.notifications
          WHERE user_id = $1
          ORDER BY created_at DESC, id DESC
          LIMIT $2`,
        [userId, limit]
    );
};

export const countUnread = (userId: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT COUNT(*)::int AS count
           FROM kantowork.notifications
          WHERE user_id = $1
            AND read_at IS NULL`,
        [userId]
    );
};

export const markRead = (
    userId: number | string,
    notificationId: number | string
): Promise<QueryResult> => {
    return pool.query(
        `UPDATE kantowork.notifications
            SET read_at = COALESCE(read_at, NOW())
          WHERE id = $1
            AND user_id = $2
          RETURNING *`,
        [notificationId, userId]
    );
};

export const markAllRead = (userId: number | string): Promise<QueryResult> => {
    return pool.query(
        `UPDATE kantowork.notifications
            SET read_at = NOW()
          WHERE user_id = $1
            AND read_at IS NULL`,
        [userId]
    );
};

