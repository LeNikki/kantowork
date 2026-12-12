import pool from '../../db';
import { QueryResult } from 'pg';

export const createUser = (
    name: string,
    email: string,
    password_hash: string | null,
    role: string
): Promise<QueryResult> => {
    return pool.query(
        `INSERT INTO kantowork.users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4) RETURNING *
        `,
        [name, email, password_hash, role]
    );
};

export const createSocialUser = (
    name: string,
    email: string,
    role: string,
    googleId: string
): Promise<QueryResult> => {
    return pool.query(
        `INSERT INTO kantowork.users (name, email, password_hash, role, auth_provider, google_id)
         VALUES ($1, $2, NULL, $3, 'google', $4) RETURNING *`,
        [name, email, role, googleId]
    );
};

export const findByGoogleId = (googleId: string): Promise<QueryResult> => {
    return pool.query(
        `SELECT * FROM kantowork.users WHERE google_id = $1`,
        [googleId]
    );
};

export const linkGoogleId = (id: number | string, googleId: string): Promise<QueryResult> => {
    return pool.query(
        `UPDATE kantowork.users SET google_id = $2 WHERE id = $1 RETURNING *`,
        [id, googleId]
    );
};

export const findByEmail = (email: string): Promise<QueryResult> => {
    return pool.query(
        `SELECT * FROM kantowork.users WHERE email = $1`,
        [email]
    );
};

export const findById = (id: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT * FROM kantowork.users WHERE id = $1`,
        [id]
    );
};

// Any live reset request replaces the previous one, so an old email that was
// already sitting in someone's inbox stops working the moment they ask again.
// Setting the hash and the expiry together keeps the two from ever disagreeing.
export const setResetToken = (
    id: number | string,
    reset_token_hash: string | null,
    reset_expires_at: Date | null
): Promise<QueryResult> => {
    return pool.query(
        `UPDATE kantowork.users
            SET reset_token_hash = $2, reset_expires_at = $3
          WHERE id = $1
          RETURNING *`,
        [id, reset_token_hash, reset_expires_at]
    );
};

export const findByResetTokenHash = (reset_token_hash: string): Promise<QueryResult> => {
    return pool.query(
        `SELECT * FROM kantowork.users WHERE reset_token_hash = $1`,
        [reset_token_hash]
    );
};

// Clear the token in the same statement that swaps the password, so a used or
// expired link cannot be replayed. No WHERE on the token: the row is already
// identified by id and the token must be cleared even if it had expired.
export const updatePasswordAndClearReset = (
    id: number | string,
    password_hash: string
): Promise<QueryResult> => {
    return pool.query(
        `UPDATE kantowork.users
            SET password_hash = $2, reset_token_hash = NULL, reset_expires_at = NULL
          WHERE id = $1
          RETURNING *`,
        [id, password_hash]
    );
};

