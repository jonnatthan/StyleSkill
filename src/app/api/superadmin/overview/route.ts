import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-utils";
import { requireSuperAdminSession } from "@/lib/superadmin-auth";
import { evaluateSubscription, getOrCreatePlatformSettings } from "@/lib/subscription";
import { getPaymentGatewayCapabilities } from "@/lib/payments";

export async function GET() {
  try {
    await requireSuperAdminSession();

    const [businesses, salonRequests, payments, platformSettings] = await Promise.all([
      prisma.business.findMany({
        orderBy: { createdAt: "asc" },
        include: {
          admins: {
            select: { id: true, name: true, email: true, phone: true, role: true },
            take: 1,
          },
          _count: {
            select: { services: true, appointments: true, specialists: true },
          },
        },
      }),
      prisma.salonRequest.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.subscriptionPayment.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          business: {
            select: { id: true, name: true, slug: true },
          },
        },
      }),
      getOrCreatePlatformSettings(),
    ]);

    const enrichedBusinesses = businesses.map((b) => ({
      ...b,
      subscription: evaluateSubscription(b),
    }));

    const paidRevenue = payments
      .filter((p) => p.status === "PAID")
      .reduce((acc, p) => acc + p.amount, 0);

    const kpis = {
      totalSalons: enrichedBusinesses.length,
      lifetimeSalons: enrichedBusinesses.filter((b) => b.subscription.isLifetimeFree).length,
      trialSalons: enrichedBusinesses.filter((b) => b.subscription.effectiveStatus === "TRIAL")
        .length,
      activePaidSalons: enrichedBusinesses.filter(
        (b) => b.subscription.effectiveStatus === "ACTIVE"
      ).length,
      blockedSalons: enrichedBusinesses.filter((b) => !b.subscription.isAccessAllowed).length,
      pendingRequests: salonRequests.filter((r) => r.status === "PENDING").length,
      pendingPayments: payments.filter((p) => p.status === "PENDING").length,
      totalCollected: paidRevenue,
    };

    return NextResponse.json({
      kpis,
      businesses: enrichedBusinesses,
      salonRequests,
      payments,
      platformSettings,
      gatewayCapabilities: getPaymentGatewayCapabilities(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
