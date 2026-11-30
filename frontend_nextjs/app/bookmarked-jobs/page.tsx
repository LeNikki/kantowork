import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import BookmarkedJobs from "@/components/BookmarkedJobs";
import { readUserCookie, USER_COOKIE } from "@/lib/session";

export default async function BookmarkedJobsPage() {
  const user = readUserCookie((await cookies()).get(USER_COOKIE)?.value);

  if (!user) redirect("/login");

  // Bookmarks are a freelancer-only view; employers keep using their dashboard.
  if (user.role !== "freelancer") redirect("/");

  return <BookmarkedJobs user={user} />;
}
