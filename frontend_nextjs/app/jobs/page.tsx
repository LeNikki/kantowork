import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import JobSearch from "@/components/JobSearch";
import { readUserCookie, USER_COOKIE } from "@/lib/session";

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const user = readUserCookie((await cookies()).get(USER_COOKIE)?.value);

  if (!user) redirect("/login");

  const { q } = await searchParams;
  const initialQuery = Array.isArray(q) ? (q[0] ?? "") : (q ?? "");

  // key forces a fresh search when the navbar sends a new ?q= to the same
  // route; component state alone would keep the previous query.
  return <JobSearch key={initialQuery} user={user} initialQuery={initialQuery} />;
}
