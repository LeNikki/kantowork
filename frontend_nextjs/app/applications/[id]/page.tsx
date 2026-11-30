import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import ApplicationDetailView from "@/components/ApplicationDetailView";
import { readUserCookie, USER_COOKIE } from "@/lib/session";

export default async function ApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = readUserCookie((await cookies()).get(USER_COOKIE)?.value);

  if (!user) redirect("/login");

  const { id } = await params;
  const applicationId = Number(id);

  if (!Number.isInteger(applicationId) || applicationId < 1) notFound();

  return <ApplicationDetailView user={user} applicationId={applicationId} />;
}
