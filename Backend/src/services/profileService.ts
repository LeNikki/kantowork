import * as profileQueries from '../db/queries/profileQueries';
import { FreelancerProfile } from '../models/freelancerProfile';

const MAX_SKILLS = 20;

export const completenessOf = (profile: FreelancerProfile): number => {
    let score = 0;

    if (profile.headline.trim()) score += 20;

    if (profile.bio.trim().length >= 40) score += 20;
    else if (profile.bio.trim()) score += 10;

    if (profile.skills.length >= 3) score += 25;
    else if (profile.skills.length > 0) score += 10;

    if (profile.hourlyRate.trim()) score += 15;
    if (profile.location.trim()) score += 10;
    if (profile.portfolioUrl.trim()) score += 10;

    return Math.min(100, score);
};

export const normalizeSkills = (skills: any): string[] => {
    if (!Array.isArray(skills)) return [];

    const seen = new Set<string>();
    const clean: string[] = [];

    for (const skill of skills) {
        if (typeof skill !== 'string') continue;
        const value = skill.trim();
        if (!value) continue;

        const key = value.toLowerCase();
        if (seen.has(key)) continue;

        seen.add(key);
        clean.push(value);
        if (clean.length === MAX_SKILLS) break;
    }

    return clean;
};

export const withCompleteness = (profile: FreelancerProfile) => ({
    ...profile.toJSON(),
    completeness: completenessOf(profile),
});

export const getProfileService = async (userId: number | string) => {
    const result = await profileQueries.findByUserId(userId);

    const profile = result.rows.length
        ? FreelancerProfile.fromRow(result.rows[0])
        : FreelancerProfile.empty(Number(userId));

    return withCompleteness(profile);
};

export interface SaveProfileInput {
    headline?: string;
    bio?: string;
    skills?: string[];
    hourlyRate?: string;
    location?: string;
    availability?: string;
    experienceYears?: number;
    portfolioUrl?: string;
    gcashNumber?: string;
}

export const saveProfileService = async (
    userId: number | string,
    input: SaveProfileInput
) => {
    const profile = new FreelancerProfile({
        userId: Number(userId),
        headline: (input.headline ?? '').trim(),
        bio: (input.bio ?? '').trim(),
        skills: normalizeSkills(input.skills),
        hourlyRate: (input.hourlyRate ?? '').trim(),
        location: (input.location ?? '').trim(),
        availability: (input.availability ?? '').trim(),
        experienceYears: Number.isInteger(input.experienceYears)
            ? (input.experienceYears as number)
            : 0,
        portfolioUrl: (input.portfolioUrl ?? '').trim(),
        gcashNumber: (input.gcashNumber ?? '').trim(),
    });

    const result = await profileQueries.upsertProfile(userId, profile);

    return withCompleteness(FreelancerProfile.fromRow(result.rows[0]));
};

