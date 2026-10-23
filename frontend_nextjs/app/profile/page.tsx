import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import FreelancerProfileForm from "@/components/FreelancerProfileForm";
import { readUserCookie, USER_COOKIE } from "@/lib/session";

export default async function ProfilePage() {
  const user = readUserCookie((await cookies()).get(USER_COOKIE)?.value);

  if (!user) redirect("/login");

  // The profile is freelancer-only; employers keep using their dashboard.
  if (user.role !== "freelancer") redirect("/");

  return <FreelancerProfileForm user={user} />;
}
