import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-utils";
import { requireSuperAdminSession } from "@/lib/superadmin-auth";
import { superAdminUpdateBusinessSchema } from "@/lib/validators";
import {
  calculateNextPaidUntil,
  evaluateSubscription,
  getOrCreatePlatformSettings,
} from "@/lib/subscription";
import { generatePaymentReference } from "@/lib/payments";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = superAdminUpdateBusinessSchema.parse(body);

    const existing = await prisma.business.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Salón no encontrado." }, { status: 404 });
    }

    if (parsed.slug && parsed.slug !== existing.slug) {
      const slugConflict = await prisma.business.findUnique({
        where: { slug: parsed.slug },
      });
      if (slugConflict) {
        return NextResponse.json(
          { error: "Ese enlace público ya está siendo usado por otro salón." },
          { status: 409 }
        );
      }
    }

    const platform = await getOrCreatePlatformSettings();
    const now = new Date();
    const updateData: Record<string, unknown> = {};

    if (parsed.name !== undefined) updateData.name = parsed.name;
    if (parsed.slug !== undefined) updateData.slug = parsed.slug;
    if (parsed.category !== undefined) updateData.category = parsed.category;
    if (parsed.accentColor !== undefined) updateData.accentColor = parsed.accentColor;
    if (parsed.secondaryColor !== undefined) updateData.secondaryColor = parsed.secondaryColor;
    if (parsed.themePreset !== undefined) updateData.themePreset = parsed.themePreset;
    if (parsed.heroDisplayWord !== undefined) updateData.heroDisplayWord = parsed.heroDisplayWord;
    if (parsed.monthlyPrice !== undefined) updateData.monthlyPrice = parsed.monthlyPrice;
    if (parsed.isActive !== undefined) updateData.isActive = parsed.isActive;

    if (parsed.isLifetimeFree === true) {
      updateData.isLifetimeFree = true;
      updateData.subscriptionStatus = "LIFETIME_FREE";
      updateData.subscriptionPlan = "LIFETIME_FREE";
      updateData.isActive = true;
    } else if (parsed.isLifetimeFree === false) {
      updateData.isLifetimeFree = false;
      if (existing.subscriptionStatus === "LIFETIME_FREE") {
        updateData.subscriptionStatus = parsed.subscriptionStatus || "TRIAL";
        updateData.subscriptionPlan = "TRIAL_14";
      }
    }

    if (parsed.subscriptionStatus && parsed.isLifetimeFree !== true) {
      updateData.subscriptionStatus = parsed.subscriptionStatus;
      if (parsed.subscriptionStatus === "LIFETIME_FREE") {
        updateData.isLifetimeFree = true;
        updateData.subscriptionPlan = "LIFETIME_FREE";
      } else if (parsed.subscriptionStatus === "ACTIVE") {
        updateData.isActive = true;
        updateData.subscriptionPlan = "MONTHLY_PRO";
      } else if (parsed.subscriptionStatus === "TRIAL") {
        updateData.isActive = true;
        updateData.subscriptionPlan = "TRIAL_14";
      }
    }

    if (parsed.resetTrial) {
      const trialDays = Math.max(1, platform.trialDays || 14);
      updateData.isLifetimeFree = false;
      updateData.isActive = true;
      updateData.subscriptionPlan = "TRIAL_14";
      updateData.subscriptionStatus = "TRIAL";
      updateData.trialStartsAt = now;
      updateData.trialEndsAt = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);
    }

    let nextPaidUntil: Date | null = null;
    if (parsed.extendMonths && parsed.extendMonths > 0) {
      nextPaidUntil = calculateNextPaidUntil(existing.paidUntil, parsed.extendMonths, now);
      updateData.isActive = true;
      updateData.paidUntil = nextPaidUntil;
      if (!existing.isLifetimeFree && parsed.isLifetimeFree !== true) {
        updateData.subscriptionStatus = "ACTIVE";
        updateData.subscriptionPlan = "MONTHLY_PRO";
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const biz = await tx.business.update({
        where: { id },
        data: updateData,
      });

      if (parsed.extendMonths && parsed.extendMonths > 0 && nextPaidUntil) {
        const unitPrice =
          parsed.monthlyPrice ?? existing.monthlyPrice ?? platform.defaultMonthlyPrice;
        await tx.subscriptionPayment.create({
          data: {
            businessId: id,
            amount: unitPrice * parsed.extendMonths,
            currency: existing.billingCurrency || platform.defaultCurrency || "COP",
            months: parsed.extendMonths,
            provider: "SUPERADMIN_GRANT",
            status: "PAID",
            reference: generatePaymentReference(biz.slug),
            payerNote: `Activación manual por propietario (+${parsed.extendMonths * 30} días)`,
            periodStart:
              existing.paidUntil && existing.paidUntil.getTime() > now.getTime()
                ? existing.paidUntil
                : now,
            periodEnd: nextPaidUntil,
            paidAt: now,
          },
        });
      }

      return biz;
    });

    return NextResponse.json({
      business: {
        ...updated,
        subscription: evaluateSubscription(updated),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdminSession();
    const { id } = await context.params;
    const business = await prisma.business.findUnique({ where: { id } });
    if (!business) {
      return NextResponse.json({ error: "Salón no encontrado." }, { status: 404 });
    }
    if (business.isLifetimeFree) {
      return NextResponse.json(
        { error: "Un salón con licencia gratuita de por vida no se puede eliminar directamente." },
        { status: 400 }
      );
    }
    await prisma.business.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
