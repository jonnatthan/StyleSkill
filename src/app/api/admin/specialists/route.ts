import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { specialistSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-utils";
import { requireActiveBusinessAccess } from "@/lib/subscription";

export async function GET() {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const specialists = await prisma.specialist.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { appointments: true },
        },
      },
    });
    return NextResponse.json({ specialists });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const body = await request.json();
    const parsed = specialistSchema.parse(body);

    const specialist = await prisma.specialist.create({
      data: {
        businessId: session.businessId,
        name: parsed.name,
        specialty: parsed.specialty,
        isActive: parsed.isActive,
      },
    });

    return NextResponse.json({ specialist }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
