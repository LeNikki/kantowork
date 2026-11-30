import { Request, Response, NextFunction } from 'express';
import {
    listConversationsService,
    startConversationService,
    getConversationService,
    sendMessageService,
    unreadCountService,
} from '../services/messageService';

const handleError = (err: any, res: Response, next: NextFunction): void | Response => {
    if (err.status) {
        return res.status(err.status).json({ error: err.message });
    }
    next(err);
};

export const listConversationsController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const conversations = await listConversationsService(req.user!.id);
        res.json({ conversations });
    } catch (err) {
        handleError(err, res, next);
    }
};

export const startConversationController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id, created } = await startConversationService(
            req.user!.id,
            req.body.jobId
        );

        res.status(created ? 201 : 200).json({ id, created });
    } catch (err) {
        handleError(err, res, next);
    }
};

export const getConversationController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const thread = await getConversationService(req.user!.id, req.params.id as string);
        res.json(thread);
    } catch (err) {
        handleError(err, res, next);
    }
};

export const sendMessageController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const message = await sendMessageService(
            req.user!.id,
            req.params.id as string,
            req.body.body
        );
        res.status(201).json({ message });
    } catch (err) {
        handleError(err, res, next);
    }
};

export const unreadCountController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const count = await unreadCountService(req.user!.id);
        res.json({ count });
    } catch (err) {
        handleError(err, res, next);
    }
};

