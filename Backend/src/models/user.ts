export interface UserRow {
    id: number;
    name: string;
    email: string;
    password_hash: string | null;
    role: string;
    google_id?: string | null;
    auth_provider?: string;
    reset_token_hash?: string | null;
    reset_expires_at?: string | Date | null;
    created_at?: string | Date;
}

export interface PublicUser {
    id: number;
    name: string;
    email: string;
    role: string;
}

export class User {
    id: number;
    name: string;
    email: string;
    password_hash: string | null;
    role: string;

    constructor({ id, name, email, password_hash, role }: {
        id: number;
        name: string;
        email: string;
        password_hash: string | null;
        role: string;
    }) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.password_hash = password_hash;
        this.role = role;
    }

    static fromRow(row: any): User {
        return new User({
            id: row.id,
            name: row.name,
            email: row.email,
            password_hash: row.password_hash,
            role: row.role,
        });
    }

    // Never send password_hash over the wire.
    toPublic(): PublicUser {
        return {
            id: this.id,
            name: this.name,
            email: this.email,
            role: this.role,
        };
    }
}

export default User;

