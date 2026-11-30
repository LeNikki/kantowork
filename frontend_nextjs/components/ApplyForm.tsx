"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Banknote,
  Building2,
  CheckCircle2,
  FileText,
  Loader2,
  MapPin,
  Paperclip,
  X,
} from "lucide-react";
import {
  ATTACHMENT_ACCEPT,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENT_FILES,
  formatFileSize,
  isAllowedAttachment,
  submitApplication,
  type ApplicationDetail,
} from "@/lib/applications";
import { fetchJob, STATUS_META, type JobPost } from "@/lib/jobs";
import type { User } from "@/lib/session";
import Navbar from "./Navbar";

function JobSummary({ job }: { job: JobPost }) {
  const meta = STATUS_META[job.status];

  return (
    <section
      aria-label="Job information"
      className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-snug">{job.title}</h2>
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

      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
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
        <span className="text-zinc-500">{job.postedAt}</span>
      </div>
    </section>
  );
}

export default function ApplyForm({
  user,
  jobId,
}: {
  user: User;
  jobId: number;
}) {
  const [job, setJob] = useState<JobPost | null>(null);
  const [jobLoading, setJobLoading] = useState(true);
  const [jobError, setJobError] = useState("");
  const [jobReload, setJobReload] = useState(0);

  const [coverLetter, setCoverLetter] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<ApplicationDetail | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;

    fetchJob(jobId)
      .then((next) => {
        if (alive) setJob(next);
      })
      .catch((err: Error) => {
        if (alive) setJobError(err.message);
      })
      .finally(() => {
        if (alive) setJobLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [jobId, jobReload]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const retryJob = () => {
    setJobLoading(true);
    setJobError("");
    setJobReload((value) => value + 1);
  };

  const open = job ? job.status === "active" || job.status === "hiring" : false;

  const addFiles = (selected: FileList | null) => {
    if (!selected?.length) return;

    const next = [...files];
    const errors: string[] = [];

    for (const file of Array.from(selected)) {
      if (next.length >= MAX_ATTACHMENT_FILES) {
        errors.push(`You can attach up to ${MAX_ATTACHMENT_FILES} files.`);
        break;
      }

      if (file.size > MAX_ATTACHMENT_BYTES) {
        errors.push(
          `“${file.name}” is ${formatFileSize(file.size)}. Each file must be 15 MB or smaller.`,
        );
        continue;
      }

      if (!isAllowedAttachment(file)) {
        errors.push(
          `“${file.name}” is not supported. Attach a PDF, DOC, DOCX, TXT, RTF, or ODT file.`,
        );
        continue;
      }

      const duplicate = next.some(
        (existing) =>
          existing.name === file.name &&
          existing.size === file.size &&
          existing.lastModified === file.lastModified,
      );
      if (!duplicate) next.push(file);
    }

    setFiles(next);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (errors.length) setToast(errors.slice(0, 2).join(" "));
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (!job || !open) {
      setFormError("This job is no longer accepting applications.");
      return;
    }

    if (coverLetter.trim().length < 20) {
      setFormError("Write at least 20 characters explaining why you are a good fit.");
      return;
    }

    const oversized = files.find((file) => file.size > MAX_ATTACHMENT_BYTES);
    if (oversized) {
      setToast(
        `“${oversized.name}” is ${formatFileSize(oversized.size)}. Each file must be 15 MB or smaller.`,
      );
      return;
    }

    setSubmitting(true);

    try {
      const application = await submitApplication({
        jobId,
        coverLetter: coverLetter.trim(),
        files,
      });
      setSubmitted(application);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-dvh">
        <Navbar user={user} />

        <main className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
          <section className="rounded-xl border border-black/10 bg-surface p-6 text-center dark:border-white/10 sm:p-10">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <CheckCircle2 aria-hidden className="h-8 w-8" />
            </span>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight">
              Application submitted
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Your application for <strong>{submitted.jobTitle}</strong> was sent to{" "}
              {submitted.employer.name}. You&apos;ll be notified when its status changes.
            </p>

            <div className="mx-auto mt-6 flex max-w-sm flex-col gap-2 sm:flex-row sm:justify-center">
              <Link
                href={`/applications/${submitted.id}`}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-strong"
              >
                View application
              </Link>
              <Link
                href="/jobs"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-black/10 bg-background px-5 text-sm font-medium hover:border-primary/60 hover:text-primary dark:border-white/10"
              >
                Browse more jobs
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
        <Link
          href="/jobs"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-foreground dark:text-zinc-400"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Back to jobs
        </Link>

        {jobLoading ? (
          <div className="space-y-4">
            <div className="h-40 animate-pulse rounded-xl border border-black/10 bg-surface dark:border-white/10" />
            <div className="h-80 animate-pulse rounded-xl border border-black/10 bg-surface dark:border-white/10" />
          </div>
        ) : jobError ? (
          <div className="rounded-xl border border-black/10 bg-surface p-6 text-center dark:border-white/10">
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {jobError}
            </p>
            <button
              type="button"
              onClick={retryJob}
              className="mt-4 h-10 rounded-lg border border-black/10 bg-background px-4 text-sm font-medium hover:border-primary/60 hover:text-primary dark:border-white/10"
            >
              Try again
            </button>
          </div>
        ) : job ? (
          <div className="flex flex-col gap-5">
            <header>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Apply for this job
              </h1>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Review the job details, write your letter, and attach any supporting files.
              </p>
            </header>

            <JobSummary job={job} />

            {!open && (
              <p
                role="alert"
                className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"
              >
                This job is no longer accepting applications. You can still browse other open
                jobs.
              </p>
            )}

            <form
              onSubmit={handleSubmit}
              className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10 sm:p-6"
            >
              {formError && (
                <p
                  role="alert"
                  className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
                >
                  {formError}
                </p>
              )}

              <div>
                <div className="flex items-end justify-between gap-3">
                  <label htmlFor="cover-letter" className="text-sm font-semibold">
                    Application letter
                  </label>
                  <span className="text-xs text-zinc-500">
                    {coverLetter.trim().length}/5000
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  Explain why you are suitable for this job. Minimum 20 characters.
                </p>
                <textarea
                  id="cover-letter"
                  value={coverLetter}
                  onChange={(event) => setCoverLetter(event.target.value)}
                  maxLength={5000}
                  rows={8}
                  disabled={!open || submitting}
                  placeholder="Introduce yourself, highlight relevant experience, and say how you would approach this work."
                  className="mt-2 w-full resize-y rounded-lg border border-black/10 bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-zinc-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-60 dark:border-white/10"
                />
              </div>

              <div className="mt-5">
                <p className="text-sm font-semibold">Resume and attachments</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Optional. Up to {MAX_ATTACHMENT_FILES} files, 15 MB each. PDF, DOC, DOCX, TXT,
                  RTF, or ODT.
                </p>

                <input
                  ref={fileInputRef}
                  id="application-files"
                  type="file"
                  multiple
                  accept={ATTACHMENT_ACCEPT}
                  onChange={(event) => addFiles(event.target.files)}
                  disabled={!open || submitting}
                  className="sr-only"
                />

                <label
                  htmlFor="application-files"
                  className={`mt-3 flex items-center justify-center gap-2 rounded-lg border border-dashed border-black/20 bg-background px-4 py-5 text-sm font-medium text-zinc-600 transition-colors dark:border-white/20 dark:text-zinc-400 ${
                    open && !submitting
                      ? "cursor-pointer hover:border-primary/60 hover:text-primary"
                      : "cursor-not-allowed opacity-60"
                  }`}
                >
                  <Paperclip aria-hidden className="h-4 w-4" />
                  Choose files
                </label>

                {files.length > 0 && (
                  <ul className="mt-3 flex flex-col gap-2">
                    {files.map((file, index) => (
                      <li
                        key={`${file.name}-${file.size}-${file.lastModified}`}
                        className="flex items-center gap-3 rounded-lg border border-black/10 bg-background px-3 py-2.5 dark:border-white/10"
                      >
                        <FileText aria-hidden className="h-4 w-4 shrink-0 text-primary" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{file.name}</p>
                          <p className="text-xs text-zinc-500">{formatFileSize(file.size)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          disabled={submitting}
                          aria-label={`Remove ${file.name}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:bg-surface hover:text-foreground disabled:opacity-50"
                        >
                          <X aria-hidden className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-6 flex flex-col-reverse gap-2 border-t border-black/10 pt-5 dark:border-white/10 sm:flex-row sm:justify-end">
                <Link
                  href="/jobs"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-black/10 bg-background px-5 text-sm font-medium hover:border-primary/60 hover:text-primary dark:border-white/10"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={!open || submitting}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-white hover:bg-primary-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
                  {submitting ? "Submitting…" : "Submit application"}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </main>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
      >
        {toast && (
          <p
            role="alert"
            className="composer-in max-w-lg rounded-lg border border-red-200 bg-background px-4 py-2.5 text-sm font-medium text-red-700 shadow-lg dark:border-red-900 dark:text-red-300"
          >
            {toast}
          </p>
        )}
      </div>
    </div>
  );
}
