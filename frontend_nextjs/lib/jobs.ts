import { api } from "@/lib/api";

export type JobStatus = "active" | "hiring" | "closed" | "expired";

export type JobArrangement = "Remote" | "On-site";

export type JobPost = {
  id: number;
  title: string;
  description: string;
  category: string;
  budget: string;
  location: string;
  arrangement: JobArrangement;
  status: JobStatus;
  applicants: number;
  postedAt: string;
  employerName?: string | null;
  createdAt?: string;
};

/** Shape returned by GET /api/jobs. */
export type ApiJob = {
  id: number;
  employerId: number | null;
  employerName: string | null;
  title: string;
  description: string;
  category: string;
  budget: string;
  location: string;
  arrangement: JobArrangement;
  status: JobStatus;
  applicants: number;
  createdAt: string;
};

export type NewJobInput = {
  title: string;
  description: string;
  category: string;
  budget: string;
  location: string;
  arrangement: JobArrangement;
};

export type JobFilters = {
  q?: string;
  category?: string;
  arrangement?: JobArrangement | "";
  /** "open" matches both active and hiring posts. */
  status?: JobStatus | "open" | "";
  mine?: boolean;
};

export function postedLabel(iso: string) {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "Posted recently";

  const minutes = Math.max(0, Math.floor((Date.now() - time) / 60_000));
  if (minutes < 1) return "Posted just now";
  if (minutes < 60) return `Posted ${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Posted ${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `Posted ${days}d ago`;

  return `Posted ${Math.floor(days / 7)}w ago`;
}

export function toJobPost(job: ApiJob): JobPost {
  return {
    id: job.id,
    title: job.title,
    description: job.description,
    category: job.category,
    budget: job.budget,
    location: job.location,
    arrangement: job.arrangement,
    status: job.status,
    applicants: job.applicants,
    postedAt: postedLabel(job.createdAt),
    employerName: job.employerName,
    createdAt: job.createdAt,
  };
}

export async function fetchJobs(filters: JobFilters = {}): Promise<JobPost[]> {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.category) params.set("category", filters.category);
  if (filters.arrangement) params.set("arrangement", filters.arrangement);
  if (filters.status) params.set("status", filters.status);
  if (filters.mine) params.set("mine", "1");

  const query = params.toString();
  const data = await api<{ jobs: ApiJob[] }>(`/api/jobs${query ? `?${query}` : ""}`);

  return data.jobs.map(toJobPost);
}

export async function createJob(input: NewJobInput): Promise<JobPost> {
  const data = await api<{ message: string; job: ApiJob }>("/api/jobs", input);

  return toJobPost(data.job);
}

export const JOB_CATEGORIES = [
  "Tech & Development",
  "Creative & Design",
  "Sales & Marketing",
  "Admin & Support",
  "Home Services",
  "Transport & Delivery",
  "Education & Training",
  "Other",
] as const;

export const STATUS_META: Record<
  JobStatus,
  { label: string; dot: string; text: string; badge: string }
> = {
  active: {
    label: "Active",
    dot: "bg-emerald-500",
    text: "text-emerald-700 dark:text-emerald-400",
    badge: "bg-emerald-50 dark:bg-emerald-500/10",
  },
  hiring: {
    label: "Hiring",
    dot: "bg-amber-400",
    text: "text-amber-700 dark:text-amber-400",
    badge: "bg-amber-50 dark:bg-amber-400/10",
  },
  closed: {
    label: "Closed",
    dot: "bg-zinc-400",
    text: "text-zinc-500 dark:text-zinc-400",
    badge: "bg-zinc-100 dark:bg-zinc-500/15",
  },
  expired: {
    label: "Expired",
    dot: "bg-red-500",
    text: "text-red-600 dark:text-red-400",
    badge: "bg-red-50 dark:bg-red-500/10",
  },
};

export type Applicant = {
  id: number;
  name: string;
  headline: string;
  rate: string;
};

const APPLICANT_NAMES = [
  ["Juan Dela Cruz", "Flutter & Dart · 4 yrs", "₱25,000"],
  ["Maria Santos", "Mobile UI/UX · 3 yrs", "₱22,000"],
  ["Jose Ramos", "Full-stack · 5 yrs", "₱28,000"],
  ["Angela Reyes", "Frontend · 2 yrs", "₱18,000"],
  ["Mark Villanueva", "Backend · 6 yrs", "₱30,000"],
  ["Kim Aquino", "QA & Testing · 3 yrs", "₱20,000"],
];

export function applicantsForJob(job: JobPost): Applicant[] {
  const count = Math.min(job.applicants, 3);
  return Array.from({ length: count }, (_, i) => {
    const [name, headline, rate] = APPLICANT_NAMES[(job.id + i) % APPLICANT_NAMES.length];
    return { id: job.id * 100 + i, name, headline, rate };
  });
}
