import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toLocalDateString } from "@/lib/availability";
import { handleApiError } from "@/lib/api-utils";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const today = toLocalDateString(new Date());

    const business = await prisma.business.findUnique({
      where: { slug, isActive: true },
      include: {
        services: {
          where: { isActive: true },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        },
        specialists: {
          where: { isActive: true },
          orderBy: { name: "asc" },
        },
        hours: {
          orderBy: { dayOfWeek: "asc" },
        },
        blockedDates: {
          where: { date: { gte: today } },
          orderBy: { date: "asc" },
        },
      },
    });

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado." }, { status: 404 });
    }

    return NextResponse.json({ business });
  } catch (error) {
    return handleApiError(error);
  }
}
