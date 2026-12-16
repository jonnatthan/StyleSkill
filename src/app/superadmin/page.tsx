import { redirect } from "next/navigation";
import { getSuperAdminSession } from "@/lib/superadmin-auth";
import { SuperAdminDashboard } from "@/components/superadmin/SuperAdminDashboard";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const session = await getSuperAdminSession();
  if (!session) {
    redirect("/superadmin/login");
  }

  return <SuperAdminDashboard ownerEmail={session.email} />;
}
