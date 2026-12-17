"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Briefcase, MapPin, Banknote, Clock } from "lucide-react";
import {
  fetchEmployerBillables,
  submitPaymentProof,
  type EmployerBillable,
} from "@/lib/applications";
import type { User } from "@/lib/session";
import Navbar from "./Navbar";
import PaymentTimeline from "./PaymentTimeline";

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function EmployerBillables({ user }: { user: User }) {
  const [items, setItems] = useState<EmployerBillable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [refById, setRefById] = useState<Record<number, string>>({});
  const [fileById, setFileById] = useState<Record<number, File | null>>({});
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [toast, setToast] = useState("");

  const load = async () => {
    const data = await fetchEmployerBillables();
    setItems(data);
  };

  useEffect(() => {
    let alive = true;
    fetchEmployerBillables()
      .then((data) => { if (alive) setItems(data); })
      .catch((err: Error) => { if (alive) setError(err.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const onSubmitPayment = async (item: EmployerBillable) => {
    const reference = (refById[item.id] ?? "").trim();
    const file = fileById[item.id];
    if (!reference) { setError("Payment reference number is required."); return; }
    if (!file) { setError("Payment screenshot/proof is required."); return; }
    setSubmittingId(item.id);
    setError("");
    try {
      await submitPaymentProof(item.id, reference, file);
      setToast("Payment submitted.");
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="min-h-dvh">
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Employer</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Billables View</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Completed gigs ready for billing and payment tracking.
          </p>
        </header>

        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}

        {loading ? (
          <div className="flex flex-col gap-4" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-xl border border-black/10 bg-surface dark:border-white/10" />
            ))}
          </div>
        ) : items.length ? (
          <div className="flex flex-col gap-4">
            {items.map((item) => (
              <article
                key={item.id}
                className={`rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10 ${item.gigStatus === "completed" ? "opacity-60 grayscale" : ""}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-zinc-500">{item.freelancerName}</p>
                    <h3 className="mt-1 text-lg font-semibold leading-snug">
                      {item.jobTitle} — {item.freelancerName}
                    </h3>
                  </div>
                  <span className={`inline-flex shrink-0 items-center rounded-md px-2 py-1 text-xs font-medium ${
                    item.gigStatus === "completed"
                      ? "bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300"
                      : item.gigStatus === "payment_submitted"
                        ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                  }`}>
                    {item.gigStatus === "completed" ? "Archived" : item.gigStatus === "payment_submitted" ? "Payment submitted" : "Done"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden className="h-4 w-4 text-zinc-400" />{item.jobLocation} · {item.jobArrangement}</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground"><Banknote aria-hidden className="h-4 w-4 text-primary" />{item.jobBudget}</span>
                  <span className="inline-flex items-center gap-1.5"><Clock aria-hidden className="h-4 w-4 text-zinc-400" />Completed {formatDate(item.updatedAt)}</span>
                </div>

                <div className="mt-4 rounded-lg border border-black/10 bg-background px-4 py-3 dark:border-white/10">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Send payment through GCash</p>
                  <p className="mt-1 text-sm text-foreground">
                    Freelancer GCash number: <span className="font-semibold">{item.freelancerGcashNumber || "Not provided yet"}</span>
                  </p>
                </div>

                {item.gigStatus === "done" && (
                  <div className="mt-4 rounded-lg border border-black/10 bg-background p-4 dark:border-white/10">
                    <p className="text-sm font-medium">Submit payment</p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`ref-${item.id}`} className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Payment reference number</label>
                        <input
                          id={`ref-${item.id}`}
                          type="text"
                          value={refById[item.id] ?? ""}
                          onChange={(e) => setRefById((p) => ({ ...p, [item.id]: e.target.value }))}
                          placeholder="GCash reference no."
                          className="h-10 w-full rounded-lg border border-black/10 bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 dark:border-white/10"
                        />
                      </div>
                      <div>
                        <label htmlFor={`proof-${item.id}`} className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Screenshot / proof of payment</label>
                        <input
                          id={`proof-${item.id}`}
                          type="file"
                          accept="image/*,.pdf"
                          onChange={(e) => setFileById((p) => ({ ...p, [item.id]: e.target.files?.[0] ?? null }))}
                          className="block w-full text-sm text-zinc-600 file:mr-3 file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary hover:file:bg-primary/15"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSubmitPayment(item)}
                      disabled={submittingId === item.id}
                      className="mt-3 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-strong disabled:opacity-50"
                    >
                      {submittingId === item.id ? "Submitting…" : "Submit payment"}
                    </button>
                  </div>
                )}

                {item.paymentReference && (
                  <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
                    Reference: <span className="font-medium text-foreground">{item.paymentReference}</span>
                    {item.paymentProofName ? <span className="text-zinc-500"> · Proof: {item.paymentProofName}</span> : null}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-black/10 pt-4 dark:border-white/10">
                  <span className="text-xs text-zinc-500">{item.jobCategory}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                      className="inline-flex h-9 items-center rounded-lg border border-black/10 bg-background px-4 text-sm font-medium hover:border-primary/60 hover:text-primary dark:border-white/10"
                    >
                      {expanded === item.id ? "Hide history" : "Payment history"}
                    </button>
                    <Link href={`/applications/${item.id}`} className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-strong">
                      View application
                    </Link>
                  </div>
                </div>

                {expanded === item.id && (
                  <PaymentTimeline
                    createdAt={item.createdAt}
                    events={item.events ?? []}
                    status={item.gigStatus}
                    paymentReference={item.paymentReference}
                    paymentProofName={item.paymentProofName}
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
            <h2 className="mt-4 text-lg font-semibold">No billables yet</h2>
            <p className="mt-1.5 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
              When you mark an approved gig as done, it will appear here.
            </p>
          </div>
        )}
      </main>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        {toast && (
          <p className="rounded-lg border border-black/10 bg-background px-4 py-2.5 text-sm font-medium shadow-lg dark:border-white/10">
            {toast}
          </p>
        )}
      </div>
    </div>
  );
}
