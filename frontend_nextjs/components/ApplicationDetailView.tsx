"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Banknote,
  Building2,
  Clock,
  Download,
  FileText,
  Loader2,
  Mail,
  MapPin,
  UserRound,
} from "lucide-react";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_META,
  downloadAttachment,
  fetchApplication,
  formatFileSize,
  updateApplicationStatus,
  updateGigStatus,
  GIG_STATUS_LABELS,
  type ApplicationDetail,
  type ApplicationStatus,
} from "@/lib/applications";
import { STATUS_META as JOB_STATUS_META } from "@/lib/jobs";
import type { User } from "@/lib/session";
import Avatar from "./Avatar";
import Navbar from "./Navbar";

function fullDate(iso: string) {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";

  return new Date(time).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ApplicationDetailView({
  user,
  applicationId,
}: {
  user: User;
  applicationId: number;
}) {
  const [application, setApplication] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [statusDraft, setStatusDraft] = useState<ApplicationStatus>("pending");
  const [saving, setSaving] = useState(false);
  const [gigSaving, setGigSaving] = useState(false);
  const [downloading, setDownloading] = useState<number | null>(null);

  const [toast, setToast] = useState("");
  const [toastError, setToastError] = useState(false);

  useEffect(() => {
    let alive = true;

    fetchApplication(applicationId)
      .then((next) => {
        if (!alive) return;
        setApplication(next);
        setStatusDraft(next.status);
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
  }, [applicationId, reloadKey]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string, isError = false) => {
    setToastError(isError);
    setToast(message);
  };

  const retry = () => {
    setLoading(true);
    setError("");
    setReloadKey((value) => value + 1);
  };

  const saveStatus = async () => {
    if (!application || saving || statusDraft === application.status) return;

    setSaving(true);

    try {
      const updated = await updateApplicationStatus(application.id, statusDraft);
      setApplication(updated);
      setStatusDraft(updated.status);
      showToast(`Status updated to ${APPLICATION_STATUS_META[updated.status].label}.`);
    } catch (err) {
      showToast((err as Error).message, true);
    } finally {
      setSaving(false);
    }
  };

  const download = async (attachmentId: number) => {
    if (!application || downloading !== null) return;

    const attachment = application.attachments.find((row) => row.id === attachmentId);
    if (!attachment) return;

    setDownloading(attachmentId);

    try {
      await downloadAttachment(application.id, attachment);
    } catch (err) {
      showToast((err as Error).message, true);
    } finally {
      setDownloading(null);
    }
  };

  const markDone = async () => {
    if (!application || gigSaving) return;
    setGigSaving(true);
    try {
      const updated = await updateGigStatus(application.id, "done");
      setApplication({ ...application, gigStatus: updated.gigStatus });
      showToast("Gig marked as done.");
    } catch (err) {
      showToast((err as Error).message, true);
    } finally {
      setGigSaving(false);
    }
  };

  return (
    <div className="min-h-dvh">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-foreground dark:text-zinc-400"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Back to dashboard
        </Link>

        {loading ? (
          <div className="space-y-4" aria-label="Loading application">
            <div className="h-28 animate-pulse rounded-xl border border-black/10 bg-surface dark:border-white/10" />
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="h-80 animate-pulse rounded-xl border border-black/10 bg-surface dark:border-white/10" />
              <div className="h-64 animate-pulse rounded-xl border border-black/10 bg-surface dark:border-white/10" />
            </div>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-black/10 bg-surface p-8 text-center dark:border-white/10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400">
              <UserRound aria-hidden className="h-7 w-7" />
            </span>
            <h1 className="mt-4 text-lg font-semibold">Application unavailable</h1>
            <p role="alert" className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              {error}
            </p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <button
                type="button"
                onClick={retry}
                className="h-10 rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-strong"
              >
                Try again
              </button>
              <Link
                href="/"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-black/10 bg-background px-5 text-sm font-medium hover:border-primary/60 hover:text-primary dark:border-white/10"
              >
                Back to dashboard
              </Link>
            </div>
          </div>
        ) : application ? (
          <div className="flex flex-col gap-5">
            <header className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Application
                  </p>
                  <h1 className="mt-1 text-2xl font-semibold tracking-tight">
                    {application.jobTitle}
                  </h1>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 aria-hidden className="h-4 w-4" />
                      {application.employer.name}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock aria-hidden className="h-4 w-4" />
                      Submitted {fullDate(application.createdAt)}
                    </span>
                  </p>
                </div>

                <span
                  className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                    APPLICATION_STATUS_META[application.status].badge
                  } ${APPLICATION_STATUS_META[application.status].text}`}
                >
                  <span
                    aria-hidden
                    className={`h-1.5 w-1.5 rounded-full ${
                      APPLICATION_STATUS_META[application.status].dot
                    }`}
                  />
                  {APPLICATION_STATUS_META[application.status].label}
                </span>
              </div>
            </header>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="flex min-w-0 flex-col gap-5">
                <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10 sm:p-6">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                    Application letter
                  </h2>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                    {application.coverLetter}
                  </p>
                </section>

                <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10 sm:p-6">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                    Attachments
                  </h2>

                  {application.attachments.length === 0 ? (
                    <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
                      No files were attached to this application.
                    </p>
                  ) : (
                    <ul className="mt-3 flex flex-col gap-2">
                      {application.attachments.map((attachment) => (
                        <li
                          key={attachment.id}
                          className="flex items-center gap-3 rounded-lg border border-black/10 bg-background px-3 py-2.5 dark:border-white/10"
                        >
                          <FileText aria-hidden className="h-4 w-4 shrink-0 text-primary" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {attachment.originalName}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {formatFileSize(attachment.sizeBytes)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => download(attachment.id)}
                            disabled={downloading !== null}
                            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-black/10 bg-background px-3 text-xs font-medium hover:border-primary/60 hover:text-primary disabled:opacity-50 dark:border-white/10"
                          >
                            {downloading === attachment.id ? (
                              <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download aria-hidden className="h-3.5 w-3.5" />
                            )}
                            {downloading === attachment.id ? "Downloading…" : "Download"}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              <aside className="flex flex-col gap-4">
                <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                    {application.canManage ? "Applicant" : "Freelancer"}
                  </h2>
                  <div className="mt-3 flex items-center gap-3">
                    <Avatar name={application.freelancer.name} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {application.freelancer.name}
                      </p>
                      <p className="truncate text-xs text-zinc-500">
                        {application.freelancer.headline || "Freelancer"}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-4 flex flex-col gap-2 text-sm">
                    <div className="flex items-start gap-2">
                      <Mail aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                      <a
                        href={`mailto:${application.freelancer.email}`}
                        className="break-all text-primary hover:underline"
                      >
                        {application.freelancer.email}
                      </a>
                    </div>
                    {application.freelancer.location && (
                      <div className="flex items-start gap-2">
                        <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                        <span>{application.freelancer.location}</span>
                      </div>
                    )}
                    {application.freelancer.hourlyRate && (
                      <div className="flex items-start gap-2">
                        <Banknote
                          aria-hidden
                          className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400"
                        />
                        <span>{application.freelancer.hourlyRate}</span>
                      </div>
                    )}
                    {application.freelancer.availability && (
                      <div className="flex items-start gap-2">
                        <Clock aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                        <span>{application.freelancer.availability}</span>
                      </div>
                    )}
                  </dl>

                  {application.freelancer.skills.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {application.freelancer.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {application.freelancer.bio && (
                    <p className="mt-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {application.freelancer.bio}
                    </p>
                  )}
                </section>

                {application.status === "approved" && (
                  <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                      Gig status
                    </h2>
                    <p className="mt-2 text-sm font-medium">
                      {application.gigStatus ? GIG_STATUS_LABELS[application.gigStatus] : "Not yet started"}
                    </p>
                    {application.canManage && application.gigStatus !== "done" && (
                      <button
                        type="button"
                        onClick={markDone}
                        disabled={gigSaving}
                        className="mt-3 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-strong disabled:opacity-50"
                      >
                        {gigSaving ? "Saving…" : "Mark as done"}
                      </button>
                    )}
                    {application.gigStatus === "done" && (
                      <p className="mt-2 text-xs text-zinc-500">
                        This gig is done and will appear in Billables View.
                      </p>
                    )}
                  </section>
                )}

                <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                    Job
                  </h2>
                  <p className="mt-2 text-sm font-semibold">{application.jobTitle}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
                    <MapPin aria-hidden className="h-3.5 w-3.5" />
                    {application.jobLocation} · {application.jobArrangement}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-medium">
                    <Banknote aria-hidden className="h-4 w-4 text-primary" />
                    {application.jobBudget}
                  </p>
                  {JOB_STATUS_META[
                    application.jobStatus as keyof typeof JOB_STATUS_META
                  ] && (
                    <p className="mt-3 text-xs text-zinc-500">
                      Job status:{" "}
                      {
                        JOB_STATUS_META[
                          application.jobStatus as keyof typeof JOB_STATUS_META
                        ].label
                      }
                    </p>
                  )}
                </section>

                {application.canManage && (
                  <section className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                      Update status
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      The freelancer is notified whenever you change this.
                    </p>

                    <label htmlFor="application-status" className="sr-only">
                      Application status
                    </label>
                    <select
                      id="application-status"
                      value={statusDraft}
                      onChange={(event) =>
                        setStatusDraft(event.target.value as ApplicationStatus)
                      }
                      disabled={saving}
                      className="mt-3 h-10 w-full rounded-lg border border-black/10 bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 dark:border-white/10"
                    >
                      {APPLICATION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {APPLICATION_STATUS_META[status].label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={saveStatus}
                      disabled={saving || statusDraft === application.status}
                      className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {saving && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
                      {saving ? "Saving…" : "Update status"}
                    </button>

                    <p className="mt-2 text-[11px] text-zinc-500">
                      Last updated {fullDate(application.updatedAt)}
                    </p>
                  </section>
                )}

                {application.mine && (
                  <p className="rounded-lg border border-black/10 bg-surface px-4 py-3 text-xs leading-relaxed text-zinc-600 dark:border-white/10 dark:text-zinc-400">
                    The employer can update this application. You&apos;ll get a notification
                    here when they do.
                  </p>
                )}
              </aside>
            </div>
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
            className={`composer-in max-w-lg rounded-lg border bg-background px-4 py-2.5 text-sm font-medium shadow-lg ${
              toastError
                ? "border-red-200 text-red-700 dark:border-red-900 dark:text-red-300"
                : "border-black/10 dark:border-white/10"
            }`}
          >
            {toast}
          </p>
        )}
      </div>
    </div>
  );
}
