import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/AdminShell";
import { evaluateSubscription } from "@/lib/subscription";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/admin/login");
  }

  const business = await prisma.business.findUnique({
    where: { id: session.businessId },
    select: {
      name: true,
      slug: true,
      category: true,
      accentColor: true,
      secondaryColor: true,
      logoUrl: true,
      isActive: true,
      isLifetimeFree: true,
      subscriptionPlan: true,
      subscriptionStatus: true,
      trialEndsAt: true,
      paidUntil: true,
    },
  });

  if (!business) {
    redirect("/admin/login");
  }

  const subscription = evaluateSubscription(business);

  return (
    <AdminShell business={business} adminName={session.name} subscription={subscription}>
      {children}
    </AdminShell>
  );
}
