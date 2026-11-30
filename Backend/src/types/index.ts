export interface JwtUserPayload {
    id: number;
    role: 'employer' | 'freelancer' | 'admin' | string;
    iat?: number;
    exp?: number;
}

declare global {
    namespace Express {
        interface Request {
            user?: JwtUserPayload;
        }
    }
}
