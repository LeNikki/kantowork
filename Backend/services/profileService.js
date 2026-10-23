const profileQueries = require('../db/queries/profileQueries');
const FreelancerProfile = require('../models/freelancerProfile');

const MAX_SKILLS = 20;

// Weighted so the UI can show one honest number instead of a vague "profile
// incomplete" nudge. Fields that actually help an employer judge credibility
// (skills, bio, portfolio) carry the most weight.
const completenessOf = (profile) => {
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

// The DB column is TEXT[], and duplicates or blank chips are easy to create in
// the UI. Normalizing here keeps every reader from having to defend against it.
const normalizeSkills = (skills) => {
    if (!Array.isArray(skills)) return [];

    const seen = new Set();
    const clean = [];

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

const withCompleteness = (profile) => ({
    ...profile.toJSON(),
    completeness: completenessOf(profile),
});

const getProfileService = async (userId) => {
    const result = await profileQueries.findByUserId(userId);

    const profile = result.rows.length
        ? FreelancerProfile.fromRow(result.rows[0])
        : FreelancerProfile.empty(userId);

    return withCompleteness(profile);
};

const saveProfileService = async (userId, input) => {
    const profile = new FreelancerProfile({
        userId,
        headline: (input.headline ?? '').trim(),
        bio: (input.bio ?? '').trim(),
        skills: normalizeSkills(input.skills),
        hourlyRate: (input.hourlyRate ?? '').trim(),
        location: (input.location ?? '').trim(),
        availability: (input.availability ?? '').trim(),
        experienceYears: Number.isInteger(input.experienceYears)
            ? input.experienceYears
            : 0,
        portfolioUrl: (input.portfolioUrl ?? '').trim(),
    });

    const result = await profileQueries.upsertProfile(userId, profile);

    return withCompleteness(FreelancerProfile.fromRow(result.rows[0]));
};

module.exports = {
    getProfileService,
    saveProfileService,
    completenessOf,
};
