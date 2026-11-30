"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getUser } from "@/lib/auth";

const STORAGE_KEY = "kantowork.bookmarkedJobs";
const CHANGE_EVENT = "kantowork.bookmarked-jobs-change";

type BookmarksByUser = Record<string, number[]>;

function readAll(): BookmarksByUser {
  if (typeof window === "undefined") return {};

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

    const result: BookmarksByUser = {};
    for (const [userId, ids] of Object.entries(parsed)) {
      if (!Array.isArray(ids)) continue;
      result[userId] = ids.filter(
        (id): id is number => typeof id === "number" && Number.isFinite(id),
      );
    }
    return result;
  } catch {
    return {};
  }
}

function userKey(): string | null {
  if (typeof window === "undefined") return null;
  const user = getUser();
  return user ? String(user.id) : null;
}

// useSyncExternalStore needs a stable primitive. A sorted JSON string is equal
// for identical bookmark sets, so React does not re-render on every read.
function getSnapshot(): string {
  const userId = userKey();
  const ids = userId ? (readAll()[userId] ?? []) : [];
  return JSON.stringify([...new Set(ids)].sort((a, b) => a - b));
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(CHANGE_EVENT, listener);
  };
}

export function useBookmarkedJobIds(): number[] {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  return useMemo(() => JSON.parse(snapshot) as number[], [snapshot]);
}

export function toggleBookmarkedJob(jobId: number) {
  const userId = userKey();
  if (!userId) return;

  const all = readAll();
  const current = all[userId] ?? [];
  all[userId] = current.includes(jobId)
    ? current.filter((id) => id !== jobId)
    : [jobId, ...current];

  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
