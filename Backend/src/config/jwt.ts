import jwt from 'jsonwebtoken';
import { JwtUserPayload } from '../types';

if (!process.env.JWT_SECRET) {
    throw new Error(
        'JWT_SECRET is not set - add it to your Render service Environment variables (or .env locally)'
    );
}

export const EXPIRES_IN = '7d';

export const signToken = (user: { id: number | string; role: string }): string =>
    jwt.sign(
        { id: user.id, role: user.role },
        process.env.JWT_SECRET as string,
        { expiresIn: EXPIRES_IN }
    );

export const verifyToken = (token: string): JwtUserPayload =>
    jwt.verify(token, process.env.JWT_SECRET as string) as unknown as JwtUserPayload;

