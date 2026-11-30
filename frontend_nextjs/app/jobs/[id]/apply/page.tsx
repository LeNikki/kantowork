import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import ApplyForm from "@/components/ApplyForm";
import { readUserCookie, USER_COOKIE } from "@/lib/session";

export default async function ApplyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = readUserCookie((await cookies()).get(USER_COOKIE)?.value);

  if (!user) redirect("/login");

  // Applying is freelancer-only; employers have no reason to reach this page.
  if (user.role !== "freelancer") redirect("/jobs");

  const { id } = await params;
  const jobId = Number(id);

  if (!Number.isInteger(jobId) || jobId < 1) notFound();

  return <ApplyForm user={user} jobId={jobId} />;
}
