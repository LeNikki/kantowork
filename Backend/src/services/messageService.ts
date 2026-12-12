import * as messageQueries from '../db/queries/messageQueries';
import * as notificationQueries from '../db/queries/notificationQueries';
import * as userQueries from '../db/queries/userQueries';

export interface HttpError extends Error {
    status?: number;
}

const httpError = (status: number, message: string): HttpError => {
    const err: HttpError = new Error(message);
    err.status = status;
    return err;
};

const toIso = (value: any): string =>
    value instanceof Date ? value.toISOString() : value;

const toConversation = (row: any) => ({
    id: row.id,
    jobId: row.job_id,
    jobTitle: row.job_title,
    participant: {
        id: row.participant_id,
        name: row.participant_name,
        role: row.participant_role,
    },
    lastMessage: row.last_body
        ? {
              body: row.last_body,
              senderId: row.last_sender_id,
              createdAt: toIso(row.last_message_created_at),
          }
        : null,
    unreadCount: row.unread_count ?? 0,
    updatedAt: toIso(row.last_message_at),
    createdAt: toIso(row.created_at),
});

const toMessage = (row: any, viewerId: number | string) => ({
    id: row.id,
    body: row.body,
    senderId: row.sender_id,
    mine: row.sender_id === viewerId,
    createdAt: toIso(row.created_at),
});

export const listConversationsService = async (userId: number | string) => {
    const result = await messageQueries.listConversations(userId);
    return result.rows.map(toConversation);
};

export const startConversationService = async (
    userId: number | string,
    jobId: number | string
) => {
    const jobResult = await messageQueries.findJobForConversation(jobId);

    if (!jobResult.rows.length) {
        throw httpError(404, 'Job post not found');
    }

    const job = jobResult.rows[0];

    if (!job.employer_id) {
        throw httpError(409, 'This job post has no employer to message');
    }

    if (job.employer_id === userId) {
        throw httpError(400, 'You cannot message yourself about your own post');
    }

    // Messaging is only allowed after the freelancer is approved for this job.
    const approved = await messageQueries.hasApprovedApplication(job.id, userId);
    if (!approved.rows.length) {
        throw httpError(403, 'You can only message the employer after your application is approved');
    }

    const inserted = await messageQueries.insertConversation(
        job.id,
        job.employer_id,
        userId
    );

    if (inserted.rows.length) {
        return { id: inserted.rows[0].id, created: true };
    }

    const existing = await messageQueries.findConversationByPair(
        job.id,
        job.employer_id,
        userId
    );

    return { id: existing.rows[0].id, created: false };
};

export const getConversationService = async (
    userId: number | string,
    conversationId: number | string
) => {
    const result = await messageQueries.findConversationForUser(
        conversationId,
        userId
    );

    if (!result.rows.length) {
        throw httpError(404, 'Conversation not found');
    }

    const conversation = result.rows[0];

    await messageQueries.markConversationRead(conversationId, userId);

    const messages = await messageQueries.listMessages(conversationId);

    return {
        conversation: toConversation({
            ...conversation,
            last_message_at: conversation.last_message_at,
        }),
        messages: messages.rows.map((row) => toMessage(row, userId)),
    };
};

export const sendMessageService = async (
    userId: number | string,
    conversationId: number | string,
    body: string
) => {
    const conversation = await messageQueries.findConversationForUser(
        conversationId,
        userId
    );

    if (!conversation.rows.length) {
        throw httpError(404, 'Conversation not found');
    }

    const trimmed = body.trim().slice(0, 4000);
    if (!trimmed) {
        throw httpError(400, 'Message cannot be empty');
    }

    const result = await messageQueries.createMessage(
        conversationId,
        userId,
        trimmed
    );

    try {
        const senderResult = await userQueries.findById(userId);
        const sender = senderResult.rows[0];
        const conversationRow = conversation.rows[0];
        const snippet =
            trimmed.length > 140 ? `${trimmed.slice(0, 139)}…` : trimmed;

        await notificationQueries.createNotification({
            userId: conversationRow.participant_id,
            type: 'message',
            title: `New message from ${sender?.name ?? 'a KantoWork user'}`,
            body: snippet,
            link: `/messages?conversation=${conversationId}`,
            entityType: 'conversation',
            entityId: conversationId,
        });
    } catch (err) {
        console.error('Could not create message notification:', err);
    }

    return toMessage(result.rows[0], userId);
};

export const unreadCountService = async (userId: number | string) => {
    const result = await messageQueries.countUnread(userId);
    return result.rows[0].count;
};

