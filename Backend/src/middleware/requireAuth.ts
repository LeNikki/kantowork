import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../config/jwt';

export const requireAuth = (req: Request, res: Response, next: NextFunction): void | Response => {
    const header = req.get('authorization') || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    try {
        req.user = verifyToken(token);
        next();
    } catch (err: any) {
        const expired = err?.name === 'TokenExpiredError';
        return res.status(401).json({ error: expired ? 'Token expired' : 'Invalid token' });
    }
};

export default requireAuth;

