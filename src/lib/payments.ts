import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { calculateNextPaidUntil } from "@/lib/subscription";

export interface PaymentGatewayCapabilities {
  wompiEnabled: boolean;
  stripeEnabled: boolean;
  wompiEnv: "sandbox" | "production";
}

export function getPaymentGatewayCapabilities(): PaymentGatewayCapabilities {
  const wompiEnabled = Boolean(
    process.env.WOMPI_PUBLIC_KEY && process.env.WOMPI_INTEGRITY_SECRET
  );
  const stripeEnabled = Boolean(process.env.STRIPE_SECRET_KEY);
  const wompiEnv = process.env.WOMPI_ENV === "production" ? "production" : "sandbox";
  return { wompiEnabled, stripeEnabled, wompiEnv };
}

export function generatePaymentReference(slug: string): string {
  const prefix = slug.replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase() || "SALON";
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `SS-${prefix}-${Date.now().toString().slice(-6)}-${rand}`;
}

export function createWompiCheckoutUrl(input: {
  reference: string;
  amountCop: number;
  currency?: string;
  customerEmail?: string;
  redirectUrl: string;
}): string {
  const publicKey = process.env.WOMPI_PUBLIC_KEY;
  const integritySecret = process.env.WOMPI_INTEGRITY_SECRET;
  if (!publicKey || !integritySecret) {
    throw new Error("Wompi no está configurado en las variables de entorno.");
  }

  const currency = (input.currency || "COP").toUpperCase();
  const amountInCents = Math.round(input.amountCop * 100);
  const rawSignature = `${input.reference}${amountInCents}${currency}${integritySecret}`;
  const signature = crypto.createHash("sha256").update(rawSignature, "utf8").digest("hex");

  const params = new URLSearchParams({
    "public-key": publicKey,
    currency,
    "amount-in-cents": String(amountInCents),
    reference: input.reference,
    "signature:integrity": signature,
    "redirect-url": input.redirectUrl,
  });

  if (input.customerEmail) {
    params.set("customer-data:email", input.customerEmail);
  }

  return `https://checkout.wompi.co/p/?${params.toString()}`;
}

function getNestedValue(obj: Record<string, unknown>, dotPath: string): string {
  const parts = dotPath.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return "";
    }
  }
  return current === undefined || current === null ? "" : String(current);
}

export function verifyWompiWebhookSignature(
  payload: Record<string, unknown>,
  headerChecksum: string | null
): boolean {
  const eventsSecret = process.env.WOMPI_EVENTS_SECRET;
  if (!eventsSecret) return false;

  const signatureObj = payload.signature as
    | { properties?: string[]; checksum?: string }
    | undefined;
  const properties = Array.isArray(signatureObj?.properties)
    ? signatureObj.properties
    : [];
  const dataObj = (payload.data as Record<string, unknown>) || {};
  const timestamp = payload.timestamp ? String(payload.timestamp) : "";
  const providedChecksum = (headerChecksum || signatureObj?.checksum || "").toLowerCase();

  if (!properties.length || !timestamp || !providedChecksum) return false;

  const concatenatedProps = properties
    .map((propPath) => getNestedValue(dataObj, propPath))
    .join("");
  const expectedChecksum = crypto
    .createHash("sha256")
    .update(`${concatenatedProps}${timestamp}${eventsSecret}`, "utf8")
    .digest("hex")
    .toLowerCase();

  const bufA = Buffer.from(providedChecksum, "utf8");
  const bufB = Buffer.from(expectedChecksum, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function createStripeCheckoutSession(input: {
  reference: string;
  amount: number;
  currency: string;
  businessName: string;
  months: number;
  successUrl: string;
  cancelUrl: string;
  paymentId: string;
  businessId: string;
}): Promise<string> {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("Stripe no está configurado en las variables de entorno.");
  }

  const unitAmount = Math.round(input.amount * 100);
  const body = new URLSearchParams({
    mode: "payment",
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    client_reference_id: input.reference,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": input.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(unitAmount),
    "line_items[0][price_data][product_data][name]": `StyleSkill - ${input.businessName} (${input.months} ${
      input.months === 1 ? "mes" : "meses"
    })`,
    "metadata[paymentId]": input.paymentId,
    "metadata[businessId]": input.businessId,
    "metadata[reference]": input.reference,
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  const json = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !json.url) {
    throw new Error(json.error?.message || "No se pudo iniciar la sesión de pago en Stripe.");
  }
  return json.url;
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const pairs = signatureHeader.split(",").map((part) => part.trim().split("="));
  const timestamp = pairs.find(([k]) => k === "t")?.[1];
  const v1 = pairs.find(([k]) => k === "v1")?.[1];
  if (!timestamp || !v1) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");

  const bufA = Buffer.from(v1, "utf8");
  const bufB = Buffer.from(expected, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function activateBusinessPayment(paymentId: string, externalId?: string | null) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.subscriptionPayment.findUnique({
      where: { id: paymentId },
      include: { business: true },
    });

    if (!payment) {
      throw new Error("Pago no encontrado.");
    }
    if (payment.status === "PAID") {
      return { payment, business: payment.business };
    }

    const now = new Date();
    const existingPaidUntil = payment.business.paidUntil;
    const periodStart =
      existingPaidUntil && existingPaidUntil.getTime() > now.getTime()
        ? existingPaidUntil
        : now;
    const periodEnd = calculateNextPaidUntil(existingPaidUntil, payment.months, now);

    const updatedPayment = await tx.subscriptionPayment.update({
      where: { id: payment.id },
      data: {
        status: "PAID",
        externalId: externalId ?? payment.externalId,
        periodStart,
        periodEnd,
        paidAt: now,
      },
    });

    const updatedBusiness = await tx.business.update({
      where: { id: payment.businessId },
      data: {
        isActive: true,
        paidUntil: periodEnd,
        subscriptionStatus: payment.business.isLifetimeFree ? "LIFETIME_FREE" : "ACTIVE",
        subscriptionPlan: payment.business.isLifetimeFree ? "LIFETIME_FREE" : "MONTHLY_PRO",
      },
    });

    return { payment: updatedPayment, business: updatedBusiness };
  });
}
