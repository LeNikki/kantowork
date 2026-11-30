import { Request, Response, NextFunction } from 'express';
import {
    listNotificationsService,
    unreadCountService,
    markReadService,
    markAllReadService,
} from '../services/notificationService';

const handleError = (err: any, res: Response, next: NextFunction): void | Response => {
    if (err.status) {
        return res.status(err.status).json({ error: err.message });
    }
    next(err);
};

export const listNotificationsController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const notifications = await listNotificationsService(req.user!.id);
        res.json({ notifications });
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

export const markReadController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const notification = await markReadService(req.user!.id, req.params.id as string);
        res.json({ notification });
    } catch (err) {
        handleError(err, res, next);
    }
};

export const markAllReadController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        await markAllReadService(req.user!.id);
        res.json({ ok: true });
    } catch (err) {
        handleError(err, res, next);
    }
};

