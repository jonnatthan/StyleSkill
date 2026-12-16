import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    const session = await requireAdminSession();
    const url = new URL(request.url);
    const now = new Date();
    const year = Number(url.searchParams.get("year")) || now.getFullYear();
    const month = Number(url.searchParams.get("month")) || now.getMonth() + 1;

    if (year < 2020 || year > 2100 || month < 1 || month > 12) {
      return NextResponse.json({ error: "Año o mes inválido." }, { status: 400 });
    }

    const prefix = `${year}-${String(month).padStart(2, "0")}`;

    const [appointments, hours, blockedDates] = await Promise.all([
      prisma.appointment.findMany({
        where: {
          businessId: session.businessId,
          date: { startsWith: prefix },
        },
        select: {
          date: true,
          status: true,
        },
      }),
      prisma.businessHour.findMany({
        where: { businessId: session.businessId },
        orderBy: { dayOfWeek: "asc" },
      }),
      prisma.blockedDate.findMany({
        where: {
          businessId: session.businessId,
          date: { startsWith: prefix },
        },
      }),
    ]);

    const daysInMonth = new Date(year, month, 0).getDate();
    const closedWeekdays = new Set(hours.filter((h) => !h.isOpen).map((h) => h.dayOfWeek));
    const fullDayBlocks = new Set(
      blockedDates.filter((b) => b.isFullDay).map((b) => b.date)
    );
    const partialBlocks = new Set(
      blockedDates.filter((b) => !b.isFullDay).map((b) => b.date)
    );

    const days: Record<
      string,
      { confirmed: number; pending: number; rejected: number; isBlocked: boolean }
    > = {};

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${prefix}-${String(d).padStart(2, "0")}`;
      const dow = new Date(year, month - 1, d).getDay();
      days[dateStr] = {
        confirmed: 0,
        pending: 0,
        rejected: 0,
        isBlocked:
          closedWeekdays.has(dow) ||
          fullDayBlocks.has(dateStr) ||
          partialBlocks.has(dateStr),
      };
    }

    for (const appt of appointments) {
      const bucket = days[appt.date];
      if (!bucket) continue;
      if (appt.status === "CONFIRMED" || appt.status === "COMPLETED") {
        bucket.confirmed += 1;
      } else if (appt.status === "PENDING") {
        bucket.pending += 1;
      } else if (appt.status === "REJECTED") {
        bucket.rejected += 1;
      }
    }

    return NextResponse.json({ year, month, days });
  } catch (error) {
    return handleApiError(error);
  }
}
