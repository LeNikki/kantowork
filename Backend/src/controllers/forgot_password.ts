import { Request, Response, NextFunction } from 'express';
import {
    requestPasswordResetService,
    resetPasswordService,
} from '../services/forgot_password';

export const forgotPasswordController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        await requestPasswordResetService(req.body.email);
        res.json({
            message: 'If an account exists for that email, a reset link is on its way',
        });
    } catch (err) {
        next(err);
    }
};

export const resetPasswordController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void | Response> => {
    try {
        await resetPasswordService(req.body.token, req.body.password);
        res.json({ message: 'Password updated. You can now log in' });
    } catch (err: any) {
        if (
            err.message === 'This reset link is invalid or has already been used' ||
            err.message === 'This reset link has expired. Please request a new one'
        ) {
            return res.status(400).json({ error: err.message });
        }
        next(err);
    }
};

