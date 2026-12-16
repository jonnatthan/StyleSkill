import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-utils";
import { requireSuperAdminSession } from "@/lib/superadmin-auth";
import { superAdminCreateBusinessSchema } from "@/lib/validators";
import { findTemplateByCategory } from "@/lib/templates";
import { hashPassword } from "@/lib/auth";
import { sanitizePhone } from "@/lib/whatsapp";
import { evaluateSubscription, getOrCreatePlatformSettings } from "@/lib/subscription";

function buildHeroWord(customWord: string | undefined, name: string): string {
  if (customWord && customWord.trim().length > 0) {
    return customWord.trim().toUpperCase().slice(0, 24);
  }
  const cleaned = name
    .replace(/^(sal[oó]n|barber[ií]a|estudio|spa)\s+/i, "")
    .trim();
  const first = cleaned.split(/\s+/)[0] || name.split(/\s+/)[0] || "SALON";
  return first.toUpperCase().slice(0, 24);
}

export async function POST(request: Request) {
  try {
    await requireSuperAdminSession();
    const body = await request.json();
    const parsed = superAdminCreateBusinessSchema.parse(body);

    const existingSlug = await prisma.business.findUnique({
      where: { slug: parsed.slug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: "Ese enlace ya está en uso por otro salón." },
        { status: 409 }
      );
    }

    const existingEmail = await prisma.adminUser.findUnique({
      where: { email: parsed.adminEmail.toLowerCase() },
    });
    if (existingEmail) {
      return NextResponse.json(
        { error: "Ese correo ya está registrado en otra cuenta administrativa." },
        { status: 409 }
      );
    }

    const platform = await getOrCreatePlatformSettings();
    const template = findTemplateByCategory(parsed.category);
    const accentColor = parsed.accentColor || template.accentColor;
    const secondaryColor = parsed.secondaryColor || "#D8B27A";
    const themePreset = parsed.themePreset || "DARK_LUXURY";
    const tagline = parsed.tagline || template.tagline;
    const heroDisplayWord = buildHeroWord(parsed.heroDisplayWord, parsed.name);
    const heroImageUrl =
      themePreset === "LIGHT_EDITORIAL"
        ? "/images/salon-hero.png"
        : "/images/styleskill-salon-hero.png";

    const now = new Date();
    const trialDays = Math.max(1, platform.trialDays || 14);
    const trialEndsAt = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);
    const paidUntil30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const isLifetimeFree = parsed.planMode === "LIFETIME_FREE";
    const subscriptionStatus =
      parsed.planMode === "LIFETIME_FREE"
        ? "LIFETIME_FREE"
        : parsed.planMode === "ACTIVE_30"
        ? "ACTIVE"
        : "TRIAL";
    const subscriptionPlan =
      parsed.planMode === "LIFETIME_FREE"
        ? "LIFETIME_FREE"
        : parsed.planMode === "ACTIVE_30"
        ? "MONTHLY_PRO"
        : "TRIAL_14";

    const monthlyPrice = isLifetimeFree
      ? 0
      : typeof parsed.monthlyPrice === "number"
      ? parsed.monthlyPrice
      : platform.defaultMonthlyPrice;

    const licenseCode = `SLN-${Math.floor(1000 + Math.random() * 9000)}`;
    const publicToken = `tk_${parsed.slug.slice(0, 6)}_${crypto.randomBytes(3).toString("hex")}`;

    const created = await prisma.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: {
          slug: parsed.slug,
          name: parsed.name,
          category: parsed.category,
          tagline,
          description: `${parsed.name} - ${tagline}`,
          phone: parsed.phone,
          whatsappNumber: sanitizePhone(parsed.whatsappNumber),
          address: parsed.address,
          accentColor,
          secondaryColor,
          themePreset,
          heroDisplayWord,
          heroImageUrl,
          licenseCode,
          publicToken,
          requirePublicToken: false,
          slotIntervalMinutes: 30,
          bookingNoticeMinutes: 60,
          maxAdvanceDays: 30,
          autoConfirm: false,
          isActive: true,
          subscriptionPlan,
          subscriptionStatus,
          isLifetimeFree,
          trialStartsAt: parsed.planMode === "TRIAL_14" ? now : null,
          trialEndsAt: parsed.planMode === "TRIAL_14" ? trialEndsAt : null,
          paidUntil: parsed.planMode === "ACTIVE_30" ? paidUntil30 : null,
          monthlyPrice,
          billingCurrency: platform.defaultCurrency || "COP",
        },
      });

      const admin = await tx.adminUser.create({
        data: {
          businessId: business.id,
          email: parsed.adminEmail.toLowerCase(),
          phone: parsed.adminPhone ? sanitizePhone(parsed.adminPhone) : sanitizePhone(parsed.phone),
          name: parsed.adminName,
          passwordHash: hashPassword(parsed.adminPassword),
          role: "OWNER",
        },
      });

      for (let day = 0; day <= 6; day++) {
        const isOpen = day !== 0;
        await tx.businessHour.create({
          data: {
            businessId: business.id,
            dayOfWeek: day,
            isOpen,
            openTime: "09:00",
            closeTime: "19:00",
            breakStart: isOpen ? "13:00" : null,
            breakEnd: isOpen ? "14:00" : null,
          },
        });
      }

      for (let i = 0; i < template.services.length; i++) {
        const s = template.services[i];
        await tx.service.create({
          data: {
            businessId: business.id,
            name: s.name,
            category: s.category,
            description: s.description,
            durationMinutes: s.durationMinutes,
            price: s.price,
            sortOrder: i + 1,
            isFeatured: i < 2,
            isActive: true,
          },
        });
      }

      await tx.specialist.create({
        data: {
          businessId: business.id,
          name: parsed.adminName,
          specialty: parsed.category,
          isActive: true,
        },
      });

      if (parsed.requestId) {
        await tx.salonRequest.updateMany({
          where: { id: parsed.requestId },
          data: { status: "APPROVED", createdBusinessId: business.id },
        });
      }

      return { business, admin };
    });

    return NextResponse.json(
      {
        business: {
          ...created.business,
          subscription: evaluateSubscription(created.business),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
