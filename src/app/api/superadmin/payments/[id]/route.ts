import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-utils";
import { requireSuperAdminSession } from "@/lib/superadmin-auth";
import { activateBusinessPayment } from "@/lib/payments";

const patchPaymentSchema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdminSession();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchPaymentSchema.parse(body);

    if (parsed.action === "APPROVE") {
      const result = await activateBusinessPayment(id);
      return NextResponse.json(result);
    }

    const updated = await prisma.subscriptionPayment.update({
      where: { id },
      data: { status: "REJECTED" },
    });

    return NextResponse.json({ payment: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
