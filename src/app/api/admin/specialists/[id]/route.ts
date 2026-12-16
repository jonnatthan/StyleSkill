import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { specialistSchema } from "@/lib/validators";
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
    const parsed = specialistSchema.partial().parse(body);

    const existing = await prisma.specialist.findFirst({
      where: { id, businessId: session.businessId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Especialista no encontrado." }, { status: 404 });
    }

    const specialist = await prisma.specialist.update({
      where: { id: existing.id },
      data: parsed,
    });

    return NextResponse.json({ specialist });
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

    const existing = await prisma.specialist.findFirst({
      where: { id, businessId: session.businessId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Especialista no encontrado." }, { status: 404 });
    }

    await prisma.specialist.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
