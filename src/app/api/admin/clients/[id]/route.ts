import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { requireActiveBusinessAccess } from "@/lib/subscription";

const patchClientSchema = z.object({
  notes: z.string().trim().max(1000).nullable().optional(),
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(7).max(25).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchClientSchema.parse(body);

    const existing = await prisma.client.findFirst({
      where: { id, businessId: session.businessId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Clienta no encontrada." }, { status: 404 });
    }

    const client = await prisma.client.update({
      where: { id: existing.id },
      data: parsed,
    });

    return NextResponse.json({ client });
  } catch (error) {
    return handleApiError(error);
  }
}
