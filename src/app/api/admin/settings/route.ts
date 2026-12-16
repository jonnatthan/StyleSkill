import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { settingsSchema } from "@/lib/validators";
import { sanitizePhone } from "@/lib/whatsapp";
import { handleApiError } from "@/lib/api-utils";
import { requireActiveBusinessAccess } from "@/lib/subscription";

export async function GET() {
  try {
    const session = await requireAdminSession();
    const [business, adminUser] = await Promise.all([
      prisma.business.findUnique({
        where: { id: session.businessId },
      }),
      prisma.adminUser.findUnique({
        where: { id: session.userId },
        select: { id: true, email: true, phone: true, name: true },
      }),
    ]);

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado." }, { status: 404 });
    }
    return NextResponse.json({ business, adminUser });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const body = await request.json();
    const parsed = settingsSchema.parse(body);

    if (parsed.slug) {
      const slugConflict = await prisma.business.findFirst({
        where: {
          slug: parsed.slug,
          NOT: { id: session.businessId },
        },
        select: { id: true },
      });
      if (slugConflict) {
        return NextResponse.json(
          { error: "Ese enlace público ya está en uso por otro salón. Prueba con otro." },
          { status: 409 }
        );
      }
    }

    const business = await prisma.business.update({
      where: { id: session.businessId },
      data: {
        ...parsed,
        whatsappNumber: sanitizePhone(parsed.whatsappNumber),
      },
    });

    return NextResponse.json({ business });
  } catch (error) {
    return handleApiError(error);
  }
}
