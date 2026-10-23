"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Briefcase,
  Check,
  ExternalLink,
  Link2,
  MapPin,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import {
  AVAILABILITY_OPTIONS,
  completenessOf,
  fetchMyProfile,
  saveMyProfile,
  type FreelancerProfile,
} from "@/lib/profile";
import type { User } from "@/lib/session";
import Avatar from "./Avatar";
import Navbar from "./Navbar";

const inputClass =
  "h-11 w-full rounded-lg border border-black/10 bg-background px-3 text-sm text-foreground placeholder:text-zinc-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 dark:border-white/10";

const labelClass = "mb-1 block text-sm font-medium text-foreground";

export default function FreelancerProfileForm({ user }: { user: User }) {
  const [profile, setProfile] = useState<FreelancerProfile | null>(null);
  const [skillDraft, setSkillDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;

    fetchMyProfile()
      .then((next) => {
        if (alive) setProfile(next);
      })
      .catch((err: Error) => {
        if (alive) setError(err.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  const update = <K extends keyof FreelancerProfile>(
    key: K,
    value: FreelancerProfile[K],
  ) => {
    setProfile((current) => (current ? { ...current, [key]: value } : current));
  };

  const addSkill = () => {
    if (!profile) return;

    const value = skillDraft.trim().replace(/,$/, "").trim();
    if (!value) return;

    if (value.length > 40) {
      setError("Each skill must be 40 characters or fewer");
      return;
    }

    const duplicate = profile.skills.some(
      (skill) => skill.toLowerCase() === value.toLowerCase(),
    );
    if (duplicate) {
      setSkillDraft("");
      return;
    }

    if (profile.skills.length >= 20) {
      setError("You can list up to 20 skills");
      return;
    }

    setError("");
    update("skills", [...profile.skills, value]);
    setSkillDraft("");
  };

  const onSkillKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addSkill();
    }
  };

  const removeSkill = (skill: string) => {
    if (!profile) return;
    update(
      "skills",
      profile.skills.filter((item) => item !== skill),
    );
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!profile) return;

    setError("");
    setSaving(true);

    try {
      const saved = await saveMyProfile({
        headline: profile.headline,
        bio: profile.bio,
        skills: profile.skills,
        hourlyRate: profile.hourlyRate,
        location: profile.location,
        availability: profile.availability,
        experienceYears: profile.experienceYears,
        portfolioUrl: profile.portfolioUrl,
      });

      setProfile(saved);
      setNotice("Profile saved");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const completeness = profile ? completenessOf(profile) : 0;
  // The server validates on save, but the live preview renders untrusted input
  // before then. Only make it clickable when the scheme is actually http(s).
  const safePortfolioUrl = /^https?:\/\//i.test(profile?.portfolioUrl ?? "")
    ? profile?.portfolioUrl
    : "";

  return (
    <div className="min-h-dvh">
      <Navbar user={user} unreadMessages={0} unreadNotifications={0} />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-foreground dark:text-zinc-400"
          >
            <ArrowLeft aria-hidden className="h-4 w-4" />
            Back to dashboard
          </Link>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            Your freelancer profile
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            This is what employers see when they consider you. Be specific and show proof.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            {error}
          </p>
        )}

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="h-96 animate-pulse rounded-xl border border-black/10 bg-surface dark:border-white/10" />
            <div className="hidden h-72 animate-pulse rounded-xl border border-black/10 bg-surface lg:block dark:border-white/10" />
          </div>
        ) : !profile ? (
          <p className="rounded-xl border border-dashed border-black/15 bg-surface px-6 py-12 text-center text-sm text-zinc-600 dark:border-white/15 dark:text-zinc-400">
            Could not load your profile. Refresh the page to try again.
          </p>
        ) : (
          <form
            onSubmit={submit}
            className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
          >
            <div className="flex min-w-0 flex-col gap-5">
              <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">The basics</h2>
                  <span className="text-sm text-zinc-500">{completeness}% complete</span>
                </div>

                <div className="mt-4 flex flex-col gap-4">
                  <div>
                    <label htmlFor="profile-headline" className={labelClass}>
                      Headline
                    </label>
                    <input
                      id="profile-headline"
                      value={profile.headline}
                      onChange={(e) => update("headline", e.target.value)}
                      placeholder="e.g. Flutter developer for small business apps"
                      maxLength={120}
                      className={inputClass}
                    />
                    <p className="mt-1 text-xs text-zinc-500">
                      One line that says what you do and who you help.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="profile-bio" className={labelClass}>
                      About you
                    </label>
                    <textarea
                      id="profile-bio"
                      value={profile.bio}
                      onChange={(e) => update("bio", e.target.value)}
                      rows={5}
                      maxLength={2000}
                      placeholder="Describe your experience, the work you enjoy, and what a client can expect from you."
                      className={`${inputClass} h-auto resize-y py-3 leading-relaxed`}
                    />
                    <p className="mt-1 text-right text-xs text-zinc-500">
                      {profile.bio.length}/2000
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10 sm:p-6">
                <h2 className="text-lg font-semibold">Skills you offer</h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Add tools, services, or outcomes. Press Enter or comma after each one.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {profile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-sm text-primary-strong dark:text-primary"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="rounded-full p-0.5 hover:bg-primary/20"
                      >
                        <X aria-hidden className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                  {profile.skills.length === 0 && (
                    <span className="text-sm text-zinc-500">
                      No skills yet — start with the ones you want to be hired for.
                    </span>
                  )}
                </div>

                <div className="mt-4 flex gap-2">
                  <input
                    value={skillDraft}
                    onChange={(e) => setSkillDraft(e.target.value)}
                    onKeyDown={onSkillKeyDown}
                    placeholder="e.g. Flutter, bookkeeping, house painting"
                    maxLength={40}
                    aria-label="Add a skill"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={addSkill}
                    className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-black/10 bg-background px-4 text-sm font-medium hover:border-primary/60 hover:text-primary dark:border-white/10"
                  >
                    <Plus aria-hidden className="h-4 w-4" />
                    Add
                  </button>
                </div>
                <p className="mt-1 text-xs text-zinc-500">{profile.skills.length}/20 skills</p>
              </section>

              <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10 sm:p-6">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  Credibility
                  <BadgeCheck aria-hidden className="h-4 w-4 text-primary" />
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Proof beats adjectives. Link work people can actually open.
                </p>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="profile-experience" className={labelClass}>
                      Years of experience
                    </label>
                    <input
                      id="profile-experience"
                      type="number"
                      min={0}
                      max={60}
                      value={profile.experienceYears}
                      onChange={(e) =>
                        update("experienceYears", Math.max(0, Number(e.target.value) || 0))
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="profile-portfolio" className={labelClass}>
                      Portfolio or sample link
                    </label>
                    <div className="relative">
                      <Link2
                        aria-hidden
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                      />
                      <input
                        id="profile-portfolio"
                        type="url"
                        value={profile.portfolioUrl}
                        onChange={(e) => update("portfolioUrl", e.target.value)}
                        placeholder="https://your-work.com"
                        maxLength={255}
                        className={`${inputClass} pl-9`}
                      />
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10 sm:p-6">
                <h2 className="text-lg font-semibold">Work preferences</h2>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="profile-rate" className={labelClass}>
                      Rate
                    </label>
                    <div className="relative">
                      <Banknote
                        aria-hidden
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                      />
                      <input
                        id="profile-rate"
                        value={profile.hourlyRate}
                        onChange={(e) => update("hourlyRate", e.target.value)}
                        placeholder="e.g. ₱800 / hour"
                        maxLength={50}
                        className={`${inputClass} pl-9`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="profile-location" className={labelClass}>
                      Location
                    </label>
                    <div className="relative">
                      <MapPin
                        aria-hidden
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                      />
                      <input
                        id="profile-location"
                        value={profile.location}
                        onChange={(e) => update("location", e.target.value)}
                        placeholder="e.g. Cebu City"
                        maxLength={120}
                        className={`${inputClass} pl-9`}
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="profile-availability" className={labelClass}>
                      Availability
                    </label>
                    <select
                      id="profile-availability"
                      value={profile.availability}
                      onChange={(e) => update("availability", e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Not specified</option>
                      {AVAILABILITY_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              <div className="flex flex-wrap items-center justify-end gap-3 rounded-xl border border-black/10 bg-surface p-4 dark:border-white/10">
                <Link
                  href="/"
                  className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-zinc-600 hover:text-foreground dark:text-zinc-400"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-white hover:bg-primary-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save profile"}
                </button>
              </div>
            </div>

            <aside aria-label="Profile preview" className="hidden lg:block">
              <div className="sticky top-24 flex flex-col gap-4">
                <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Employer preview
                  </p>

                  <div className="flex items-center gap-3">
                    <Avatar name={user.name} size="lg" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{user.name}</p>
                      <p className="truncate text-sm text-zinc-500">
                        {profile.headline || "Your headline appears here"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {profile.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin aria-hidden className="h-4 w-4 text-zinc-400" />
                        {profile.location}
                      </span>
                    )}
                    {profile.hourlyRate && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        <Banknote aria-hidden className="h-4 w-4 text-primary" />
                        {profile.hourlyRate}
                      </span>
                    )}
                    {profile.experienceYears > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        <Briefcase aria-hidden className="h-4 w-4 text-zinc-400" />
                        {profile.experienceYears} yrs experience
                      </span>
                    )}
                  </div>

                  {profile.bio && (
                    <p className="mt-4 line-clamp-5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {profile.bio}
                    </p>
                  )}

                  {profile.skills.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {profile.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full bg-background px-2.5 py-1 text-xs text-zinc-600 dark:text-zinc-400"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {safePortfolioUrl && (
                    <a
                      href={safePortfolioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                    >
                      View portfolio
                      <ExternalLink aria-hidden className="h-3.5 w-3.5" />
                    </a>
                  )}
                </section>

                <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">Profile strength</span>
                    <span className="text-zinc-500">{completeness}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-300"
                      style={{ width: `${completeness}%` }}
                    />
                  </div>
                  <ul className="mt-4 flex flex-col gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                    <li className="flex items-center gap-2">
                      {profile.headline ? (
                        <Check aria-hidden className="h-4 w-4 text-primary" />
                      ) : (
                        <span aria-hidden className="h-4 w-4 rounded-full border border-black/15 dark:border-white/15" />
                      )}
                      Headline
                    </li>
                    <li className="flex items-center gap-2">
                      {profile.skills.length >= 3 ? (
                        <Check aria-hidden className="h-4 w-4 text-primary" />
                      ) : (
                        <span aria-hidden className="h-4 w-4 rounded-full border border-black/15 dark:border-white/15" />
                      )}
                      At least 3 skills
                    </li>
                    <li className="flex items-center gap-2">
                      {profile.portfolioUrl ? (
                        <Check aria-hidden className="h-4 w-4 text-primary" />
                      ) : (
                        <span aria-hidden className="h-4 w-4 rounded-full border border-black/15 dark:border-white/15" />
                      )}
                      Work sample
                    </li>
                  </ul>
                </section>

                <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <Sparkles aria-hidden className="h-4 w-4 text-primary" />
                    Why it matters
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    Profiles with a headline, three skills, and a sample get replies far more
                    often than empty ones.
                  </p>
                </section>
              </div>
            </aside>
          </form>
        )}
      </main>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
      >
        {notice && (
          <p className="composer-in rounded-lg border border-black/10 bg-background px-4 py-2.5 text-sm font-medium shadow-lg dark:border-white/10">
            {notice}
          </p>
        )}
      </div>
    </div>
  );
}
