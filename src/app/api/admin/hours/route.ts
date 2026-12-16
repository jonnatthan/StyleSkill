import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { updateHoursSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-utils";
import { requireActiveBusinessAccess } from "@/lib/subscription";

export async function GET() {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const hours = await prisma.businessHour.findMany({
      where: { businessId: session.businessId },
      orderBy: { dayOfWeek: "asc" },
    });
    return NextResponse.json({ hours });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const body = await request.json();
    const parsed = updateHoursSchema.parse(body);

    await prisma.$transaction(
      parsed.hours.map((h) =>
        prisma.businessHour.upsert({
          where: {
            businessId_dayOfWeek: {
              businessId: session.businessId,
              dayOfWeek: h.dayOfWeek,
            },
          },
          update: {
            isOpen: h.isOpen,
            openTime: h.openTime,
            closeTime: h.closeTime,
            breakStart: h.breakStart || null,
            breakEnd: h.breakEnd || null,
          },
          create: {
            businessId: session.businessId,
            dayOfWeek: h.dayOfWeek,
            isOpen: h.isOpen,
            openTime: h.openTime,
            closeTime: h.closeTime,
            breakStart: h.breakStart || null,
            breakEnd: h.breakEnd || null,
          },
        })
      )
    );

    const hours = await prisma.businessHour.findMany({
      where: { businessId: session.businessId },
      orderBy: { dayOfWeek: "asc" },
    });

    return NextResponse.json({ hours });
  } catch (error) {
    return handleApiError(error);
  }
}
