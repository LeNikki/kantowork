import { api } from "@/lib/api";

export type MessageParticipant = {
  id: number;
  name: string;
  role: string;
};

export type ChatMessage = {
  id: number;
  body: string;
  senderId: number;
  mine: boolean;
  createdAt: string;
};

export type ConversationSummary = {
  id: number;
  jobId: number;
  jobTitle: string;
  participant: MessageParticipant;
  lastMessage: {
    body: string;
    senderId: number;
    createdAt: string;
  } | null;
  unreadCount: number;
  updatedAt: string;
  createdAt: string;
};

export type ConversationThread = {
  conversation: Omit<ConversationSummary, "lastMessage" | "unreadCount" | "updatedAt">;
  messages: ChatMessage[];
};

export async function fetchConversations(): Promise<ConversationSummary[]> {
  const data = await api<{ conversations: ConversationSummary[] }>(
    "/api/messages/conversations",
  );

  return data.conversations;
}

export async function fetchConversation(id: number): Promise<ConversationThread> {
  return api<ConversationThread>(`/api/messages/conversations/${id}`);
}

/** Opens the existing thread for this job, or creates it. */
export async function startConversation(jobId: number): Promise<number> {
  const data = await api<{ id: number; created: boolean }>(
    "/api/messages/conversations",
    { jobId },
  );

  return data.id;
}

export async function sendMessage(
  conversationId: number,
  body: string,
): Promise<ChatMessage> {
  const data = await api<{ message: ChatMessage }>(
    `/api/messages/conversations/${conversationId}/messages`,
    { body },
  );

  return data.message;
}

export const MESSAGES_READ_EVENT = "kantowork:messages-read";

/** Tells the navbar badge to refetch after a thread is opened. */
export function notifyMessagesRead() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(MESSAGES_READ_EVENT));
  }
}

export async function fetchUnreadMessageCount(): Promise<number> {
  const data = await api<{ count: number }>("/api/messages/unread-count");

  return data.count;
}

// List rows use a compact label ("3h"), bubbles use a full time so two messages
// from the same hour are still distinguishable.
export function messageAgeLabel(iso: string) {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";

  const minutes = Math.max(0, Math.floor((Date.now() - time) / 60_000));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h`;
  if (minutes < 60 * 24 * 7) return `${Math.floor(minutes / (60 * 24))}d`;

  return new Date(time).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function messageTimeLabel(iso: string) {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";

  return new Date(time).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
