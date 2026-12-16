import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import {
  computeAvailableSlots,
  getDayOfWeekFromDateString,
  toLocalDateString,
} from "@/lib/availability";
import { generateBookingCode } from "@/lib/booking-code";
import { sanitizePhone } from "@/lib/whatsapp";
import { handleApiError } from "@/lib/api-utils";
import { requireActiveBusinessAccess } from "@/lib/subscription";

const SAMPLE_CLIENTS = [
  {
    name: "Mariana Vélez",
    phone: "312 654 9870",
    notes: "Quiero iluminaciones suaves y puntas hidratadas.",
  },
  {
    name: "Laura Restrepo",
    phone: "318 234 5610",
    notes: "Corte en capas y cepillado liso para evento.",
  },
  {
    name: "Paula Andrea Gil",
    phone: "301 998 4412",
    notes: "Manicure semipermanente tono nude rosado.",
  },
];

export async function POST() {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);

    const business = await prisma.business.findUnique({
      where: { id: session.businessId },
      include: {
        hours: true,
        services: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
        specialists: { where: { isActive: true } },
      },
    });

    if (!business || business.services.length === 0) {
      return NextResponse.json(
        { error: "Agrega al menos un servicio activo para simular citas." },
        { status: 400 }
      );
    }

    const pickedService =
      business.services[Math.floor(Math.random() * business.services.length)];
    const pickedClient =
      SAMPLE_CLIENTS[Math.floor(Math.random() * SAMPLE_CLIENTS.length)];

    const now = new Date();
    let chosenDate = toLocalDateString(now);
    let chosenSlot: {
      startTime: string;
      endTime: string;
      startMinutes: number;
      endMinutes: number;
      availableSpecialistIds: string[];
    } | null = null;

    for (let offset = 0; offset < 14; offset++) {
      const candidate = new Date(now);
      candidate.setDate(candidate.getDate() + offset);
      const dateStr = toLocalDateString(candidate);
      const dow = getDayOfWeekFromDateString(dateStr);
      const businessHour = business.hours.find((h) => h.dayOfWeek === dow);

      const [blockedDates, existingAppointments] = await Promise.all([
        prisma.blockedDate.findMany({
          where: { businessId: business.id, date: dateStr },
        }),
        prisma.appointment.findMany({
          where: {
            businessId: business.id,
            date: dateStr,
            status: { in: ["PENDING", "CONFIRMED"] },
          },
          select: {
            id: true,
            specialistId: true,
            startMinutes: true,
            endMinutes: true,
            status: true,
          },
        }),
      ]);

      const availability = computeAvailableSlots({
        date: dateStr,
        now,
        totalDurationMinutes: pickedService.durationMinutes,
        slotIntervalMinutes: business.slotIntervalMinutes,
        bookingNoticeMinutes: business.bookingNoticeMinutes,
        maxAdvanceDays: business.maxAdvanceDays,
        businessHour,
        blockedDates,
        specialists: business.specialists,
        preferredSpecialistId: null,
        existingAppointments,
      });

      if (availability.slots.length > 0) {
        chosenDate = dateStr;
        chosenSlot = availability.slots[0];
        break;
      }
    }

    if (!chosenSlot) {
      return NextResponse.json(
        { error: "No encontramos franjas libres en los próximos 14 días." },
        { status: 409 }
      );
    }

    const normalizedPhone = sanitizePhone(pickedClient.phone);
    const client = await prisma.client.upsert({
      where: {
        businessId_normalizedPhone: {
          businessId: business.id,
          normalizedPhone,
        },
      },
      update: { name: pickedClient.name, phone: pickedClient.phone },
      create: {
        businessId: business.id,
        name: pickedClient.name,
        phone: pickedClient.phone,
        normalizedPhone,
      },
    });

    let code = generateBookingCode(business.name);
    for (let i = 0; i < 5; i++) {
      const exists = await prisma.appointment.findUnique({ where: { code } });
      if (!exists) break;
      code = generateBookingCode(business.name);
    }

    const appointment = await prisma.appointment.create({
      data: {
        code,
        businessId: business.id,
        clientId: client.id,
        specialistId: chosenSlot.availableSpecialistIds[0] ?? null,
        date: chosenDate,
        startTime: chosenSlot.startTime,
        endTime: chosenSlot.endTime,
        startMinutes: chosenSlot.startMinutes,
        endMinutes: chosenSlot.endMinutes,
        totalDurationMinutes: pickedService.durationMinutes,
        totalPrice: pickedService.price,
        status: "PENDING",
        clientNotes: pickedClient.notes,
        source: "ONLINE",
        services: {
          create: [
            {
              serviceId: pickedService.id,
              serviceName: pickedService.name,
              durationMinutes: pickedService.durationMinutes,
              price: pickedService.price,
            },
          ],
        },
      },
      include: {
        client: { select: { id: true, name: true, phone: true } },
        specialist: { select: { id: true, name: true } },
        services: true,
      },
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
