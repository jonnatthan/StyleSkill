import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { subscriptionCheckoutSchema } from "@/lib/validators";
import { getOrCreatePlatformSettings } from "@/lib/subscription";
import {
  createStripeCheckoutSession,
  createWompiCheckoutUrl,
  generatePaymentReference,
  getPaymentGatewayCapabilities,
} from "@/lib/payments";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export async function POST(request: Request) {
  try {
    const session = await requireAdminSession();
    const body = await request.json();
    const parsed = subscriptionCheckoutSchema.parse(body);

    const [business, platformSettings] = await Promise.all([
      prisma.business.findUnique({ where: { id: session.businessId } }),
      getOrCreatePlatformSettings(),
    ]);

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado." }, { status: 404 });
    }

    if (business.isLifetimeFree) {
      return NextResponse.json(
        { error: "Este salón cuenta con licencia gratuita de por vida y no requiere pagos." },
        { status: 400 }
      );
    }

    const monthlyPrice =
      business.monthlyPrice > 0
        ? business.monthlyPrice
        : platformSettings.defaultMonthlyPrice;
    const currency = business.billingCurrency || platformSettings.defaultCurrency || "COP";
    const totalAmount = monthlyPrice * parsed.months;
    const reference = generatePaymentReference(business.slug);
    const caps = getPaymentGatewayCapabilities();

    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      new URL(request.url).origin ||
      "http://localhost:3000";

    if (parsed.provider === "WOMPI" && !caps.wompiEnabled) {
      return NextResponse.json(
        {
          error:
            "La pasarela Wompi aún no tiene llaves configuradas. Usa transferencia local o solicita activación por WhatsApp.",
        },
        { status: 400 }
      );
    }
    if (parsed.provider === "STRIPE" && !caps.stripeEnabled) {
      return NextResponse.json(
        {
          error:
            "La pasarela Stripe aún no tiene llaves configuradas. Usa transferencia local o solicita activación por WhatsApp.",
        },
        { status: 400 }
      );
    }

    const payment = await prisma.subscriptionPayment.create({
      data: {
        businessId: business.id,
        amount: totalAmount,
        currency,
        months: parsed.months,
        provider: parsed.provider,
        status: "PENDING",
        reference,
        payerNote: parsed.payerNote || null,
      },
    });

    if (parsed.provider === "WOMPI") {
      const checkoutUrl = createWompiCheckoutUrl({
        reference,
        amountCop: totalAmount,
        currency,
        customerEmail: session.email,
        redirectUrl: `${origin}/admin/suscripcion?ref=${encodeURIComponent(reference)}`,
      });
      return NextResponse.json({ payment, checkoutUrl }, { status: 201 });
    }

    if (parsed.provider === "STRIPE") {
      const checkoutUrl = await createStripeCheckoutSession({
        reference,
        amount: totalAmount,
        currency,
        businessName: business.name,
        months: parsed.months,
        successUrl: `${origin}/admin/suscripcion?paid=1&ref=${encodeURIComponent(reference)}`,
        cancelUrl: `${origin}/admin/suscripcion?cancelled=1`,
        paymentId: payment.id,
        businessId: business.id,
      });
      return NextResponse.json({ payment, checkoutUrl }, { status: 201 });
    }

    const msg = [
      `Hola, reporto el pago de mensualidad de *${business.name}* (${business.licenseCode}) en *${platformSettings.platformName}*:`,
      `• Referencia: *${reference}*`,
      `• Duración: *${parsed.months} ${parsed.months === 1 ? "mes" : "meses"}* (${parsed.months * 30} días)`,
      `• Monto: *${totalAmount.toLocaleString("es-CO")} ${currency}*`,
      parsed.payerNote ? `• Comprobante / Nota: ${parsed.payerNote}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const whatsappUrl = buildWhatsAppUrl(platformSettings.ownerWhatsapp, msg);
    return NextResponse.json({ payment, whatsappUrl }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
