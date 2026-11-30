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
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
        throw new Error('Invalid email or password');
    }
    return User.fromRow(user);
};

