import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { serviceSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-utils";
import { requireActiveBusinessAccess } from "@/lib/subscription";

export async function GET() {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const services = await prisma.service.findMany({
      where: { businessId: session.businessId },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    return NextResponse.json({ services });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const body = await request.json();
    const parsed = serviceSchema.parse(body);

    const maxOrder = await prisma.service.aggregate({
      where: { businessId: session.businessId },
      _max: { sortOrder: true },
    });

    const service = await prisma.service.create({
      data: {
        businessId: session.businessId,
        name: parsed.name,
        category: parsed.category,
        description: parsed.description,
        durationMinutes: parsed.durationMinutes,
        price: parsed.price,
        isActive: parsed.isActive,
        isFeatured: parsed.isFeatured,
        sortOrder: parsed.sortOrder || (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    return NextResponse.json({ service }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
