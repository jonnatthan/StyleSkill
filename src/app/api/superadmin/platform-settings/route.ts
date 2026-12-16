import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-utils";
import { requireSuperAdminSession } from "@/lib/superadmin-auth";
import { platformSettingsSchema } from "@/lib/validators";
import { sanitizePhone } from "@/lib/whatsapp";

export async function PATCH(request: Request) {
  try {
    await requireSuperAdminSession();
    const body = await request.json();
    const parsed = platformSettingsSchema.parse(body);

    const updated = await prisma.platformSettings.upsert({
      where: { id: "default" },
      update: {
        ...parsed,
        ownerWhatsapp: sanitizePhone(parsed.ownerWhatsapp),
      },
      create: {
        id: "default",
        ...parsed,
        ownerWhatsapp: sanitizePhone(parsed.ownerWhatsapp),
      },
    });

    return NextResponse.json({ platformSettings: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
