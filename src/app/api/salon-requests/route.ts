import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-utils";
import { salonRequestSchema } from "@/lib/validators";
import { getOrCreatePlatformSettings } from "@/lib/subscription";
import { buildWhatsAppUrl, sanitizePhone } from "@/lib/whatsapp";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = salonRequestSchema.parse(body);

    const created = await prisma.salonRequest.create({
      data: {
        salonName: parsed.salonName,
        ownerName: parsed.ownerName,
        ownerEmail: parsed.ownerEmail.toLowerCase(),
        ownerPhone: sanitizePhone(parsed.ownerPhone),
        category: parsed.category,
        cityAddress: parsed.cityAddress || "",
        notes: parsed.notes || "",
        status: "PENDING",
      },
    });

    const platform = await getOrCreatePlatformSettings();
    const msg = [
      `Hola, acabo de solicitar acceso en *${platform.platformName}* para configurar mi salón:`,
      `• Salón: *${created.salonName}* (${created.category})`,
      `• Dueña / Admin: ${created.ownerName}`,
      `• Correo: ${created.ownerEmail}`,
      `• WhatsApp: ${parsed.ownerPhone}`,
      created.cityAddress ? `• Ubicación: ${created.cityAddress}` : "",
      `• Solicito activar la prueba gratis de ${platform.trialDays} días.`,
    ]
      .filter(Boolean)
      .join("\n");

    const whatsappUrl = buildWhatsAppUrl(platform.ownerWhatsapp, msg);

    return NextResponse.json(
      {
        request: created,
        whatsappUrl,
        trialDays: platform.trialDays,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
