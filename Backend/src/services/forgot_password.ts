import crypto from 'crypto';
import bcrypt from 'bcrypt';
import * as userQueries from '../db/queries/userQueries';
import { sendMail } from '../config/mailer';

const SALT_ROUNDS = 10;
export const RESET_TOKEN_TTL_MINUTES = 60;

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const generateRawToken = (): string => crypto.randomBytes(32).toString('hex');

const hashToken = (rawToken: string): string =>
    crypto.createHash('sha256').update(rawToken).digest('hex');

const isExpired = (expiresAt: string | Date): boolean =>
    new Date(expiresAt).getTime() <= Date.now();

export const requestPasswordResetService = async (email: string): Promise<void> => {
    const result = await userQueries.findByEmail(email);

    if (result.rows.length === 0) return;

    const user = result.rows[0];
    const rawToken = generateRawToken();
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

    await userQueries.setResetToken(user.id, hashToken(rawToken), expiresAt);

    const resetUrl = `${FRONTEND_URL}/reset-password?token=${rawToken}`;

    await sendMail({
        to: user.email,
        subject: 'Reset your KantoWork password',
        text: [
            `Hi ${user.name},`,
            '',
            'Someone asked to reset the password for your KantoWork account.',
            'Open this link to choose a new one:',
            '',
            resetUrl,
            '',
            `This link expires in ${RESET_TOKEN_TTL_MINUTES} minutes and can only be used once.`,
            'If this was not you, ignore this email and your password stays as it is.',
            '',
            '-- KantoWork',
        ].join('\n'),
    });
};

export const resetPasswordService = async (
    rawToken: string,
    newPassword: string
): Promise<{ id: number }> => {
    const result = await userQueries.findByResetTokenHash(hashToken(rawToken));

    if (result.rows.length === 0) {
        throw new Error('This reset link is invalid or has already been used');
    }

    const user = result.rows[0];

    if (isExpired(user.reset_expires_at)) {
        await userQueries.setResetToken(user.id, null, null);
        throw new Error('This reset link has expired. Please request a new one');
    }

    const password_hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await userQueries.updatePasswordAndClearReset(user.id, password_hash);

    return { id: user.id };
};

