import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { blockedDateSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-utils";
import { requireActiveBusinessAccess } from "@/lib/subscription";

export async function GET() {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const blockedDates = await prisma.blockedDate.findMany({
      where: { businessId: session.businessId },
      orderBy: { date: "asc" },
    });
    return NextResponse.json({ blockedDates });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const body = await request.json();
    const parsed = blockedDateSchema.parse(body);

    const blockedDate = await prisma.blockedDate.create({
      data: {
        businessId: session.businessId,
        date: parsed.date,
        reason: parsed.reason || null,
        isFullDay: parsed.isFullDay,
        startTime: parsed.isFullDay ? null : parsed.startTime || null,
        endTime: parsed.isFullDay ? null : parsed.endTime || null,
      },
    });

    return NextResponse.json({ blockedDate }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
