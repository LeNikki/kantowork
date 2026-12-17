import pool from '../../db';
import { QueryResult } from 'pg';
import { FreelancerProfile } from '../../models/freelancerProfile';

export const findByUserId = (userId: number | string): Promise<QueryResult> => {
    return pool.query(
        `SELECT * FROM kantowork.freelancer_profiles WHERE user_id = $1`,
        [userId]
    );
};

export const upsertProfile = (
    userId: number | string,
    profile: FreelancerProfile
): Promise<QueryResult> => {
    return pool.query(
        `INSERT INTO kantowork.freelancer_profiles
            (user_id, headline, bio, skills, hourly_rate, location,
             availability, experience_years, portfolio_url, gcash_number)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (user_id) DO UPDATE SET
            headline         = EXCLUDED.headline,
            bio              = EXCLUDED.bio,
            skills           = EXCLUDED.skills,
            hourly_rate      = EXCLUDED.hourly_rate,
            location         = EXCLUDED.location,
            availability     = EXCLUDED.availability,
            experience_years = EXCLUDED.experience_years,
            portfolio_url    = EXCLUDED.portfolio_url,
            gcash_number     = EXCLUDED.gcash_number,
            updated_at       = NOW()
         RETURNING *`,
        [
            userId,
            profile.headline,
            profile.bio,
            profile.skills,
            profile.hourlyRate,
            profile.location,
            profile.availability,
            profile.experienceYears,
            profile.portfolioUrl,
            profile.gcashNumber ?? '',
        ]
    );
};

