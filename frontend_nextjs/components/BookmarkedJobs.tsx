"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bookmark, Search } from "lucide-react";
import { useBookmarkedJobIds } from "@/lib/bookmarks";
import { fetchJobs, type JobPost } from "@/lib/jobs";
import { startConversation } from "@/lib/messages";
import type { User } from "@/lib/session";
import FreelanceJobCard from "./FreelanceJobCard";
import Navbar from "./Navbar";

export default function BookmarkedJobs({ user }: { user: User }) {
  const router = useRouter();
  const bookmarkedIds = useBookmarkedJobIds();
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [messaging, setMessaging] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;

    fetchJobs()
      .then((nextJobs) => {
        if (alive) setJobs(nextJobs);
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

  const jobsById = new Map(jobs.map((job) => [job.id, job]));
  // Keep the order in which jobs were bookmarked, newest bookmark first.
  const bookmarkedJobs = bookmarkedIds
    .map((id) => jobsById.get(id))
    .filter((job): job is JobPost => Boolean(job));

  const messageEmployer = async (job: JobPost) => {
    if (messaging !== null) return;

    setMessaging(job.id);
    try {
      const conversationId = await startConversation(job.id);
      router.push(`/messages?conversation=${conversationId}`);
    } catch (err) {
      setToast((err as Error).message);
      setMessaging(null);
    }
  };

  return (
    <div className="min-h-dvh">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Freelancer
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Bookmarked jobs
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Come back to the opportunities you saved while browsing.
          </p>
        </header>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            {error}
          </p>
        )}

        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {loading
              ? "Loading bookmarks…"
              : `${bookmarkedJobs.length} bookmarked ${bookmarkedJobs.length === 1 ? "job" : "jobs"}`}
          </p>
          <Link href="/jobs" className="text-sm font-medium text-primary hover:underline">
            Browse jobs
          </Link>
        </div>

        {loading ? (
          <div className="flex flex-col gap-4" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-xl border border-black/10 bg-surface dark:border-white/10"
              />
            ))}
          </div>
        ) : bookmarkedJobs.length ? (
          <div className="flex flex-col gap-4">
            {bookmarkedJobs.map((job) => (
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
              {bookmarkedIds.length ? (
                <Search aria-hidden className="h-7 w-7" />
              ) : (
                <Bookmark aria-hidden className="h-7 w-7" />
              )}
            </span>
            <h2 className="mt-4 text-lg font-semibold">
              {bookmarkedIds.length ? "Bookmarked jobs unavailable" : "No bookmarked jobs yet"}
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
              {bookmarkedIds.length
                ? "Those jobs may have been removed. Browse open jobs to find something else."
                : "Use the bookmark button on a job card to save it for later."}
            </p>
            <Link
              href="/jobs"
              className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-strong"
            >
              Find jobs
            </Link>
          </div>
        )}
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
