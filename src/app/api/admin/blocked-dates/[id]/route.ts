import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { requireActiveBusinessAccess } from "@/lib/subscription";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const { id } = await context.params;

    const existing = await prisma.blockedDate.findFirst({
      where: { id, businessId: session.businessId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Bloqueo no encontrado." }, { status: 404 });
    }

    await prisma.blockedDate.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
