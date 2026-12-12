"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Briefcase, MapPin, Banknote, Clock } from "lucide-react";
import { fetchEmployerBillables, type EmployerBillable } from "@/lib/applications";
import type { User } from "@/lib/session";
import Navbar from "./Navbar";

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function EmployerBillables({ user }: { user: User }) {
  const [items, setItems] = useState<EmployerBillable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    fetchEmployerBillables()
      .then((data) => { if (alive) setItems(data); })
      .catch((err: Error) => { if (alive) setError(err.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  return (
    <div className="min-h-dvh">
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Employer</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Billables View</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Completed gigs ready for billing.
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
              <article key={item.id} className="rounded-xl border border-black/10 bg-surface p-5 dark:border-white/10">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-zinc-500">{item.freelancerName}</p>
                    <h3 className="mt-1 text-lg font-semibold leading-snug">
                      {item.jobTitle} — {item.freelancerName}
                    </h3>
                  </div>
                  <span className="inline-flex shrink-0 items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                    Done
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden className="h-4 w-4 text-zinc-400" />{item.jobLocation} · {item.jobArrangement}</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground"><Banknote aria-hidden className="h-4 w-4 text-primary" />{item.jobBudget}</span>
                  <span className="inline-flex items-center gap-1.5"><Clock aria-hidden className="h-4 w-4 text-zinc-400" />Completed {formatDate(item.updatedAt)}</span>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-black/10 pt-4 dark:border-white/10">
                  <span className="text-xs text-zinc-500">{item.jobCategory}</span>
                  <Link href={`/applications/${item.id}`} className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-strong">
                    View application
                  </Link>
                </div>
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
    </div>
  );
}
