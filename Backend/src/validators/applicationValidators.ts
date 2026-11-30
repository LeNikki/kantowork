import { body, param, validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';
import { cleanupUploadedFiles } from '../middleware/applicationUpload';

export const APPLICATION_STATUSES = [
    'pending',
    'reviewing',
    'shortlisted',
    'approved',
    'rejected',
];

export const applicationIdValidator = [
    param('id')
        .isInt({ min: 1 })
        .withMessage('Invalid application id')
        .toInt(),
];

export const attachmentIdValidator = [
    param('attachmentId')
        .isInt({ min: 1 })
        .withMessage('Invalid attachment id')
        .toInt(),
];

export const jobIdParamValidator = [
    param('jobId')
        .isInt({ min: 1 })
        .withMessage('Invalid job id')
        .toInt(),
];

export const createApplicationValidator = [
    body('jobId')
        .isInt({ min: 1 })
        .withMessage('A valid job id is required')
        .toInt(),

    body('coverLetter')
        .isString()
        .trim()
        .isLength({ min: 20, max: 5000 })
        .withMessage('Your application letter must be between 20 and 5000 characters'),
];

export const updateStatusValidator = [
    body('status')
        .isIn(APPLICATION_STATUSES)
        .withMessage('Choose a valid application status'),
];

export const validateApplicationCreate = (
    req: Request,
    res: Response,
    next: NextFunction
): void | Response => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        cleanupUploadedFiles(req.files);
        return res.status(400).json({ errors: errors.array() });
    }

    next();
};

