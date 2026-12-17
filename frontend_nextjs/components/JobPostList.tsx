"use client";

import { useState } from "react";
import { Briefcase, Trash2 } from "lucide-react";
import type { JobPost, NewJobInput, JobStatus } from "@/lib/jobs";
import JobPostCard from "./JobPostCard";

export type JobPostFilter = "all" | "active" | "ongoing" | "closed";

const FILTERS: { key: JobPostFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "ongoing", label: "Ongoing" },
  { key: "closed", label: "Closed" },
];

type JobPostListProps = {
  posts: JobPost[];
  filter: JobPostFilter;
  onFilterChange: (filter: JobPostFilter) => void;
  onCreateFirst: () => void;
  onMessage?: (job: JobPost) => void;
  onSave?: (id: number, input: NewJobInput & { status?: JobStatus }) => Promise<void> | void;
  onDeleteMany?: (ids: number[]) => Promise<void> | void;
};

function EmptyState({ onCreateFirst }: { onCreateFirst: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-black/15 bg-surface px-6 py-12 text-center dark:border-white/15">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Briefcase aria-hidden className="h-8 w-8" />
      </span>
      <h3 className="mt-4 text-lg font-semibold">You haven&apos;t posted a job yet.</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Find the right person for your next project by creating your first job post.
      </p>
      <button
        type="button"
        onClick={onCreateFirst}
        className="mt-5 h-11 rounded-lg bg-primary px-6 text-sm font-semibold text-white hover:bg-primary-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        Post Your First Job
      </button>
    </div>
  );
}

export default function JobPostList({
  posts,
  filter,
  onFilterChange,
  onCreateFirst,
  onMessage,
  onSave,
  onDeleteMany,
}: JobPostListProps) {
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deleting, setDeleting] = useState(false);

  if (posts.length === 0) {
    return (
      <section id="my-job-posts" className="scroll-mt-24">
        <h2 className="mb-4 text-xl font-semibold">My Job Posts</h2>
        <EmptyState onCreateFirst={onCreateFirst} />
      </section>
    );
  }

  const filtered = posts.filter((post) => {
    if (filter === "active") return post.status === "active" || post.status === "hiring";
    if (filter === "ongoing") return post.status === "ongoing";
    if (filter === "closed") return post.status === "closed" || post.status === "expired";
    return true;
  });

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds([]);
  };

  const handleDelete = async () => {
    if (!onDeleteMany || selectedIds.length === 0 || deleting) return;
    const ok = window.confirm(`Permanently delete ${selectedIds.length} selected job post${selectedIds.length === 1 ? "" : "s"}? This cannot be undone.`);
    if (!ok) return;
    setDeleting(true);
    try {
      await onDeleteMany(selectedIds);
      exitSelectMode();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section id="my-job-posts" className="scroll-mt-24">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-semibold">My Job Posts</h2>
          <button
            type="button"
            onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
            className="text-sm font-medium text-primary hover:underline"
          >
            {selectMode ? "Done" : "Edit"}
          </button>
        </div>
        <div
          role="group"
          aria-label="Filter job posts"
          className="flex items-center gap-1 rounded-lg border border-black/10 bg-surface p-1 dark:border-white/10"
        >
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => onFilterChange(key)}
              className={`h-8 rounded-md px-3 text-sm font-medium transition-colors ${
                filter === key
                  ? "bg-primary text-white"
                  : "text-zinc-600 hover:text-foreground dark:text-zinc-400"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {selectMode && (
        <p className="mb-3 text-xs text-zinc-500">
          Select job posts to delete. Ongoing jobs cannot be deleted.
        </p>
      )}

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-black/10 bg-surface px-5 py-8 text-center text-sm text-zinc-600 dark:border-white/10 dark:text-zinc-400">
          No {filter === "all" ? "" : `${filter} `}posts right now.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((post) => (
            <JobPostCard
              key={post.id}
              job={post}
              onMessage={onMessage ? (job) => onMessage(job) : undefined}
              onSave={onSave}
              selectMode={selectMode}
              selected={selectedIds.includes(post.id)}
              onToggleSelect={toggleSelect}
            />
          ))}
        </div>
      )}

      {selectMode && (
        <div className="sticky bottom-4 mt-4 flex items-center justify-between gap-3 rounded-xl border border-black/10 bg-background/95 px-4 py-3 shadow-lg backdrop-blur dark:border-white/10">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {selectedIds.length} selected
          </p>
          <button
            type="button"
            onClick={handleDelete}
            disabled={selectedIds.length === 0 || deleting}
            aria-label="Move selected job posts to trash"
            title="Move to trash"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
          >
            <Trash2 aria-hidden className="h-5 w-5" />
          </button>
        </div>
      )}
    </section>
  );
}
