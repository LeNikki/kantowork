import { api } from "@/lib/api";

export type NotificationType = "message" | "application" | "application_status";

export type AppNotification = {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  link: string;
  entityType: string | null;
  entityId: number | null;
  read: boolean;
  createdAt: string;
  readAt: string | null;
};

export async function fetchNotifications(): Promise<AppNotification[]> {
  const data = await api<{ notifications: AppNotification[] }>(
    "/api/notifications",
  );

  return data.notifications;
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  const data = await api<{ count: number }>("/api/notifications/unread-count");

  return data.count;
}

export async function markNotificationRead(id: number): Promise<AppNotification> {
  const data = await api<{ notification: AppNotification }>(
    `/api/notifications/${id}/read`,
    undefined,
    { method: "PATCH" },
  );

  return data.notification;
}

export async function markAllNotificationsRead(): Promise<void> {
  await api<{ ok: boolean }>("/api/notifications/read-all", undefined, {
    method: "POST",
  });
}

export const NOTIFICATIONS_CHANGED_EVENT = "kantowork:notifications-changed";

/** Lets any view ask the navbar bell to refresh after an action. */
export function notifyNotificationsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
  }
}
