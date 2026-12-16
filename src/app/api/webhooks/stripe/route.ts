import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activateBusinessPayment, verifyStripeWebhookSignature } from "@/lib/payments";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const sig = request.headers.get("stripe-signature");

    if (!verifyStripeWebhookSignature(rawBody, sig)) {
      return NextResponse.json({ error: "Firma Stripe inválida." }, { status: 401 });
    }

    const event = JSON.parse(rawBody) as {
      type?: string;
      data?: {
        object?: {
          id?: string;
          payment_status?: string;
          client_reference_id?: string;
          metadata?: { paymentId?: string; reference?: string };
        };
      };
    };

    if (event.type !== "checkout.session.completed") {
      return NextResponse.json({ ignored: true });
    }

    const obj = event.data?.object;
    if (!obj || obj.payment_status !== "paid") {
      return NextResponse.json({ ignored: true });
    }

    const paymentId = obj.metadata?.paymentId;
    const reference = obj.metadata?.reference || obj.client_reference_id;

    const payment = paymentId
      ? await prisma.subscriptionPayment.findUnique({ where: { id: paymentId } })
      : reference
      ? await prisma.subscriptionPayment.findUnique({ where: { reference } })
      : null;

    if (!payment) {
      return NextResponse.json({ error: "Pago no encontrado." }, { status: 404 });
    }

    await activateBusinessPayment(payment.id, obj.id ?? null);
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook error:", error);
    return NextResponse.json({ error: "Error procesando webhook Stripe." }, { status: 400 });
  }
}
