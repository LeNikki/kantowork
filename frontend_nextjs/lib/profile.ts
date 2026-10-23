import { api } from "@/lib/api";

export type FreelancerProfile = {
  userId: number;
  headline: string;
  bio: string;
  skills: string[];
  hourlyRate: string;
  location: string;
  availability: string;
  experienceYears: number;
  portfolioUrl: string;
  completeness: number;
  updatedAt: string | null;
};

export type ProfileInput = Omit<
  FreelancerProfile,
  "userId" | "completeness" | "updatedAt"
>;

export const AVAILABILITY_OPTIONS = [
  "Full-time",
  "Part-time",
  "Contract",
  "Open to offers",
] as const;

// Mirrors Backend/services/profileService.js. The API sends the real number on
// load/save; this keeps the meter moving while the user edits, before saving.
export function completenessOf(profile: ProfileInput): number {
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
}

export async function fetchMyProfile(): Promise<FreelancerProfile> {
  const data = await api<{ profile: FreelancerProfile }>("/api/profile/me");

  return data.profile;
}

export async function saveMyProfile(
  input: ProfileInput,
): Promise<FreelancerProfile> {
  const data = await api<{ message: string; profile: FreelancerProfile }>(
    "/api/profile/me",
    input,
    { method: "PUT" },
  );

  return data.profile;
}
