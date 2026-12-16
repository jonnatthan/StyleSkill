import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sanitizePhone } from "@/lib/whatsapp";
import { handleApiError } from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const phoneParam = url.searchParams.get("phone") || "";
    const digits = sanitizePhone(phoneParam);

    if (digits.length < 6) {
      return NextResponse.json(
        { error: "Ingresa al menos 6 dígitos de tu celular o WhatsApp." },
        { status: 400 }
      );
    }

    const appointments = await prisma.appointment.findMany({
      where: {
        client: {
          normalizedPhone: { contains: digits },
        },
      },
      orderBy: [{ date: "desc" }, { startMinutes: "desc" }],
      include: {
        business: {
          select: {
            slug: true,
            name: true,
            currency: true,
            currencySymbol: true,
          },
        },
        client: { select: { name: true, phone: true } },
        specialist: { select: { name: true } },
        services: true,
      },
      take: 25,
    });

    return NextResponse.json({ appointments });
  } catch (error) {
    return handleApiError(error);
  }
}
