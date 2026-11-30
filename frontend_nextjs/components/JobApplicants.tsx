"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FileText, UserRound } from "lucide-react";
import {
  APPLICATION_STATUS_META,
  fetchJobApplications,
  type ApplicationListItem,
} from "@/lib/applications";
import Avatar from "./Avatar";

function appliedLabel(iso: string) {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";

  const minutes = Math.max(0, Math.floor((Date.now() - time) / 60_000));
  if (minutes < 1) return "Applied just now";
  if (minutes < 60) return `Applied ${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Applied ${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `Applied ${days}d ago`;

  return `Applied ${new Date(time).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}`;
}

export default function JobApplicants({ jobId }: { jobId: number }) {
  const [applications, setApplications] = useState<ApplicationListItem[] | null>(
    null,
  );
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;

    fetchJobApplications(jobId)
      .then((next) => {
        if (alive) setApplications(next);
      })
      .catch((err: Error) => {
        if (alive) setError(err.message);
      });

    return () => {
      alive = false;
    };
  }, [jobId, reloadKey]);

  const retry = () => {
    setApplications(null);
    setError("");
    setReloadKey((value) => value + 1);
  };

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
        <p role="alert">{error}</p>
        <button
          type="button"
          onClick={retry}
          className="mt-2 h-8 rounded-md border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:bg-transparent dark:text-red-300"
        >
          Try again
        </button>
      </div>
    );
  }

  if (applications === null) {
    return (
      <div className="flex flex-col gap-3" aria-label="Loading applicants">
        {[0, 1].map((row) => (
          <div key={row} className="flex items-center gap-3">
            <span className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-surface" />
            <span className="flex-1 space-y-2">
              <span className="block h-3 w-1/3 animate-pulse rounded bg-surface" />
              <span className="block h-3 w-1/2 animate-pulse rounded bg-surface" />
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-dashed border-black/15 px-4 py-4 dark:border-white/15">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <UserRound aria-hidden className="h-4 w-4" />
        </span>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No applicants yet — they&apos;ll show up here as people apply.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {applications.map((application) => {
        const meta = APPLICATION_STATUS_META[application.status];

        return (
          <li
            key={application.id}
            className="flex flex-col gap-3 rounded-lg border border-black/10 bg-background p-3 dark:border-white/10 sm:flex-row sm:items-center"
          >
            <Avatar name={application.freelancerName} size="sm" />

            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                <span className="truncate">{application.freelancerName}</span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${meta.badge} ${meta.text}`}
                >
                  <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                  {meta.label}
                </span>
              </p>
              <p className="truncate text-xs text-zinc-500">
                {application.headline || application.freelancerEmail}
              </p>
              <p className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-500">
                <span>{appliedLabel(application.createdAt)}</span>
                {application.attachmentCount > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <FileText aria-hidden className="h-3 w-3" />
                    {application.attachmentCount}{" "}
                    {application.attachmentCount === 1 ? "file" : "files"}
                  </span>
                )}
              </p>
            </div>

            <Link
              href={`/applications/${application.id}`}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-strong"
            >
              Review
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
