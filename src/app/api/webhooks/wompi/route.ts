import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activateBusinessPayment, verifyWompiWebhookSignature } from "@/lib/payments";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    const checksum = request.headers.get("x-event-checksum");

    if (!verifyWompiWebhookSignature(payload, checksum)) {
      return NextResponse.json({ error: "Firma Wompi inválida." }, { status: 401 });
    }

    const data = payload.data as
      | { transaction?: { status?: string; reference?: string; id?: string } }
      | undefined;
    const tx = data?.transaction;

    if (!tx || tx.status !== "APPROVED" || !tx.reference) {
      return NextResponse.json({ ignored: true });
    }

    const payment = await prisma.subscriptionPayment.findUnique({
      where: { reference: tx.reference },
    });

    if (!payment) {
      return NextResponse.json({ error: "Referencia no encontrada." }, { status: 404 });
    }

    await activateBusinessPayment(payment.id, tx.id ? String(tx.id) : null);
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Wompi webhook error:", error);
    return NextResponse.json({ error: "Error procesando webhook Wompi." }, { status: 400 });
  }
}
