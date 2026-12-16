import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { evaluateSubscription, getOrCreatePlatformSettings } from "@/lib/subscription";
import { getPaymentGatewayCapabilities } from "@/lib/payments";

export async function GET() {
  try {
    const session = await requireAdminSession();
    const [business, payments, platformSettings] = await Promise.all([
      prisma.business.findUnique({
        where: { id: session.businessId },
        select: {
          id: true,
          slug: true,
          name: true,
          licenseCode: true,
          isActive: true,
          isLifetimeFree: true,
          subscriptionPlan: true,
          subscriptionStatus: true,
          trialStartsAt: true,
          trialEndsAt: true,
          paidUntil: true,
          monthlyPrice: true,
          billingCurrency: true,
          accentColor: true,
        },
      }),
      prisma.subscriptionPayment.findMany({
        where: { businessId: session.businessId },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      getOrCreatePlatformSettings(),
    ]);

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado." }, { status: 404 });
    }

    return NextResponse.json({
      business,
      subscription: evaluateSubscription(business),
      payments,
      platformSettings: {
        platformName: platformSettings.platformName,
        ownerWhatsapp: platformSettings.ownerWhatsapp,
        defaultMonthlyPrice: platformSettings.defaultMonthlyPrice,
        defaultCurrency: platformSettings.defaultCurrency,
        trialDays: platformSettings.trialDays,
        nequiNumber: platformSettings.nequiNumber,
        daviplataNumber: platformSettings.daviplataNumber,
        bankDetails: platformSettings.bankDetails,
        paymentInstructions: platformSettings.paymentInstructions,
      },
      gatewayCapabilities: getPaymentGatewayCapabilities(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
