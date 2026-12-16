import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createBookingSchema } from "@/lib/validators";
import {
  computeAvailableSlots,
  getDayOfWeekFromDateString,
  parseTimeToMinutes,
} from "@/lib/availability";
import { generateBookingCode } from "@/lib/booking-code";
import {
  buildClientRequestMessage,
  buildWhatsAppUrl,
  sanitizePhone,
} from "@/lib/whatsapp";
import { formatDateLong, formatPrice, formatTime12h } from "@/lib/formatting";
import { handleApiError } from "@/lib/api-utils";
import { evaluateSubscription } from "@/lib/subscription";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const parsed = createBookingSchema.parse(body);

    const business = await prisma.business.findUnique({
      where: { slug, isActive: true },
      include: {
        hours: true,
        specialists: { where: { isActive: true } },
      },
    });

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado." }, { status: 404 });
    }
    if (!evaluateSubscription(business).isAccessAllowed) {
      return NextResponse.json(
        { error: "La agenda en línea de este salón se encuentra temporalmente pausada." },
        { status: 402 }
      );
    }

    const selectedServices = await prisma.service.findMany({
      where: {
        businessId: business.id,
        id: { in: parsed.serviceIds },
        isActive: true,
      },
    });

    if (selectedServices.length !== parsed.serviceIds.length) {
      return NextResponse.json(
        { error: "Uno o más servicios ya no están disponibles." },
        { status: 400 }
      );
    }

    const totalDurationMinutes = selectedServices.reduce(
      (sum, s) => sum + s.durationMinutes,
      0
    );
    const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
    const startMinutes = parseTimeToMinutes(parsed.startTime);
    const endMinutes = startMinutes + totalDurationMinutes;

    const result = await prisma.$transaction(async (tx) => {
      const dayOfWeek = getDayOfWeekFromDateString(parsed.date);
      const businessHour = business.hours.find((h) => h.dayOfWeek === dayOfWeek);
      const blockedDates = await tx.blockedDate.findMany({
        where: { businessId: business.id, date: parsed.date },
      });

      const existingAppointments = await tx.appointment.findMany({
        where: {
          businessId: business.id,
          date: parsed.date,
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
        date: parsed.date,
        now: new Date(),
        totalDurationMinutes,
        slotIntervalMinutes: business.slotIntervalMinutes,
        bookingNoticeMinutes: business.bookingNoticeMinutes,
        maxAdvanceDays: business.maxAdvanceDays,
        businessHour,
        blockedDates,
        specialists: business.specialists,
        preferredSpecialistId: parsed.specialistId || null,
        existingAppointments,
      });

      const matchingSlot = availability.slots.find(
        (slot) => slot.startMinutes === startMinutes && slot.endMinutes === endMinutes
      );

      if (!matchingSlot) {
        return { conflict: true as const };
      }

      const assignedSpecialistId =
        parsed.specialistId ||
        (matchingSlot.availableSpecialistIds.length > 0
          ? matchingSlot.availableSpecialistIds[0]
          : null);

      const normalizedPhone = sanitizePhone(parsed.clientPhone);
      const client = await tx.client.upsert({
        where: {
          businessId_normalizedPhone: {
            businessId: business.id,
            normalizedPhone,
          },
        },
        update: {
          name: parsed.clientName,
          phone: parsed.clientPhone,
          email: parsed.clientEmail || undefined,
        },
        create: {
          businessId: business.id,
          name: parsed.clientName,
          phone: parsed.clientPhone,
          normalizedPhone,
          email: parsed.clientEmail || null,
        },
      });

      let code = generateBookingCode(business.name);
      for (let i = 0; i < 5; i++) {
        const exists = await tx.appointment.findUnique({ where: { code } });
        if (!exists) break;
        code = generateBookingCode(business.name);
      }

      const initialStatus = business.autoConfirm ? "CONFIRMED" : "PENDING";

      const appointment = await tx.appointment.create({
        data: {
          code,
          businessId: business.id,
          clientId: client.id,
          specialistId: assignedSpecialistId,
          date: parsed.date,
          startTime: matchingSlot.startTime,
          endTime: matchingSlot.endTime,
          startMinutes: matchingSlot.startMinutes,
          endMinutes: matchingSlot.endMinutes,
          totalDurationMinutes,
          totalPrice,
          status: initialStatus,
          clientNotes: parsed.clientNotes || null,
          source: "ONLINE",
          reviewedAt: business.autoConfirm ? new Date() : null,
          services: {
            create: selectedServices.map((s) => ({
              serviceId: s.id,
              serviceName: s.name,
              durationMinutes: s.durationMinutes,
              price: s.price,
            })),
          },
        },
        include: {
          services: true,
          specialist: { select: { id: true, name: true } },
          client: { select: { id: true, name: true, phone: true } },
        },
      });

      return { conflict: false as const, appointment };
    });

    if (result.conflict) {
      return NextResponse.json(
        {
          error:
            "Ese horario acaba de ocuparse o ya no está disponible. Elige otra hora por favor.",
        },
        { status: 409 }
      );
    }

    const origin = new URL(request.url).origin;
    const trackingPath = `/b/${business.slug}/cita/${result.appointment.code}`;
    const trackingUrl = `${origin}${trackingPath}`;
    const servicesLabel = result.appointment.services
      .map((s) => s.serviceName)
      .join(", ");

    const message = buildClientRequestMessage({
      businessName: business.name,
      clientName: result.appointment.client.name,
      code: result.appointment.code,
      dateLabel: formatDateLong(result.appointment.date),
      startTime: formatTime12h(result.appointment.startTime),
      servicesLabel,
      totalPriceLabel: formatPrice(
        result.appointment.totalPrice,
        business.currencySymbol,
        business.currency
      ),
      specialistName: result.appointment.specialist?.name,
      trackingUrl,
    });

    const whatsappUrl = buildWhatsAppUrl(business.whatsappNumber, message);

    return NextResponse.json(
      {
        appointment: result.appointment,
        trackingPath,
        whatsappUrl,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
