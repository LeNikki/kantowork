import express, { Request, Response, NextFunction } from 'express';

const router = express.Router();

/* GET service info. */
router.get('/', (req: Request, res: Response, next: NextFunction) => {
    res.json({
        name: 'kantowork-api',
        endpoints: [
            'GET  /api/health',
            'POST /api/auth/signup',
            'POST /api/auth/login',
            'GET  /api/profile/me',
            'PUT  /api/profile/me',
            'GET  /api/jobs',
            'GET  /api/jobs/:id',
            'POST /api/jobs',
            'GET  /api/messages/conversations',
            'POST /api/messages/conversations',
            'GET  /api/messages/conversations/:id',
            'POST /api/messages/conversations/:id/messages',
            'GET  /api/messages/unread-count',
            'POST /api/applications',
            'GET  /api/applications/job/:jobId',
            'GET  /api/applications/:id',
            'PATCH /api/applications/:id/status',
            'GET  /api/applications/:id/attachments/:attachmentId',
            'GET  /api/notifications',
            'GET  /api/notifications/unread-count',
            'PATCH /api/notifications/:id/read',
            'POST /api/notifications/read-all',
            'GET  /api/users',
        ],
    });
});

export default router;

