import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { toLocalDateString } from "@/lib/availability";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const session = await requireAdminSession();
    const today = toLocalDateString(new Date());

    const inSevenDays = new Date();
    inSevenDays.setDate(inSevenDays.getDate() + 7);
    const weekEnd = toLocalDateString(inSevenDays);

    const monthPrefix = today.slice(0, 7); // YYYY-MM

    const business = await prisma.business.findUnique({
      where: { id: session.businessId },
      select: {
        id: true,
        slug: true,
        name: true,
        currency: true,
        currencySymbol: true,
        accentColor: true,
      },
    });

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado." }, { status: 404 });
    }

    const [
      pendingCount,
      todayCount,
      weekConfirmedCount,
      monthRevenueAgg,
      pendingAppointments,
      todayAppointments,
    ] = await Promise.all([
      prisma.appointment.count({
        where: { businessId: session.businessId, status: "PENDING" },
      }),
      prisma.appointment.count({
        where: {
          businessId: session.businessId,
          date: today,
          status: { in: ["PENDING", "CONFIRMED", "COMPLETED"] },
        },
      }),
      prisma.appointment.count({
        where: {
          businessId: session.businessId,
          date: { gte: today, lte: weekEnd },
          status: "CONFIRMED",
        },
      }),
      prisma.appointment.aggregate({
        where: {
          businessId: session.businessId,
          date: { startsWith: monthPrefix },
          status: { in: ["CONFIRMED", "COMPLETED"] },
        },
        _sum: { totalPrice: true },
      }),
      prisma.appointment.findMany({
        where: { businessId: session.businessId, status: "PENDING" },
        orderBy: [{ date: "asc" }, { startMinutes: "asc" }],
        include: {
          client: { select: { id: true, name: true, phone: true } },
          specialist: { select: { id: true, name: true } },
          services: true,
        },
        take: 25,
      }),
      prisma.appointment.findMany({
        where: {
          businessId: session.businessId,
          date: today,
          status: { in: ["PENDING", "CONFIRMED", "COMPLETED"] },
        },
        orderBy: { startMinutes: "asc" },
        include: {
          client: { select: { id: true, name: true, phone: true } },
          specialist: { select: { id: true, name: true } },
          services: true,
        },
      }),
    ]);

    return NextResponse.json({
      business,
      kpis: {
        pendingCount,
        todayCount,
        weekConfirmedCount,
        monthEstimatedRevenue: monthRevenueAgg._sum.totalPrice ?? 0,
      },
      pendingAppointments,
      todayAppointments,
      today,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
