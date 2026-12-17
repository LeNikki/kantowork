export interface FreelancerProfileProps {
    userId: number;
    headline?: string;
    bio?: string;
    skills?: string[];
    hourlyRate?: string;
    location?: string;
    availability?: string;
    experienceYears?: number;
    portfolioUrl?: string;
    gcashNumber?: string;
    updatedAt?: string | Date | null;
}

export class FreelancerProfile {
    userId: number;
    headline: string;
    bio: string;
    skills: string[];
    hourlyRate: string;
    location: string;
    availability: string;
    experienceYears: number;
    portfolioUrl: string;
    gcashNumber: string;
    updatedAt: string | Date | null;

    constructor({
        userId,
        headline = '',
        bio = '',
        skills = [],
        hourlyRate = '',
        location = '',
        availability = '',
        experienceYears = 0,
        portfolioUrl = '',
        gcashNumber = '',
        updatedAt = null,
    }: FreelancerProfileProps) {
        this.userId = userId;
        this.headline = headline;
        this.bio = bio;
        this.skills = Array.isArray(skills) ? skills : [];
        this.hourlyRate = hourlyRate;
        this.location = location;
        this.availability = availability;
        this.experienceYears = experienceYears;
        this.portfolioUrl = portfolioUrl;
        this.gcashNumber = gcashNumber;
        this.updatedAt = updatedAt;
    }

    static fromRow(row: any): FreelancerProfile {
        return new FreelancerProfile({
            userId: row.user_id,
            headline: row.headline,
            bio: row.bio,
            skills: row.skills,
            hourlyRate: row.hourly_rate,
            location: row.location,
            availability: row.availability,
            experienceYears: row.experience_years,
            portfolioUrl: row.portfolio_url,
            gcashNumber: row.gcash_number ?? '',
            updatedAt: row.updated_at,
        });
    }

    static empty(userId: number): FreelancerProfile {
        return new FreelancerProfile({ userId });
    }

    toJSON() {
        return {
            userId: this.userId,
            headline: this.headline,
            bio: this.bio,
            skills: this.skills,
            hourlyRate: this.hourlyRate,
            location: this.location,
            availability: this.availability,
            experienceYears: this.experienceYears,
            portfolioUrl: this.portfolioUrl,
            gcashNumber: this.gcashNumber,
            updatedAt: this.updatedAt,
        };
    }
}

export default FreelancerProfile;

