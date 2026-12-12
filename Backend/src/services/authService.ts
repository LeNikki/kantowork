import bcrypt from 'bcrypt';
import { User } from '../models/user';
import * as userQueries from '../db/queries/userQueries';

const SALT_ROUNDS = 10;

export const signupService = async (
    name: string,
    email: string,
    password: string,
    role: string
): Promise<User> => {
    const existingUser = await userQueries.findByEmail(email);
    if (existingUser.rows.length > 0) {
        throw new Error('Email already registered');
    }
    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = await userQueries.createUser(name, email, password_hash, role);

    return User.fromRow(result.rows[0]);
};

export const loginService = async (
    email: string,
    password: string
): Promise<User> => {
    const result = await userQueries.findByEmail(email);
    if (result.rows.length === 0) {
        throw new Error('Invalid email or password');
    }
    const user = result.rows[0];
    if (!user.password_hash) {
        // Social-only account: there is no password to compare.
        throw new Error('Invalid email or password');
    }
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
        throw new Error('Invalid email or password');
    }
    return User.fromRow(user);
};

type SocialProfile = {
    provider: 'google';
    providerId: string;
    email: string;
    name: string;
    emailVerified: boolean;
};

const allowedRoles = new Set(['employer', 'freelancer']);

function normalizeRole(role: unknown): string | null {
    if (typeof role !== 'string') return null;
    const r = role.trim().toLowerCase();
    return allowedRoles.has(r) ? r : null;
}

function fallbackName(email: string): string {
    const local = (email.split('@')[0] || 'User').trim();
    return local.slice(0, 50) || 'User';
}

async function findOrCreateSocialUser(
    profile: SocialProfile,
    requestedRole?: unknown
): Promise<User> {
    const { providerId, email, name, emailVerified } = profile;

    const byProvider = await userQueries.findByGoogleId(providerId);
    if (byProvider.rows.length > 0) {
        return User.fromRow(byProvider.rows[0]);
    }

    if (!email) {
        throw new Error('Email not provided by provider');
    }
    if (!emailVerified) {
        throw new Error('Email not verified by provider');
    }

    const byEmail = await userQueries.findByEmail(email);
    if (byEmail.rows.length > 0) {
        const existing = byEmail.rows[0];
        // Link the provider to the existing account so future logins are direct.
        // Only link when the email is verified (checked above) to avoid account takeover.
        const linked = await userQueries.linkGoogleId(existing.id, providerId);
        return User.fromRow(linked.rows[0] ?? existing);
    }

    const role = normalizeRole(requestedRole);
    if (!role) {
        const err: any = new Error('role_required');
        err.code = 'ROLE_REQUIRED';
        throw err;
    }

    const safeName = (name || '').trim().slice(0, 50) || fallbackName(email);
    const created = await userQueries.createSocialUser(safeName, email, role, providerId);
    return User.fromRow(created.rows[0]);
}

function getGoogleAudiences(): string[] {
    const raw = process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
    return raw.split(',').map(s => s.trim()).filter(Boolean);
}

export const googleLoginService = async (
    credential: string,
    requestedRole?: unknown
): Promise<User> => {
    if (!credential || typeof credential !== 'string') {
        throw new Error('Missing Google credential');
    }

    // Verify the ID token via Google's tokeninfo endpoint. This validates the
    // signature and expiry on Google's side; we still enforce audience and email.
    const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    if (!resp.ok) {
        throw new Error('Invalid Google credential');
    }
    const payload = await resp.json() as any;

    const audiences = getGoogleAudiences();
    if (audiences.length > 0 && !audiences.includes(payload.aud)) {
        throw new Error('Invalid Google credential');
    }

    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    const emailVerified = payload.email_verified === true || payload.email_verified === 'true';
    const name = typeof payload.name === 'string' ? payload.name : '';
    const sub = typeof payload.sub === 'string' ? payload.sub : '';
    if (!sub) {
        throw new Error('Invalid Google credential');
    }

    return findOrCreateSocialUser(
        { provider: 'google', providerId: sub, email, name, emailVerified },
        requestedRole
    );
};
