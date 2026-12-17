"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Briefcase, MapPin, Banknote, Clock } from "lucide-react";
import {
  fetchMyApplications,
  fetchMyGcashNumber,
  saveMyGcashNumber,
  confirmPaymentReceived,
  updateGigStatus,
  GIG_STATUS_LABELS,
  type MyApplication,
  type GigStatus,
} from "@/lib/applications";
import PaymentTimeline from "./PaymentTimeline";
import type { User } from "@/lib/session";
import Navbar from "./Navbar";

type Tab = "applications" | "active" | "billables";

const STATUS_LABELS: Record<MyApplication["status"], string> = {
  pending: "Pending review",
  reviewing: "In review",
  shortlisted: "Shortlisted",
  approved: "Approved",
  rejected: "Rejected",
};

function statusClasses(status: MyApplication["status"]) {
  switch (status) {
    case "approved":
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400";
    case "rejected":
      return "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400";
    case "shortlisted":
      return "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-400";
    case "reviewing":
      return "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400";
    default:
      return "bg-zinc-100 text-zinc-600 dark:bg-zinc-500/15 dark:text-zinc-400";
  }
}

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

const FREELANCER_GIG_OPTIONS: { value: GigStatus; label: string }[] = [
  { value: "not_started", label: "Not yet started" },
  { value: "ongoing", label: "Ongoing" },
  { value: "for_review", label: "For review" },
];

export default function MyApplications({ user }: { user: User }) {
  const [applications, setApplications] = useState<MyApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("applications");
  const [savingId, setSavingId] = useState<number | null>(null);
  const [gcashNumber, setGcashNumber] = useState("");
  const [savedGcash, setSavedGcash] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetchMyGcashNumber()
      .then((n) => { if (alive) { setGcashNumber(n); setSavedGcash(n); } })
      .catch(() => {});
    return () => { alive = false; };
  }, [user.id]);

  const saveGcash = async () => {
    const value = gcashNumber.trim();
    try {
      const saved = await saveMyGcashNumber(value);
      setGcashNumber(saved);
      setSavedGcash(saved);
      setError("");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    let alive = true;
    fetchMyApplications()
      .then((data) => {
        if (alive) setApplications(data);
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

  const activeGigs = useMemo(
    () => applications.filter((a) => a.status === "approved" && !["done", "payment_submitted", "completed"].includes(a.gigStatus ?? "")),
    [applications]
  );
  const billables = useMemo(
    () => applications.filter((a) => a.status === "approved" && ["done", "payment_submitted", "completed"].includes(a.gigStatus ?? "")),
    [applications]
  );
  const otherApplications = useMemo(
    () => applications.filter((a) => a.status !== "approved"),
    [applications]
  );

  const visible =
    tab === "active" ? activeGigs : tab === "billables" ? billables : otherApplications;

  const onGigStatusChange = async (appId: number, gigStatus: GigStatus) => {
    setSavingId(appId);
    setError("");
    try {
      const updated = await updateGigStatus(appId, gigStatus);
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, gigStatus: updated.gigStatus } : a))
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingId(null);
    }
  };

  const onConfirmReceived = async (appId: number) => {
    setConfirmingId(appId);
    setError("");
    try {
      await confirmPaymentReceived(appId);
      const data = await fetchMyApplications();
      setApplications(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setConfirmingId(null);
    }
  };

  return (
    <div className="min-h-dvh">
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Freelancer</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">My Applications</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Track your applications, active gigs, and billables.
          </p>
        </header>

        {/* {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            {error}
          </p>
        )} */}

        <div className="mb-4 flex w-fit items-center gap-1 rounded-lg border border-black/10 bg-surface p-1 dark:border-white/10">
          {([
            ["applications", "Applications", otherApplications.length],
            ["active", "Active Gigs", activeGigs.length],
            ["billables", "Billables View", billables.length],
          ] as const).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={`h-9 rounded-md px-4 text-sm font-medium transition-colors ${
                tab === key
                  ? "bg-primary text-white"
                  : "text-zinc-600 hover:text-foreground dark:text-zinc-400"
              }`}
            >
              {label}
              <span className="ml-2 text-xs opacity-80">{count}</span>
            </button>
          ))}
        </div>

        {tab === "billables" && (
          <section className="mb-6 rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
            <h2 className="text-base font-semibold">Receive payment through GCash</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Enter your GCash number so employers can send your payment.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <label htmlFor="freelancer-gcash" className="sr-only">GCash number</label>
              <input
                id="freelancer-gcash"
                type="tel"
                inputMode="numeric"
                placeholder="09XXXXXXXXX"
                value={gcashNumber}
                onChange={(e) => setGcashNumber(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/10 bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 dark:border-white/10 sm:max-w-xs"
              />
              <button
                type="button"
                onClick={saveGcash}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-strong"
              >
                Save number
              </button>
              {savedGcash && (
                <span className="text-xs text-zinc-500">Saved: {savedGcash}</span>
              )}
            </div>
          </section>
        )}

        {loading ? (
          <div className="flex flex-col gap-4" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-xl border border-black/10 bg-surface dark:border-white/10"
              />
            ))}
          </div>
        ) : visible.length ? (
          <div className="flex flex-col gap-4">
            {visible.map((app) => (
              <article
                key={app.id}
                className={`rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10 ${
                  app.gigStatus === "completed" ? "opacity-60 grayscale" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-zinc-500">{app.job.employerName ?? "Client"}</p>
                    <h3 className="mt-1 text-lg font-semibold leading-snug">
                      {app.job.title} — {app.job.employerName ?? "Client"}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-md px-2 py-1 text-xs font-medium ${
                      app.gigStatus === "completed"
                        ? "bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300"
                        : statusClasses(app.status)
                    }`}
                  >
                    {app.gigStatus === "completed"
                      ? "Archived"
                      : app.gigStatus === "payment_submitted"
                        ? "Payment submitted"
                        : app.gigStatus === "done"
                          ? "Done"
                          : STATUS_LABELS[app.status]}
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {app.job.description}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden className="h-4 w-4 text-zinc-400" />
                    {app.job.location} · {app.job.arrangement}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Banknote aria-hidden className="h-4 w-4 text-primary" />
                    {app.job.budget}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock aria-hidden className="h-4 w-4 text-zinc-400" />
                    Applied {formatDate(app.createdAt)}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-4 dark:border-white/10">
                  <span className="text-xs text-zinc-500">{app.job.category}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {tab === "active" && (
                      <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                        <span className="sr-only">Gig status</span>
                        <select
                          value={app.gigStatus ?? "not_started"}
                          disabled={savingId === app.id}
                          onChange={(e) => onGigStatusChange(app.id, e.target.value as GigStatus)}
                          className="h-9 rounded-lg border border-black/10 bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 dark:border-white/10"
                        >
                          {FREELANCER_GIG_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {tab === "billables" && (
                      <>
                        <span className={`text-sm font-medium ${app.gigStatus === "completed" ? "text-zinc-500" : "text-emerald-600 dark:text-emerald-400"}`}>
                          {app.gigStatus ? GIG_STATUS_LABELS[app.gigStatus] : "Done"}
                        </span>
                        {app.gigStatus === "payment_submitted" && (
                          <button
                            type="button"
                            onClick={() => onConfirmReceived(app.id)}
                            disabled={confirmingId === app.id}
                            className="inline-flex h-9 items-center rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {confirmingId === app.id ? "Confirming…" : "Received Payment"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setExpanded(expanded === app.id ? null : app.id)}
                          className="inline-flex h-9 items-center rounded-lg border border-black/10 bg-background px-4 text-sm font-medium hover:border-primary/60 hover:text-primary dark:border-white/10"
                        >
                          {expanded === app.id ? "Hide history" : "Payment history"}
                        </button>
                      </>
                    )}
                    <Link
                      href={`/applications/${app.id}`}
                      className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-strong"
                    >
                      View application
                    </Link>
                  </div>
                </div>
                {tab === "billables" && expanded === app.id && (
                  <PaymentTimeline
                    createdAt={app.createdAt}
                    events={app.events ?? []}
                    status={app.gigStatus}
                    paymentReference={app.paymentReference}
                    paymentProofName={app.paymentProofName}
                  />
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-black/15 bg-surface px-6 py-12 text-center dark:border-white/15">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Briefcase aria-hidden className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-lg font-semibold">
              {tab === "active"
                ? "No active gigs yet"
                : tab === "billables"
                  ? "No billables yet"
                  : "No applications yet"}
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
              {tab === "active"
                ? "When an employer approves your application, it will appear here."
                : tab === "billables"
                  ? "Gigs marked as done by the employer will appear here."
                  : "Jobs you apply to will show up here so you can track their status."}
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
    </div>
  );
}
