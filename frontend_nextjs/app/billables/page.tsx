import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import EmployerBillables from "@/components/EmployerBillables";
import { readUserCookie, USER_COOKIE } from "@/lib/session";

export default async function BillablesPage() {
  const user = readUserCookie((await cookies()).get(USER_COOKIE)?.value);
  if (!user) redirect("/login");
  if (user.role !== "employer") redirect("/applications");
  return <EmployerBillables user={user} />;
}
