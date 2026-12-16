import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { adminAppointmentPatchSchema, canAdminTransition } from "@/lib/validators";
import {
  formatMinutesToTime,
  hasTimeConflict,
  parseTimeToMinutes,
} from "@/lib/availability";
import { buildAdminDecisionMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { formatDateLong, formatPrice, formatTime12h } from "@/lib/formatting";
import { handleApiError } from "@/lib/api-utils";
import { requireActiveBusinessAccess } from "@/lib/subscription";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminAppointmentPatchSchema.parse(body);

    const existing = await prisma.appointment.findFirst({
      where: { id, businessId: session.businessId },
      include: {
        business: true,
        client: true,
        specialist: true,
        services: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Cita no encontrada." }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    let notificationKind: string | null = null;

    if (parsed.action === "UPDATE_NOTES") {
      updateData.adminNotes = parsed.adminNotes ?? null;
    } else if (parsed.action === "RESCHEDULE") {
      if (!parsed.date || !parsed.startTime) {
        return NextResponse.json(
          { error: "Debes indicar la nueva fecha y hora." },
          { status: 400 }
        );
      }
      const newStartMinutes = parseTimeToMinutes(parsed.startTime);
      const newEndMinutes = newStartMinutes + existing.totalDurationMinutes;
      const newEndTime = formatMinutesToTime(newEndMinutes);
      const targetSpecialistId =
        parsed.specialistId !== undefined ? parsed.specialistId : existing.specialistId;

      const sameDayAppointments = await prisma.appointment.findMany({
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

      if (
        hasTimeConflict(
          newStartMinutes,
          newEndMinutes,
          sameDayAppointments,
          targetSpecialistId,
          existing.id
        )
      ) {
        return NextResponse.json(
          { error: "Ese horario entra en conflicto con otra cita existente." },
          { status: 409 }
        );
      }

      updateData.date = parsed.date;
      updateData.startTime = parsed.startTime;
      updateData.endTime = newEndTime;
      updateData.startMinutes = newStartMinutes;
      updateData.endMinutes = newEndMinutes;
      updateData.specialistId = targetSpecialistId;
      if (existing.status === "PENDING") {
        updateData.status = "CONFIRMED";
      }
      updateData.reviewedAt = new Date();
      if (parsed.adminNotes !== undefined) {
        updateData.adminNotes = parsed.adminNotes;
      }
      notificationKind = "RESCHEDULED";
    } else {
      const actionToStatus: Record<string, string> = {
        ACCEPT: "CONFIRMED",
        REJECT: "REJECTED",
        COMPLETE: "COMPLETED",
        NO_SHOW: "NO_SHOW",
        CANCEL: "CANCELLED",
      };
      const targetStatus = actionToStatus[parsed.action];

      if (!canAdminTransition(existing.status, targetStatus)) {
        return NextResponse.json(
          { error: "Esta transición de estado no es válida para la cita actual." },
          { status: 400 }
        );
      }

      if (targetStatus === "CONFIRMED") {
        const sameDayAppointments = await prisma.appointment.findMany({
          where: {
            businessId: session.businessId,
            date: existing.date,
            status: { in: ["CONFIRMED"] },
          },
          select: {
            id: true,
            specialistId: true,
            startMinutes: true,
            endMinutes: true,
            status: true,
          },
        });
        if (
          hasTimeConflict(
            existing.startMinutes,
            existing.endMinutes,
            sameDayAppointments,
            existing.specialistId,
            existing.id
          )
        ) {
          return NextResponse.json(
            {
              error:
                "Ya hay otra cita confirmada en esa franja. Reprograma esta cita antes de aceptarla.",
            },
            { status: 409 }
          );
        }
      }

      updateData.status = targetStatus;
      updateData.reviewedAt = new Date();
      if (parsed.reason !== undefined && parsed.reason !== null && parsed.reason !== "") {
        updateData.adminNotes = parsed.reason;
      } else if (parsed.adminNotes !== undefined) {
        updateData.adminNotes = parsed.adminNotes;
      }

      if (targetStatus === "CONFIRMED" || targetStatus === "REJECTED") {
        notificationKind = targetStatus;
      }
    }

    const updated = await prisma.appointment.update({
      where: { id: existing.id },
      data: updateData,
      include: {
        business: true,
        client: true,
        specialist: true,
        services: true,
      },
    });

    let whatsappUrl: string | null = null;
    if (notificationKind) {
      const origin = new URL(request.url).origin;
      const trackingUrl = `${origin}/b/${updated.business.slug}/cita/${updated.code}`;
      const servicesLabel = updated.services.map((s) => s.serviceName).join(", ");
      const msg = buildAdminDecisionMessage(notificationKind, {
        businessName: updated.business.name,
        clientName: updated.client.name,
        code: updated.code,
        dateLabel: formatDateLong(updated.date),
        startTime: formatTime12h(updated.startTime),
        servicesLabel,
        totalPriceLabel: formatPrice(
          updated.totalPrice,
          updated.business.currencySymbol,
          updated.business.currency
        ),
        specialistName: updated.specialist?.name,
        reason: updated.adminNotes,
        trackingUrl,
      });
      whatsappUrl = buildWhatsAppUrl(updated.client.phone, msg);
    }

    return NextResponse.json({ appointment: updated, whatsappUrl });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const { id } = await context.params;

    const existing = await prisma.appointment.findFirst({
      where: { id, businessId: session.businessId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Cita no encontrada." }, { status: 404 });
    }

    await prisma.appointment.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
