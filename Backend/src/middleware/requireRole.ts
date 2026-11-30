import { Request, Response, NextFunction } from 'express';

export const requireRole = (...roles: string[]) => (
    req: Request,
    res: Response,
    next: NextFunction
): void | Response => {
    if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    if (!roles.includes(req.user.role)) {
        return res.status(403).json({ error: 'You do not have access to this action' });
    }

    next();
};

export default requireRole;

