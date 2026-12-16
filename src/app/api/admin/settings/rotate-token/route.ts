import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";

export async function POST() {
  try {
    const session = await requireAdminSession();

    const business = await prisma.business.findUnique({
      where: { id: session.businessId },
      select: { id: true, slug: true },
    });

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado." }, { status: 404 });
    }

    const prefix = business.slug.replace(/[^a-z0-9]/g, "").slice(0, 8) || "salon";
    const randomHex = crypto.randomBytes(3).toString("hex");
    const newToken = `tk_${prefix}_${randomHex}`;

    const updated = await prisma.business.update({
      where: { id: business.id },
      data: { publicToken: newToken },
      select: { publicToken: true, licenseCode: true },
    });

    return NextResponse.json({
      publicToken: updated.publicToken,
      licenseCode: updated.licenseCode,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
