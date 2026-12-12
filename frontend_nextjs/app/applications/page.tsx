import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import MyApplications from "@/components/MyApplications";
import { readUserCookie, USER_COOKIE } from "@/lib/session";

export default async function ApplicationsPage() {
  const user = readUserCookie((await cookies()).get(USER_COOKIE)?.value);

  if (!user) redirect("/login");
  if (user.role !== "freelancer") redirect("/");

  return <MyApplications user={user} />;
}
