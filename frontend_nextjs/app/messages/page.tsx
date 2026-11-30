import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import MessagesView from "@/components/MessagesView";
import { readUserCookie, USER_COOKIE } from "@/lib/session";

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ conversation?: string | string[] }>;
}) {
  const user = readUserCookie((await cookies()).get(USER_COOKIE)?.value);

  if (!user) redirect("/login");

  // Set when a freelancer starts a thread from a job card. An invalid value
  // degrades to the normal list-and-select behaviour rather than a 404.
  const { conversation } = await searchParams;
  const raw = Array.isArray(conversation) ? conversation[0] : conversation;
  const parsed = raw ? Number(raw) : NaN;
  const initialConversationId =
    Number.isInteger(parsed) && parsed > 0 ? parsed : null;

  return (
    <MessagesView user={user} initialConversationId={initialConversationId} />
  );
}
