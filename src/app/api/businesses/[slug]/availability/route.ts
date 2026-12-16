import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  computeAvailableSlots,
  getDayOfWeekFromDateString,
} from "@/lib/availability";
import { dateRegex } from "@/lib/validators";
import { handleApiError } from "@/lib/api-utils";
import { evaluateSubscription } from "@/lib/subscription";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const url = new URL(request.url);
    const date = url.searchParams.get("date") || "";
    const serviceIdsParam = url.searchParams.get("serviceIds") || "";
    const specialistId = url.searchParams.get("specialistId") || null;

    if (!dateRegex.test(date)) {
      return NextResponse.json({ error: "Fecha inválida." }, { status: 400 });
    }

    const serviceIds = serviceIdsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const business = await prisma.business.findUnique({
      where: { slug, isActive: true },
      include: {
        hours: true,
        specialists: { where: { isActive: true } },
        blockedDates: { where: { date } },
      },
    });

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado." }, { status: 404 });
    }
    if (!evaluateSubscription(business).isAccessAllowed) {
      return NextResponse.json(
        { error: "La agenda de este salón se encuentra temporalmente pausada." },
        { status: 402 }
      );
    }

    let totalDurationMinutes = business.slotIntervalMinutes;
    if (serviceIds.length > 0) {
      const selectedServices = await prisma.service.findMany({
        where: {
          businessId: business.id,
          id: { in: serviceIds },
          isActive: true,
        },
      });
      if (selectedServices.length === 0) {
        return NextResponse.json(
          { error: "No se encontraron los servicios seleccionados." },
          { status: 400 }
        );
      }
      totalDurationMinutes = selectedServices.reduce(
        (sum, s) => sum + s.durationMinutes,
        0
      );
    }

    const dayOfWeek = getDayOfWeekFromDateString(date);
    const businessHour = business.hours.find((h) => h.dayOfWeek === dayOfWeek);

    const existingAppointments = await prisma.appointment.findMany({
      where: {
        businessId: business.id,
        date,
        status: { in: ["PENDING", "CONFIRMED"] },
      },
      select: {
        id: true,
        specialistId: true,
        startMinutes: true,
        endMinutes: true,
        status: true,
      },
    });

    const availability = computeAvailableSlots({
      date,
      now: new Date(),
      totalDurationMinutes,
      slotIntervalMinutes: business.slotIntervalMinutes,
      bookingNoticeMinutes: business.bookingNoticeMinutes,
      maxAdvanceDays: business.maxAdvanceDays,
      businessHour,
      blockedDates: business.blockedDates,
      specialists: business.specialists,
      preferredSpecialistId: specialistId,
      existingAppointments,
    });

    return NextResponse.json({
      ...availability,
      totalDurationMinutes,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
