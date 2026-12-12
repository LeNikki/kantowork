import { Request, Response, NextFunction } from 'express';
import { signupService, loginService, googleLoginService } from '../services/authService';
import { signToken, EXPIRES_IN } from '../config/jwt';

export const signupController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void | Response> => {
    try {
        const { name, email, password, userRole } = req.body;
        const user = await signupService(name, email, password, userRole);

        res.status(201).json({
            message: 'User created successfully',
            user: user.toPublic(),
            token: signToken(user),
            expiresIn: EXPIRES_IN,
        });
    } catch (err: any) {
        if (err.message === 'Email already registered') {
            return res.status(409).json({ error: err.message });
        }
        next(err);
    }
};

export const loginController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void | Response> => {
    try {
        const user = await loginService(req.body.email, req.body.password);
        res.json({
            message: 'Logged in successfully',
            user: user.toPublic(),
            token: signToken(user),
            expiresIn: EXPIRES_IN,
        });
    } catch (err: any) {
        if (err.message === 'Invalid email or password') {
            return res.status(401).json({ error: err.message });
        }
        next(err);
    }
};

export const googleLoginController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void | Response> => {
    try {
        const { credential, role } = req.body ?? {};
        const user = await googleLoginService(credential, role);
        res.json({
            message: 'Logged in successfully',
            user: user.toPublic(),
            token: signToken(user),
            expiresIn: EXPIRES_IN,
        });
    } catch (err: any) {
        if (err.code === 'ROLE_REQUIRED' || err.message === 'role_required') {
            return res.status(400).json({ error: 'role_required', needsRole: true });
        }
        if (err.message === 'Invalid Google credential' || err.message === 'Missing Google credential') {
            return res.status(401).json({ error: err.message });
        }
        if (err.message === 'Email not provided by provider' || err.message === 'Email not verified by provider') {
            return res.status(400).json({ error: err.message });
        }
        next(err);
    }
};
