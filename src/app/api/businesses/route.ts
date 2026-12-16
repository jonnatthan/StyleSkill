import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createBusinessSchema } from "@/lib/validators";
import { findTemplateByCategory } from "@/lib/templates";
import { hashPassword } from "@/lib/auth";
import { requireSuperAdminSession } from "@/lib/superadmin-auth";
import { sanitizePhone } from "@/lib/whatsapp";
import { handleApiError } from "@/lib/api-utils";
import { evaluateSubscription, getOrCreatePlatformSettings } from "@/lib/subscription";

export async function GET() {
  try {
    const businesses = await prisma.business.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        slug: true,
        name: true,
        category: true,
        tagline: true,
        address: true,
        accentColor: true,
        secondaryColor: true,
        heroImageUrl: true,
        isActive: true,
        isLifetimeFree: true,
        subscriptionStatus: true,
        trialEndsAt: true,
        paidUntil: true,
        _count: {
          select: {
            services: { where: { isActive: true } },
            specialists: { where: { isActive: true } },
          },
        },
      },
    });

    const visibleBusinesses = businesses.filter((b) => evaluateSubscription(b).isAccessAllowed);
    return NextResponse.json({ businesses: visibleBusinesses });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireSuperAdminSession();
    const body = await request.json();
    const parsed = createBusinessSchema.parse(body);

    const existingSlug = await prisma.business.findUnique({
      where: { slug: parsed.slug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: "Ese enlace ya está en uso. Prueba con otro nombre." },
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
    const tagline = parsed.tagline || template.tagline;
    const now = new Date();
    const trialDays = Math.max(1, platform.trialDays || 14);
    const trialEndsAt = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);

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
          themePreset: parsed.themePreset || "DARK_LUXURY",
          heroDisplayWord: parsed.heroDisplayWord || undefined,
          slotIntervalMinutes: 30,
          bookingNoticeMinutes: 60,
          maxAdvanceDays: 30,
          autoConfirm: false,
          isActive: true,
          subscriptionPlan: "TRIAL_14",
          subscriptionStatus: "TRIAL",
          isLifetimeFree: false,
          trialStartsAt: now,
          trialEndsAt,
          monthlyPrice: platform.defaultMonthlyPrice,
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

      return { business, admin };
    });

    return NextResponse.json(
      {
        business: {
          id: created.business.id,
          slug: created.business.slug,
          name: created.business.name,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
