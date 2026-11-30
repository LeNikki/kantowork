"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Circle,
  MapPin,
  Pencil,
  Search,
  Sparkles,
} from "lucide-react";
import { fetchJobs, type JobPost } from "@/lib/jobs";
import { startConversation } from "@/lib/messages";
import { fetchMyProfile, type FreelancerProfile } from "@/lib/profile";
import type { User } from "@/lib/session";
import Avatar from "./Avatar";
import FreelanceJobCard from "./FreelanceJobCard";
import Navbar from "./Navbar";

function ChecklistItem({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      {done ? (
        <BadgeCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      ) : (
        <Circle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-zinc-300 dark:text-zinc-600" />
      )}
      <span className={done ? "text-zinc-500 line-through" : "text-zinc-600 dark:text-zinc-400"}>
        {children}
      </span>
    </li>
  );
}

export default function FreelancerHome({ user }: { user: User }) {
  const router = useRouter();
  const [profile, setProfile] = useState<FreelancerProfile | null>(null);
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    let alive = true;

    Promise.all([fetchMyProfile(), fetchJobs({ status: "open" })])
      .then(([nextProfile, nextJobs]) => {
        if (!alive) return;
        setProfile(nextProfile);
        setJobs(nextJobs);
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
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  const firstName = user.name.split(/\s+/)[0] || user.name;
  const completeness = profile?.completeness ?? 0;
  const skills = profile?.skills ?? [];
  const recommended = jobs.slice(0, 3);

  const messageEmployer = async (job: JobPost) => {
    try {
      const conversationId = await startConversation(job.id);
      router.push(`/messages?conversation=${conversationId}`);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  return (
    <div className="min-h-dvh">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_280px] lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-6">
            <section
              aria-label="Your freelancer profile"
              className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10 sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar name={user.name} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-zinc-500">Welcome back</p>
                  <h1 className="text-2xl font-semibold tracking-tight">{firstName}</h1>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {profile?.headline || "Add a headline so employers know what you do."}
                  </p>
                  {(profile?.location || profile?.availability) && (
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-500">
                      {profile.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin aria-hidden className="h-4 w-4" />
                          {profile.location}
                        </span>
                      )}
                      {profile.availability && <span>{profile.availability}</span>}
                    </p>
                  )}
                </div>
                <Link
                  href="/profile"
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-black/10 bg-background px-4 text-sm font-medium hover:border-primary/60 hover:text-primary dark:border-white/10"
                >
                  <Pencil aria-hidden className="h-4 w-4" />
                  Edit profile
                </Link>
              </div>

              <div className="mt-5">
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
                <p className="mt-2 text-xs text-zinc-500">
                  {completeness >= 80
                    ? "Strong profile — you're ready to apply."
                    : "A complete profile helps employers trust you faster."}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  href="/jobs"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-strong"
                >
                  <Search aria-hidden className="h-4 w-4" />
                  Find jobs
                </Link>
                <Link
                  href="/profile"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-black/10 bg-background px-5 text-sm font-medium hover:border-primary/60 hover:text-primary dark:border-white/10"
                >
                  Add skills
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </Link>
              </div>
            </section>

            <section aria-label="Your skills">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Your skills</h2>
                <Link href="/profile" className="text-sm font-medium text-primary hover:underline">
                  Manage
                </Link>
              </div>
              {skills.length ? (
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-black/10 bg-surface px-3 py-1.5 text-sm text-zinc-700 dark:border-white/10 dark:text-zinc-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-black/15 bg-surface px-5 py-6 text-sm text-zinc-600 dark:border-white/15 dark:text-zinc-400">
                  No skills yet. Add what you offer — design, code, repair, writing — so the
                  right jobs find you.
                </p>
              )}
            </section>

            <section aria-label="Recommended jobs">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">Recommended jobs</h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    Fresh openings that match the kind of work you offer.
                  </p>
                </div>
                <Link href="/jobs" className="shrink-0 text-sm font-medium text-primary hover:underline">
                  See all
                </Link>
              </div>

              {loading ? (
                <p className="rounded-xl border border-black/10 bg-surface px-5 py-8 text-center text-sm text-zinc-500 dark:border-white/10">
                  Loading jobs…
                </p>
              ) : recommended.length ? (
                <div className="flex flex-col gap-4">
                  {recommended.map((job) => (
                    <FreelanceJobCard
                      key={job.id}
                      job={job}
                      onMessage={messageEmployer}
                      onApply={() => router.push(`/jobs/${job.id}/apply`)}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center rounded-xl border border-dashed border-black/15 bg-surface px-6 py-12 text-center dark:border-white/15">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Briefcase aria-hidden className="h-7 w-7" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">No open jobs right now</h3>
                  <p className="mt-1.5 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
                    New work is posted regularly — finish your profile while you wait.
                  </p>
                </div>
              )}
            </section>
          </div>

          <aside aria-label="Freelancer tips" className="hidden md:block">
            <div className="sticky top-24 flex flex-col gap-4">
              <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">
                  <Sparkles aria-hidden className="h-4 w-4 text-primary" />
                  Stand out
                </h2>
                <ul className="flex flex-col gap-3">
                  <ChecklistItem done={Boolean(profile?.headline)}>
                    Add a clear headline
                  </ChecklistItem>
                  <ChecklistItem done={skills.length >= 3}>List at least 3 skills</ChecklistItem>
                  <ChecklistItem done={Boolean(profile?.hourlyRate)}>
                    Set your hourly rate
                  </ChecklistItem>
                  <ChecklistItem done={Boolean(profile?.portfolioUrl)}>
                    Link a portfolio or sample
                  </ChecklistItem>
                  <ChecklistItem done={Boolean(profile?.bio)}>Write a short bio</ChecklistItem>
                </ul>
              </section>

              <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                  Job hunt tip
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Apply to jobs that match skills you can prove. A portfolio link beats a long
                  list of buzzwords.
                </p>
              </section>
            </div>
          </aside>
        </div>
      </main>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
      >
        {toast && (
          <p className="composer-in rounded-lg border border-black/10 bg-background px-4 py-2.5 text-sm font-medium shadow-lg dark:border-white/10">
            {toast}
          </p>
        )}
      </div>
    </div>
  );
}
