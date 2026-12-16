import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-utils";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const normalizedCode = code.trim().toUpperCase();

    const appointment = await prisma.appointment.findUnique({
      where: { code: normalizedCode },
      include: {
        business: {
          select: {
            id: true,
            slug: true,
            name: true,
            category: true,
            phone: true,
            whatsappNumber: true,
            address: true,
            currency: true,
            currencySymbol: true,
            accentColor: true,
          },
        },
        client: {
          select: {
            name: true,
            phone: true,
          },
        },
        specialist: {
          select: {
            id: true,
            name: true,
          },
        },
        services: true,
      },
    });

    if (!appointment) {
      return NextResponse.json(
        { error: "No encontramos ninguna cita con ese código." },
        { status: 404 }
      );
    }

    return NextResponse.json({ appointment });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const normalizedCode = code.trim().toUpperCase();
    const body = await request.json().catch(() => ({}));

    if (body?.action !== "CANCEL") {
      return NextResponse.json({ error: "Acción no permitida." }, { status: 400 });
    }

    const existing = await prisma.appointment.findUnique({
      where: { code: normalizedCode },
    });

    if (!existing) {
      return NextResponse.json({ error: "Cita no encontrada." }, { status: 404 });
    }

    if (!["PENDING", "CONFIRMED"].includes(existing.status)) {
      return NextResponse.json(
        { error: "Esta cita ya no se puede cancelar." },
        { status: 400 }
      );
    }

    const updated = await prisma.appointment.update({
      where: { id: existing.id },
      data: {
        status: "CANCELLED",
        adminNotes: existing.adminNotes
          ? `${existing.adminNotes}\nCancelada por la clienta.`
          : "Cancelada por la clienta desde la página de seguimiento.",
      },
      include: {
        business: {
          select: {
            id: true,
            slug: true,
            name: true,
            category: true,
            phone: true,
            whatsappNumber: true,
            address: true,
            currency: true,
            currencySymbol: true,
            accentColor: true,
          },
        },
        client: { select: { name: true, phone: true } },
        specialist: { select: { id: true, name: true } },
        services: true,
      },
    });

    return NextResponse.json({ appointment: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
