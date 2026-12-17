import { api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import type { JobArrangement, JobStatus } from "@/lib/jobs";

export type ApplicationStatus =
  | "pending"
  | "reviewing"
  | "shortlisted"
  | "approved"
  | "rejected";

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "pending",
  "reviewing",
  "shortlisted",
  "approved",
  "rejected",
];

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { label: string; dot: string; text: string; badge: string }
> = {
  pending: {
    label: "Pending review",
    dot: "bg-zinc-400",
    text: "text-zinc-600 dark:text-zinc-300",
    badge: "bg-zinc-100 dark:bg-zinc-500/15",
  },
  reviewing: {
    label: "In review",
    dot: "bg-blue-500",
    text: "text-blue-700 dark:text-blue-400",
    badge: "bg-blue-50 dark:bg-blue-500/10",
  },
  shortlisted: {
    label: "Shortlisted",
    dot: "bg-amber-400",
    text: "text-amber-700 dark:text-amber-400",
    badge: "bg-amber-50 dark:bg-amber-400/10",
  },
  approved: {
    label: "Approved",
    dot: "bg-emerald-500",
    text: "text-emerald-700 dark:text-emerald-400",
    badge: "bg-emerald-50 dark:bg-emerald-500/10",
  },
  rejected: {
    label: "Rejected",
    dot: "bg-red-500",
    text: "text-red-600 dark:text-red-400",
    badge: "bg-red-50 dark:bg-red-500/10",
  },
};

export type ApplicationAttachment = {
  id: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

export type ApplicationEmployer = {
  id: number;
  name: string;
};

export type ApplicationFreelancer = {
  id: number;
  name: string;
  email: string;
  headline: string;
  bio: string;
  skills: string[];
  hourlyRate: string;
  location: string;
  availability: string;
};

export type ApplicationDetail = {
  id: number;
  jobId: number;
  jobTitle: string;
  jobBudget: string;
  jobLocation: string;
  jobArrangement: string;
  jobStatus: string;
  employer: ApplicationEmployer;
  freelancer: ApplicationFreelancer;
  coverLetter: string;
  status: ApplicationStatus;
  gigStatus: GigStatus | null;
  createdAt: string;
  updatedAt: string;
  attachments: ApplicationAttachment[];
  /** True only for the employer who owns the job post. */
  canManage: boolean;
  /** True for the freelancer who submitted it. */
  mine: boolean;
};

export type ApplicationListItem = {
  id: number;
  freelancerId: number;
  freelancerName: string;
  freelancerEmail: string;
  headline: string;
  status: ApplicationStatus;
  gigStatus: GigStatus | null;
  createdAt: string;
  attachmentCount: number;
};

export const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024;
export const MAX_ATTACHMENT_FILES = 5;
export const ALLOWED_ATTACHMENT_EXTENSIONS = [
  ".pdf",
  ".doc",
  ".docx",
  ".txt",
  ".rtf",
  ".odt",
];
export const ATTACHMENT_ACCEPT = ALLOWED_ATTACHMENT_EXTENSIONS.join(",");

export function attachmentExtension(filename: string) {
  const dot = filename.lastIndexOf(".");
  return dot === -1 ? "" : filename.slice(dot).toLowerCase();
}

export function isAllowedAttachment(file: File) {
  return ALLOWED_ATTACHMENT_EXTENSIONS.includes(attachmentExtension(file.name));
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function fetchJobApplications(
  jobId: number,
): Promise<ApplicationListItem[]> {
  const data = await api<{ applications: ApplicationListItem[] }>(
    `/api/applications/job/${jobId}`,
  );

  return data.applications;
}

export async function fetchApplication(
  id: number,
): Promise<ApplicationDetail> {
  const data = await api<{ application: ApplicationDetail }>(
    `/api/applications/${id}`,
  );

  return data.application;
}

export async function updateApplicationStatus(
  id: number,
  status: ApplicationStatus,
): Promise<ApplicationDetail> {
  const data = await api<{ application: ApplicationDetail }>(
    `/api/applications/${id}/status`,
    { status },
    { method: "PATCH" },
  );

  return data.application;
}

function errorMessage(
  data: { error?: string; errors?: { msg?: string }[] },
  status: number,
) {
  if (data?.error) return data.error;

  const messages = data?.errors?.map((e) => e.msg).filter(Boolean) ?? [];
  if (messages.length) return messages.join(". ");

  return `Request failed (${status})`;
}

export async function submitApplication({
  jobId,
  coverLetter,
  files,
}: {
  jobId: number;
  coverLetter: string;
  files: File[];
}): Promise<ApplicationDetail> {
  const form = new FormData();
  form.set("jobId", String(jobId));
  form.set("coverLetter", coverLetter);
  for (const file of files) form.append("attachments", file, file.name);

  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  // Deliberately does not go through api(): FormData must set its own
  // multipart boundary, so no Content-Type header is written here.
  const res = await fetch("/api/applications", {
    method: "POST",
    headers,
    body: form,
  });

  if (res.status === 401 && token) clearToken();

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(errorMessage(data, res.status));
  }

  const data = (await res.json()) as { application: ApplicationDetail };

  return data.application;
}

/**
 * Attachments are private: a plain <a href> would not carry the bearer token.
 * Fetch the bytes, then hand the browser a temporary object URL.
 */
export async function downloadAttachment(
  applicationId: number,
  attachment: ApplicationAttachment,
): Promise<void> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(
    `/api/applications/${applicationId}/attachments/${attachment.id}`,
    { headers },
  );

  if (res.status === 401 && token) clearToken();

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(errorMessage(data, res.status));
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = attachment.originalName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export type GigStatus = "not_started" | "ongoing" | "for_review" | "done" | "payment_submitted" | "completed";

export const GIG_STATUS_LABELS: Record<GigStatus, string> = {
  not_started: "Not yet started",
  ongoing: "Ongoing",
  for_review: "For review",
  done: "Done",
  payment_submitted: "Payment submitted",
  completed: "Completed",
};

export type MyApplication = {
  id: number;
  jobId: number;
  status: ApplicationStatus;
  gigStatus: GigStatus | null;
  coverLetter: string;
  createdAt: string;
  updatedAt: string;
  paymentReference: string;
  paymentProofName: string;
  paymentSubmittedAt: string | null;
  paymentReceivedAt: string | null;
  completedAt: string | null;
  events: PaymentEvent[];
  job: {
    id: number;
    title: string;
    description: string;
    budget: string;
    location: string;
    arrangement: JobArrangement;
    category: string;
    status: JobStatus;
    employerName: string | null;
  };
};

export async function fetchMyApplications(): Promise<MyApplication[]> {
  const data = await api<{ applications: MyApplication[] }>("/api/applications");
  return data.applications;
}

export async function updateGigStatus(
  applicationId: number,
  gigStatus: GigStatus
): Promise<{ id: number; gigStatus: GigStatus }> {
  const data = await api<{ application: { id: number; gigStatus: GigStatus } }>(
    `/api/applications/${applicationId}/gig-status`,
    { gigStatus },
    { method: "PATCH" }
  );
  return data.application;
}

export type PaymentEvent = {
  id: number;
  stage: string;
  reference: string;
  proofName: string;
  createdAt: string;
};

export type EmployerBillable = {
  id: number;
  jobId: number;
  status: ApplicationStatus;
  gigStatus: GigStatus | null;
  createdAt: string;
  updatedAt: string;
  paymentReference: string;
  paymentProofName: string;
  paymentSubmittedAt: string | null;
  paymentReceivedAt: string | null;
  completedAt: string | null;
  jobTitle: string;
  jobBudget: string;
  jobLocation: string;
  jobArrangement: string;
  jobCategory: string;
  freelancerName: string;
  freelancerEmail: string;
  freelancerGcashNumber: string;
  events: PaymentEvent[];
};

export async function fetchEmployerBillables(): Promise<EmployerBillable[]> {
  const data = await api<{ billables: EmployerBillable[] }>("/api/applications/billables");
  return data.billables;
}

export async function fetchMyGcashNumber(): Promise<string> {
  const data = await api<{ gcashNumber: string }>("/api/profile/gcash/me");
  return data.gcashNumber ?? "";
}

export async function saveMyGcashNumber(gcashNumber: string): Promise<string> {
  const data = await api<{ gcashNumber: string }>("/api/profile/gcash", { gcashNumber }, { method: "PUT" });
  return data.gcashNumber ?? "";
}

export async function submitPaymentProof(
  applicationId: number,
  reference: string,
  file: File
): Promise<void> {
  const form = new FormData();
  form.set("reference", reference);
  form.set("proof", file);

  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api/applications/${applicationId}/payment`, {
    method: "POST",
    headers,
    body: form,
  });

  if (res.status === 401 && token) clearToken();

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(errorMessage(data, res.status));
  }
}

export async function confirmPaymentReceived(applicationId: number): Promise<void> {
  await api(`/api/applications/${applicationId}/payment/confirm`, {}, { method: "POST" });
}

export function paymentProofUrl(applicationId: number): string {
  return `/api/applications/${applicationId}/payment-proof`;
}
