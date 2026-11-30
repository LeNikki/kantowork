"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Filter, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import {
  fetchJobs,
  JOB_CATEGORIES,
  type JobArrangement,
  type JobPost,
} from "@/lib/jobs";
import { startConversation } from "@/lib/messages";
import type { User } from "@/lib/session";
import FreelanceJobCard from "./FreelanceJobCard";
import Navbar from "./Navbar";

export default function JobSearch({
  user,
  initialQuery = "",
}: {
  user: User;
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("");
  const [arrangement, setArrangement] = useState<JobArrangement | "">("");
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [messaging, setMessaging] = useState<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    // Debounce so typing does not fire a request per keystroke. The cancelled
    // flag also stops an older, slower response from overwriting a newer one.
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");

      fetchJobs({
        q: query,
        category: category || undefined,
        arrangement: arrangement || undefined,
        status: "open",
      })
        .then((nextJobs) => {
          if (!cancelled) setJobs(nextJobs);
        })
        .catch((err: Error) => {
          if (!cancelled) setError(err.message);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, category, arrangement]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  const hasFilters = Boolean(query.trim() || category || arrangement);
  const clearFilters = () => {
    setQuery("");
    setCategory("");
    setArrangement("");
  };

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

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Find work</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Search open jobs by title, skill, category, or work setup.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_280px] lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-5">
            <section
              aria-label="Job filters"
              className="rounded-xl border border-black/10 bg-surface p-4 dark:border-white/10"
            >
              <div className="flex flex-col gap-3">
                <div className="relative">
                  <Search
                    aria-hidden
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search jobs, skills, or categories..."
                    aria-label="Search jobs"
                    className="h-11 w-full rounded-lg border border-black/10 bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-zinc-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 dark:border-white/10"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div>
                    <label
                      htmlFor="job-search-category"
                      className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-500"
                    >
                      <Filter aria-hidden className="h-3.5 w-3.5" />
                      Category
                    </label>
                    <select
                      id="job-search-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="h-11 w-full rounded-lg border border-black/10 bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 dark:border-white/10"
                    >
                      <option value="">All categories</option>
                      {JOB_CATEGORIES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      <SlidersHorizontal aria-hidden className="h-3.5 w-3.5" />
                      Setup
                    </span>
                    <div
                      role="group"
                      aria-label="Work arrangement"
                      className="inline-flex h-11 items-center gap-1 rounded-lg border border-black/10 bg-background p-1 dark:border-white/10"
                    >
                      {(["", "Remote", "On-site"] as const).map((option) => (
                        <button
                          key={option || "all"}
                          type="button"
                          aria-pressed={arrangement === option}
                          onClick={() => setArrangement(option)}
                          className={`h-8 rounded-md px-3 text-sm font-medium transition-colors ${
                            arrangement === option
                              ? "bg-primary text-white"
                              : "text-zinc-600 hover:text-foreground dark:text-zinc-400"
                          }`}
                        >
                          {option || "All"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-foreground"
                  >
                    <X aria-hidden className="h-3.5 w-3.5" />
                    Clear filters
                  </button>
                )}
              </div>
            </section>

            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {loading ? "Searching…" : `${jobs.length} open ${jobs.length === 1 ? "job" : "jobs"}`}
              </p>
              <Link href="/" className="text-sm font-medium text-primary hover:underline">
                Back to dashboard
              </Link>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
              >
                {error}
              </p>
            )}

            {loading ? (
              <div className="flex flex-col gap-4" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-44 animate-pulse rounded-xl border border-black/10 bg-surface dark:border-white/10"
                  />
                ))}
              </div>
            ) : jobs.length ? (
              <div className="flex flex-col gap-4">
                {jobs.map((job) => (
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
                  <Search aria-hidden className="h-7 w-7" />
                </span>
                <h2 className="mt-4 text-lg font-semibold">No jobs match that search</h2>
                <p className="mt-1.5 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
                  Try a broader keyword, a different category, or clear the filters.
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-5 h-10 rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-strong"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>

          <aside aria-label="Job search tips" className="hidden md:block">
            <div className="sticky top-24 flex flex-col gap-4">
              <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <Sparkles aria-hidden className="h-4 w-4 text-primary" />
                  Get more replies
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Employers look at your profile before they reply. A headline, three skills,
                  and one work sample put you ahead of most applicants.
                </p>
                <Link
                  href="/profile"
                  className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-strong"
                >
                  Complete your profile
                </Link>
              </section>

              <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                  Search tip
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Search for the tool or outcome — &quot;Flutter&quot;, &quot;bookkeeping&quot;,
                  &quot;repaint&quot; — rather than a job title.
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
