import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer, { FileFilterCallback } from 'multer';
import { Request, Response, NextFunction } from 'express';

export const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB per file
export const MAX_FILES = 5;
export const MAX_FILE_LABEL = '15 MB';
export const TRANSPORT_FILE_LIMIT = 20 * 1024 * 1024;

// Private storage in Backend/uploads/applications
export const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'applications');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const ALLOWED_TYPES: Record<string, string[]> = {
    '.png': ['image/png', 'application/octet-stream'],
    '.jpg': ['image/jpeg', 'application/octet-stream'],
    '.jpeg': ['image/jpeg', 'application/octet-stream'],
    '.webp': ['image/webp', 'application/octet-stream'],
    '.pdf': ['application/pdf'],
    '.doc': ['application/msword', 'application/octet-stream'],
    '.docx': [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/octet-stream',
    ],
    '.txt': ['text/plain', 'application/octet-stream'],
    '.rtf': ['application/rtf', 'text/rtf', 'application/octet-stream'],
    '.odt': [
        'application/vnd.oasis.opendocument.text',
        'application/octet-stream',
    ],
};

export const allowedExtensions = Object.keys(ALLOWED_TYPES);
export const allowedLabel = 'PDF, DOC, DOCX, TXT, RTF, or ODT';

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${crypto.randomUUID()}${ext}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: TRANSPORT_FILE_LIMIT, files: MAX_FILES },
    fileFilter: (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const mime = (file.mimetype || '').toLowerCase();
        const mimes = ALLOWED_TYPES[ext];

        if (!mimes) {
            return cb(
                new Error(
                    `"${file.originalname}" is not supported. Attach a ${allowedLabel} file.`
                )
            );
        }

        if (mime && !mimes.includes(mime)) {
            return cb(
                new Error(
                    `"${file.originalname}" does not look like a valid ${ext.slice(1).toUpperCase()} file.`
                )
            );
        }

        cb(null, true);
    },
});

export const cleanupUploadedFiles = (files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] } | any) => {
    if (!files) return;
    const list: Express.Multer.File[] = Array.isArray(files)
        ? files
        : Object.values(files).flat() as Express.Multer.File[];

    for (const file of list) {
        if (file?.path) {
            fs.unlink(file.path, () => {
                // Best-effort: a leftover temp file must not mask the API error.
            });
        }
    }
};

export const handleApplicationUpload = (req: Request, res: Response, next: NextFunction): void => {
    upload.array('attachments', MAX_FILES)(req, res, (err: any) => {
        if (!err) return next();

        cleanupUploadedFiles(req.files as Express.Multer.File[]);

        if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                res.status(413).json({
                    error: `Each file must be ${MAX_FILE_LABEL} or smaller.`,
                });
                return;
            }

            if (
                err.code === 'LIMIT_FILE_COUNT' ||
                err.code === 'LIMIT_UNEXPECTED_FILE'
            ) {
                res.status(400).json({
                    error: `You can attach up to ${MAX_FILES} files.`,
                });
                return;
            }

            res.status(400).json({ error: err.message });
            return;
        }

        res.status(400).json({
            error: err.message || 'Upload failed. Please try again.',
        });
    });
};

export const isAllowedExtension = (filename: string): boolean => {
    const ext = path.extname(filename).toLowerCase();
    return Boolean(ALLOWED_TYPES[ext]);
};


const paymentProofUpload = multer({
    storage,
    limits: { fileSize: TRANSPORT_FILE_LIMIT, files: 1 },
    fileFilter: (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const mime = (file.mimetype || '').toLowerCase();
        const mimes = ALLOWED_TYPES[ext];
        if (!mimes) {
            return cb(new Error(`"${file.originalname}" is not supported. Attach an image or PDF file.`));
        }
        if (mime && !mimes.includes(mime)) {
            return cb(new Error(`"${file.originalname}" does not look like a valid ${ext.slice(1).toUpperCase()} file.`));
        }
        cb(null, true);
    },
});

export const handlePaymentProofUpload = (req: Request, res: Response, next: NextFunction): void => {
    paymentProofUpload.single('proof')(req, res, (err: any) => {
        if (!err) return next();
        if (req.file) cleanupUploadedFiles([req.file as Express.Multer.File]);
        if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                res.status(413).json({ error: `File must be ${MAX_FILE_LABEL} or smaller.` });
                return;
            }
            res.status(400).json({ error: err.message });
            return;
        }
        res.status(400).json({ error: err.message || 'Upload failed. Please try again.' });
    });
};
