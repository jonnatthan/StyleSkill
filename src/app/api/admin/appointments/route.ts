import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { manualBookingSchema } from "@/lib/validators";
import {
  formatMinutesToTime,
  hasTimeConflict,
  parseTimeToMinutes,
} from "@/lib/availability";
import { generateBookingCode } from "@/lib/booking-code";
import { sanitizePhone } from "@/lib/whatsapp";
import { handleApiError } from "@/lib/api-utils";
import { requireActiveBusinessAccess } from "@/lib/subscription";

export async function GET(request: Request) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const date = url.searchParams.get("date");
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const q = url.searchParams.get("q")?.trim();

    const where: Record<string, unknown> = {
      businessId: session.businessId,
    };

    if (status && status !== "ALL") {
      where.status = status;
    }

    if (date) {
      where.date = date;
    } else if (from || to) {
      const dateFilter: Record<string, string> = {};
      if (from) dateFilter.gte = from;
      if (to) dateFilter.lte = to;
      where.date = dateFilter;
    }

    if (q) {
      where.OR = [
        { code: { contains: q.toUpperCase() } },
        { client: { name: { contains: q } } },
        { client: { phone: { contains: q } } },
      ];
    }

    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: [{ date: "desc" }, { startMinutes: "asc" }],
      include: {
        client: { select: { id: true, name: true, phone: true, notes: true } },
        specialist: { select: { id: true, name: true } },
        services: true,
      },
      take: 150,
    });

    return NextResponse.json({ appointments });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const body = await request.json();
    const parsed = manualBookingSchema.parse(body);

    const business = await prisma.business.findUnique({
      where: { id: session.businessId },
    });
    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado." }, { status: 404 });
    }

    const selectedServices = await prisma.service.findMany({
      where: {
        businessId: session.businessId,
        id: { in: parsed.serviceIds },
      },
    });

    if (selectedServices.length !== parsed.serviceIds.length) {
      return NextResponse.json(
        { error: "Uno o más servicios no pertenecen a este negocio." },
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
    const endTime = formatMinutesToTime(endMinutes);

    if (!parsed.force) {
      const existing = await prisma.appointment.findMany({
        where: {
          businessId: session.businessId,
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
      if (hasTimeConflict(startMinutes, endMinutes, existing, parsed.specialistId || null)) {
        return NextResponse.json(
          {
            error:
              "Ya existe una cita en ese horario. Elige otra hora o activa la opción de agendar de todas formas.",
          },
          { status: 409 }
        );
      }
    }

    const normalizedPhone = sanitizePhone(parsed.clientPhone);
    const client = await prisma.client.upsert({
      where: {
        businessId_normalizedPhone: {
          businessId: session.businessId,
          normalizedPhone,
        },
      },
      update: {
        name: parsed.clientName,
        phone: parsed.clientPhone,
        email: parsed.clientEmail || undefined,
      },
      create: {
        businessId: session.businessId,
        name: parsed.clientName,
        phone: parsed.clientPhone,
        normalizedPhone,
        email: parsed.clientEmail || null,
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
        businessId: session.businessId,
        clientId: client.id,
        specialistId: parsed.specialistId || null,
        date: parsed.date,
        startTime: parsed.startTime,
        endTime,
        startMinutes,
        endMinutes,
        totalDurationMinutes,
        totalPrice,
        status: "CONFIRMED",
        clientNotes: parsed.clientNotes || null,
        adminNotes: parsed.adminNotes || null,
        source: "MANUAL",
        reviewedAt: new Date(),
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
