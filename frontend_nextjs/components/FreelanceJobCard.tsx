"use client";

import { Banknote, Bookmark, Building2, Check, MapPin, MessageCircle } from "lucide-react";
import { toggleBookmarkedJob, useBookmarkedJobIds } from "@/lib/bookmarks";
import { STATUS_META, type JobPost } from "@/lib/jobs";

type FreelanceJobCardProps = {
  job: JobPost;
  onApply?: (job: JobPost) => void;
  onMessage?: (job: JobPost) => void;
  compact?: boolean;
};

export default function FreelanceJobCard({
  job,
  onApply,
  onMessage,
  compact = false,
}: FreelanceJobCardProps) {
  const saved = useBookmarkedJobIds().includes(job.id);
  const meta = STATUS_META[job.status];
  const open = job.status === "active" || job.status === "hiring";

  return (
    <article className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold leading-snug">{job.title}</h3>
          <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-zinc-500">
            <Building2 aria-hidden className="h-4 w-4 shrink-0" />
            {job.employerName ?? "KantoWork client"}
            <span aria-hidden>·</span>
            {job.category}
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${meta.badge} ${meta.text}`}
        >
          <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
          {meta.label}
        </span>
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        {job.description}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-600 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <MapPin aria-hidden className="h-4 w-4 text-zinc-400" />
          {job.location} · {job.arrangement}
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
          <Banknote aria-hidden className="h-4 w-4 text-primary" />
          {job.budget}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-4 dark:border-white/10">
        <span className="text-sm text-zinc-500">{job.postedAt}</span>

        <div className="flex items-center gap-2">
          {onMessage && (
            <button
              type="button"
              onClick={() => onMessage(job)}
              aria-label={`Message ${job.employerName ?? "the employer"} about ${job.title}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-black/10 bg-background px-3 text-sm font-medium text-zinc-600 transition-colors hover:border-primary/60 hover:text-primary dark:border-white/10 dark:text-zinc-400"
            >
              <MessageCircle aria-hidden className="h-4 w-4" />
              Message
            </button>
          )}

          <button
            type="button"
            onClick={() => toggleBookmarkedJob(job.id)}
            aria-pressed={saved}
            aria-label={saved ? "Remove from bookmarked jobs" : "Bookmark job"}
            className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
              saved
                ? "border-primary bg-primary/10 text-primary-strong dark:text-primary"
                : "border-black/10 bg-background text-zinc-500 hover:border-primary/60 hover:text-primary dark:border-white/10"
            }`}
          >
            {saved ? (
              <Check aria-hidden className="h-4 w-4" />
            ) : (
              <Bookmark aria-hidden className="h-4 w-4" />
            )}
          </button>

          {!compact && (
            <button
              type="button"
              onClick={() => onApply?.(job)}
              disabled={!open}
              className="h-10 rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {open ? "Apply now" : "Not accepting"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
