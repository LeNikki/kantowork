import fs from 'fs';
import path from 'path';
import { Request, Response, NextFunction } from 'express';
import {
    listApplicationsForJobService,
    listMyApplicationsService,
    getApplicationService,
    createApplicationService,
    updateApplicationStatusService,
    updateGigStatusService,
    listEmployerBillablesService,
    submitPaymentService,
    confirmPaymentReceivedService,
    findPaymentProofService,
    findAttachmentForDownloadService,
} from '../services/applicationService';
import {
    cleanupUploadedFiles,
    UPLOAD_DIR,
} from '../middleware/applicationUpload';

const handleError = (err: any, res: Response, next: NextFunction): void | Response => {
    if (err.status) {
        return res.status(err.status).json({ error: err.message });
    }
    next(err);
};

export const createApplicationController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const application = await createApplicationService(req.user!.id, {
            jobId: req.body.jobId,
            coverLetter: req.body.coverLetter,
            files: (req.files as Express.Multer.File[]) ?? [],
        });

        res.status(201).json({
            message: 'Application submitted',
            application,
        });
    } catch (err: any) {
        if (!err.preserveFiles) cleanupUploadedFiles(req.files);
        handleError(err, res, next);
    }
};

export const listApplicationsForJobController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const applications = await listApplicationsForJobService(
            req.user!.id,
            req.params.jobId as string
        );

        res.json({ applications });
    } catch (err) {
        handleError(err, res, next);
    }
};

export const listEmployerBillablesController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const billables = await listEmployerBillablesService(req.user!.id);
        res.json({ billables });
    } catch (err) {
        handleError(err, res, next);
    }
};

export const listMyApplicationsController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const applications = await listMyApplicationsService(req.user!.id);
        res.json({ applications });
    } catch (err) {
        handleError(err, res, next);
    }
};

export const getApplicationController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const application = await getApplicationService(
            req.user!.id,
            req.params.id as string
        );

        res.json({ application });
    } catch (err) {
        handleError(err, res, next);
    }
};


export const updateGigStatusController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const application = await updateGigStatusService(
            req.user!.id,
            req.params.id as string,
            req.body.gigStatus
        );
        res.json({ application });
    } catch (err) {
        handleError(err, res, next);
    }
};
export const updateApplicationStatusController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const application = await updateApplicationStatusService(
            req.user!.id,
            req.params.id as string,
            req.body.status
        );

        res.json({ message: 'Application status updated', application });
    } catch (err) {
        handleError(err, res, next);
    }
};

export const submitPaymentController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const application = await submitPaymentService(
            req.user!.id,
            req.params.id as string,
            {
                reference: String(req.body?.reference ?? ''),
                file: req.file,
            }
        );
        res.json({ message: 'Payment submitted', application });
    } catch (err) {
        if (req.file) cleanupUploadedFiles([req.file]);
        handleError(err, res, next);
    }
};

export const confirmPaymentController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const application = await confirmPaymentReceivedService(
            req.user!.id,
            req.params.id as string
        );
        res.json({ message: 'Payment receipt confirmed', application });
    } catch (err) {
        handleError(err, res, next);
    }
};

export const downloadAttachmentController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void | Response> => {
    try {
        const attachment = await findAttachmentForDownloadService(
            req.user!.id,
            req.params.id as string,
            req.params.attachmentId as string
        );

        const absolutePath = path.join(UPLOAD_DIR, attachment.stored_name);

        if (!fs.existsSync(absolutePath)) {
            return res.status(404).json({ error: 'Attachment file is missing' });
        }

        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.type(attachment.mime_type);

        return res.download(
            absolutePath,
            attachment.original_name,
            (err) => {
                if (err && !res.headersSent) next(err);
            }
        );
    } catch (err) {
        handleError(err, res, next);
    }
};


export const downloadPaymentProofController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void | Response> => {
    try {
        const attachment = await findPaymentProofService(
            req.user!.id,
            req.params.id as string
        );
        const absolutePath = path.join(UPLOAD_DIR, attachment.stored_name);
        if (!fs.existsSync(absolutePath)) {
            return res.status(404).json({ error: 'Payment proof file is missing' });
        }
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return res.sendFile(absolutePath);
    } catch (err) {
        handleError(err, res, next);
    }
};
