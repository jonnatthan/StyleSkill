import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { requireActiveBusinessAccess } from "@/lib/subscription";

export async function GET(request: Request) {
  try {
    const session = await requireAdminSession();
    await requireActiveBusinessAccess(session.businessId);
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim();

    const where: Record<string, unknown> = {
      businessId: session.businessId,
    };
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { phone: { contains: q } },
      ];
    }

    const clients = await prisma.client.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: {
        appointments: {
          orderBy: { date: "desc" },
          select: {
            id: true,
            code: true,
            date: true,
            startTime: true,
            status: true,
            totalPrice: true,
            services: { select: { serviceName: true } },
          },
        },
      },
    });

    const formatted = clients.map((c) => {
      const completedOrConfirmed = c.appointments.filter((a) =>
        ["CONFIRMED", "COMPLETED"].includes(a.status)
      );
      const totalSpent = completedOrConfirmed.reduce((s, a) => s + a.totalPrice, 0);
      return {
        id: c.id,
        name: c.name,
        phone: c.phone,
        email: c.email,
        notes: c.notes,
        totalVisits: c.appointments.length,
        totalSpent,
        lastVisitDate: c.appointments[0]?.date ?? null,
        recentAppointments: c.appointments.slice(0, 5),
      };
    });

    return NextResponse.json({ clients: formatted });
  } catch (error) {
    return handleApiError(error);
  }
}
