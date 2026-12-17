import { Check } from "lucide-react";
import type { PaymentEvent } from "@/lib/applications";

type Props = {
  createdAt: string;
  events: PaymentEvent[];
  status: string | null;
  paymentReference?: string;
  paymentProofName?: string;
};

type Stage = { label: string; detail?: string; done: boolean };

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function PaymentTimeline({
  createdAt,
  events,
  status,
  paymentReference,
  paymentProofName,
}: Props) {
  const submitted = events.find((e) => e.stage === "payment_submitted");
  const received = events.find((e) => e.stage === "payment_received");

  const stages: Stage[] = [
    {
      label: "Job accepted",
      detail: formatDate(createdAt),
      done: true,
    },
    {
      label: "Work in progress",
      done: ["ongoing", "for_review", "done", "payment_submitted", "completed"].includes(status ?? ""),
    },
    {
      label: "Work delivered",
      done: ["for_review", "done", "payment_submitted", "completed"].includes(status ?? ""),
    },
    {
      label: "Employer submitted payment",
      detail: [
        submitted ? formatDate(submitted.createdAt) : "",
        paymentReference || submitted?.reference ? `Ref: ${paymentReference || submitted?.reference}` : "",
        paymentProofName || submitted?.proofName ? `Proof: ${paymentProofName || submitted?.proofName}` : "",
      ].filter(Boolean).join(" · "),
      done: Boolean(submitted) || ["payment_submitted", "completed"].includes(status ?? ""),
    },
    {
      label: "Freelancer confirmed receipt of payment",
      detail: received ? formatDate(received.createdAt) : undefined,
      done: Boolean(received) || status === "completed",
    },
    {
      label: "Job completed and archived",
      detail: received ? formatDate(received.createdAt) : undefined,
      done: status === "completed",
    },
  ];

  return (
    <ol className="mt-4 border-t border-black/10 pt-4 dark:border-white/10">
      {stages.map((stage, index) => (
        <li key={stage.label} className="relative flex gap-3 pb-5 last:pb-0">
          {index < stages.length - 1 && (
            <span aria-hidden className="absolute left-[11px] top-6 h-[calc(100%-16px)] w-px bg-black/15 dark:bg-white/15" />
          )}
          <span
            aria-hidden
            className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-white ${
              stage.done ? "border-primary bg-primary" : "border-black/20 bg-background text-transparent dark:border-white/20"
            }`}
          >
            <Check className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className={`text-sm font-medium ${stage.done ? "text-foreground" : "text-zinc-500"}`}>
              {stage.label}
            </p>
            {stage.detail && <p className="mt-0.5 text-xs text-zinc-500">{stage.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
