import * as notificationQueries from '../db/queries/notificationQueries';
import { HttpError } from './messageService';

const toIso = (value: any): string =>
    value instanceof Date ? value.toISOString() : value;

const toNotification = (row: any) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    link: row.link,
    entityType: row.entity_type,
    entityId: row.entity_id,
    read: Boolean(row.read_at),
    createdAt: toIso(row.created_at),
    readAt: toIso(row.read_at),
});

export const listNotificationsService = async (userId: number | string) => {
    const result = await notificationQueries.listNotifications(userId);
    return result.rows.map(toNotification);
};

export const unreadCountService = async (userId: number | string) => {
    const result = await notificationQueries.countUnread(userId);
    return result.rows[0].count;
};

export const markReadService = async (
    userId: number | string,
    notificationId: number | string
) => {
    const result = await notificationQueries.markRead(userId, notificationId);

    if (!result.rows.length) {
        const err: HttpError = new Error('Notification not found');
        err.status = 404;
        throw err;
    }

    return toNotification(result.rows[0]);
};

export const markAllReadService = async (userId: number | string): Promise<boolean> => {
    await notificationQueries.markAllRead(userId);
    return true;
};

