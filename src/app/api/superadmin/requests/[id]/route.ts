import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-utils";
import { requireSuperAdminSession } from "@/lib/superadmin-auth";

const patchRequestSchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]),
  createdBusinessId: z.string().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchRequestSchema.parse(body);

    const updated = await prisma.salonRequest.update({
      where: { id },
      data: {
        status: parsed.status,
        ...(parsed.createdBusinessId ? { createdBusinessId: parsed.createdBusinessId } : {}),
      },
    });

    return NextResponse.json({ request: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
