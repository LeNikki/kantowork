import { Request, Response, NextFunction } from 'express';
import {
    listJobsService,
    createJobService,
    getJobService,
    updateJobService,
    deleteJobService,
} from '../services/jobService';

export const listJobsController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const jobs = await listJobsService({
            search: req.query.q as string,
            category: req.query.category as string,
            arrangement: req.query.arrangement as string,
            status: req.query.status as string,
            employerId:
                req.query.mine === '1' && req.user?.role !== 'admin'
                    ? req.user?.id
                    : undefined,
        });

        res.json({ jobs });
    } catch (err) {
        next(err);
    }
};

export const createJobController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const job = await createJobService(req.user!.id, req.body);
        res.status(201).json({ message: 'Job posted', job });
    } catch (err) {
        next(err);
    }
};

export const getJobController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void | Response> => {
    try {
        const job = await getJobService(req.params.id as string);
        res.json({ job });
    } catch (err: any) {
        if (err.status) {
            return res.status(err.status).json({ error: err.message });
        }
        next(err);
    }
};

export const updateJobController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void | Response> => {
    try {
        const job = await updateJobService(
            req.params.id as string,
            req.user!.id,
            req.body,
            req.user?.role === 'admin'
        );
        res.json({ message: 'Job updated', job });
    } catch (err: any) {
        if (err.status) {
            return res.status(err.status).json({ error: err.message });
        }
        next(err);
    }
};

export const deleteJobController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void | Response> => {
    try {
        await deleteJobService(
            req.params.id as string,
            req.user!.id,
            req.user?.role === 'admin'
        );
        res.json({ message: 'Job post permanently deleted' });
    } catch (err: any) {
        if (err.status) {
            return res.status(err.status).json({ error: err.message });
        }
        next(err);
    }
};

