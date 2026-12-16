import { prisma } from "@/lib/prisma";

const DAY_MS = 24 * 60 * 60 * 1000;

export type EffectiveSubscriptionStatus =
  | "LIFETIME_FREE"
  | "TRIAL"
  | "ACTIVE"
  | "EXPIRED"
  | "SUSPENDED";

export interface SubscriptionSnapshotInput {
  isActive?: boolean;
  isLifetimeFree: boolean;
  subscriptionPlan?: string | null;
  subscriptionStatus: string;
  trialEndsAt: Date | string | null;
  paidUntil: Date | string | null;
}

export interface EvaluatedSubscription {
  effectiveStatus: EffectiveSubscriptionStatus;
  isAccessAllowed: boolean;
  isLifetimeFree: boolean;
  daysRemaining: number | null;
  expiresAt: string | null;
  label: string;
}

export class SubscriptionRequiredError extends Error {
  constructor(
    message = "Tu periodo de prueba de 14 días o tu mensualidad venció. Renueva en Suscripción para continuar."
  ) {
    super(message);
    this.name = "SubscriptionRequiredError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "No tienes permisos para realizar esta acción.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

function toDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function evaluateSubscription(
  business: SubscriptionSnapshotInput,
  now = new Date()
): EvaluatedSubscription {
  if (business.isLifetimeFree || business.subscriptionStatus === "LIFETIME_FREE") {
    return {
      effectiveStatus: "LIFETIME_FREE",
      isAccessAllowed: true,
      isLifetimeFree: true,
      daysRemaining: null,
      expiresAt: null,
      label: "Gratis de por vida",
    };
  }

  if (business.isActive === false || business.subscriptionStatus === "SUSPENDED") {
    const fallbackDate = toDate(business.paidUntil) ?? toDate(business.trialEndsAt);
    return {
      effectiveStatus: "SUSPENDED",
      isAccessAllowed: false,
      isLifetimeFree: false,
      daysRemaining: 0,
      expiresAt: fallbackDate ? fallbackDate.toISOString() : null,
      label: "Suspendida",
    };
  }

  const paidUntil = toDate(business.paidUntil);
  if (paidUntil && paidUntil.getTime() > now.getTime()) {
    const daysRemaining = Math.max(1, Math.ceil((paidUntil.getTime() - now.getTime()) / DAY_MS));
    return {
      effectiveStatus: "ACTIVE",
      isAccessAllowed: true,
      isLifetimeFree: false,
      daysRemaining,
      expiresAt: paidUntil.toISOString(),
      label: `Activa · ${daysRemaining} ${daysRemaining === 1 ? "día" : "días"}`,
    };
  }

  const trialEndsAt = toDate(business.trialEndsAt);
  if (trialEndsAt && trialEndsAt.getTime() > now.getTime()) {
    const daysRemaining = Math.max(1, Math.ceil((trialEndsAt.getTime() - now.getTime()) / DAY_MS));
    return {
      effectiveStatus: "TRIAL",
      isAccessAllowed: true,
      isLifetimeFree: false,
      daysRemaining,
      expiresAt: trialEndsAt.toISOString(),
      label: `Prueba · ${daysRemaining} ${daysRemaining === 1 ? "día" : "días"}`,
    };
  }

  const expiredAt = paidUntil ?? trialEndsAt ?? null;
  return {
    effectiveStatus: "EXPIRED",
    isAccessAllowed: false,
    isLifetimeFree: false,
    daysRemaining: 0,
    expiresAt: expiredAt ? expiredAt.toISOString() : null,
    label: "Vencida",
  };
}

export function calculateNextPaidUntil(
  currentPaidUntil: Date | string | null | undefined,
  months = 1,
  now = new Date()
): Date {
  const existing = toDate(currentPaidUntil);
  const base = existing && existing.getTime() > now.getTime() ? existing : now;
  const safeMonths = Math.max(1, Math.round(months));
  return new Date(base.getTime() + safeMonths * 30 * DAY_MS);
}

export async function getOrCreatePlatformSettings() {
  return prisma.platformSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      platformName: "StyleSkill",
      ownerWhatsapp: "573001234567",
      defaultMonthlyPrice: 49000,
      defaultCurrency: "COP",
      trialDays: 14,
      nequiNumber: "300 123 4567",
      daviplataNumber: "300 123 4567",
      bankDetails: "Cuenta de Ahorros Bancolombia - Configura tu número aquí",
      paymentInstructions:
        "Realiza el pago en línea o transfiere a Nequi / Daviplata y adjunta tu referencia para activar 30 días de licencia.",
    },
  });
}

export async function requireActiveBusinessAccess(businessId: string) {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: {
      id: true,
      isActive: true,
      isLifetimeFree: true,
      subscriptionPlan: true,
      subscriptionStatus: true,
      trialEndsAt: true,
      paidUntil: true,
    },
  });

  if (!business) {
    throw new SubscriptionRequiredError("Negocio no encontrado o inactivo.");
  }

  const evaluation = evaluateSubscription(business);
  if (!evaluation.isAccessAllowed) {
    throw new SubscriptionRequiredError();
  }

  return evaluation;
}
