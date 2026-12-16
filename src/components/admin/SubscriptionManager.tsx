"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Crown,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { formatDateMedium } from "@/lib/formatting";
import type { EvaluatedSubscription } from "@/lib/subscription";

interface PaymentRow {
  id: string;
  amount: number;
  currency: string;
  months: number;
  provider: string;
  status: string;
  reference: string;
  payerNote: string | null;
  periodEnd: string | null;
  paidAt: string | null;
  createdAt: string;
}

interface SubscriptionPayload {
  business: {
    id: string;
    name: string;
    slug: string;
    licenseCode: string;
    monthlyPrice: number;
    billingCurrency: string;
    accentColor: string;
  };
  subscription: EvaluatedSubscription;
  payments: PaymentRow[];
  platformSettings: {
    platformName: string;
    ownerWhatsapp: string;
    defaultMonthlyPrice: number;
    defaultCurrency: string;
    trialDays: number;
    nequiNumber: string;
    daviplataNumber: string;
    bankDetails: string;
    paymentInstructions: string;
  };
  gatewayCapabilities: {
    wompiEnabled: boolean;
    stripeEnabled: boolean;
    wompiEnv: "sandbox" | "production";
  };
}

const PLAN_OPTIONS: Array<{ months: 1 | 3 | 12; label: string }> = [
  { months: 1, label: "1 mes (30 días)" },
  { months: 3, label: "3 meses (90 días)" },
  { months: 12, label: "12 meses (1 año)" },
];

export function SubscriptionManager() {
  const [data, setData] = useState<SubscriptionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [months, setMonths] = useState<1 | 3 | 12>(1);
  const [payerNote, setPayerNote] = useState("");
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    message: string;
    whatsappUrl?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/subscription", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function startCheckout(provider: "WOMPI" | "STRIPE" | "MANUAL_TRANSFER") {
    setBusyProvider(provider);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/subscription/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ months, provider, payerNote }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "No se pudo iniciar el pago.");
        return;
      }

      if (json.checkoutUrl) {
        window.location.href = json.checkoutUrl;
        return;
      }

      setPayerNote("");
      setNotice({
        message: `Solicitud de pago registrada con referencia ${json.payment?.reference}. Envía tu comprobante por WhatsApp para activación inmediata.`,
        whatsappUrl: json.whatsappUrl,
      });
      await load();
    } finally {
      setBusyProvider(null);
    }
  }

  if (loading || !data) {
    return <p className="text-sm text-[#A8A29E]">Cargando suscripción...</p>;
  }

  const { business, subscription, payments, platformSettings, gatewayCapabilities } = data;
  const monthlyPrice =
    business.monthlyPrice > 0
      ? business.monthlyPrice
      : platformSettings.defaultMonthlyPrice;
  const totalAmount = monthlyPrice * months;
  const currency = business.billingCurrency || platformSettings.defaultCurrency || "COP";

  if (subscription.isLifetimeFree) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
            Suscripción y licencia
          </h1>
          <p className="mt-1 text-[15px] text-[#A8A29E]">
            Estado permanente de tu salón en StyleSkill.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-400/30 bg-[#121216] p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-200">
            <Crown className="h-3.5 w-3.5" />
            Licencia Gratuita de por Vida
          </div>

          <h2 className="mt-4 font-display text-2xl font-bold text-[#F6F4F0] sm:text-3xl">
            {business.name} tiene acceso ilimitado sin costo
          </h2>
          <p className="mt-2 max-w-2xl text-[15px] text-[#A8A29E]">
            Tu salón cuenta con una licencia especial sin vencimiento ($0/mes). Todas las funciones de agenda, Carta QR, personalización visual y avisos por WhatsApp permanecerán activas siempre.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-[#09090B] p-4">
              <div className="text-xs text-[#A8A29E]">Plan asignado</div>
              <div className="mt-1 text-base font-semibold text-emerald-300">
                Fundador · De por vida
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#09090B] p-4">
              <div className="text-xs text-[#A8A29E]">Tarifa mensual</div>
              <div className="mt-1 text-base font-semibold text-[#F6F4F0] tabular-nums">
                $0 {currency}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#09090B] p-4">
              <div className="text-xs text-[#A8A29E]">Código de licencia</div>
              <div className="mt-1 text-base font-semibold text-[#D8B27A] tabular-nums">
                {business.licenseCode}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
          Suscripción y pagos
        </h1>
        <p className="mt-1 text-[15px] text-[#A8A29E]">
          Después de los {platformSettings.trialDays} días de prueba, renueva mensualmente para mantener activa tu Carta QR y agenda.
        </p>
      </div>

      {/* Estado actual */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
          <div className="text-sm text-[#A8A29E]">Estado de tu licencia</div>
          <div className="mt-2 flex items-center gap-2 text-xl font-bold text-[#F6F4F0]">
            <ShieldCheck
              className={`h-5 w-5 ${
                subscription.isAccessAllowed ? "text-emerald-400" : "text-rose-400"
              }`}
            />
            <span>{subscription.label}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
          <div className="text-sm text-[#A8A29E]">Mensualidad del salón</div>
          <div className="mt-2 text-2xl font-bold text-[#D8B27A] tabular-nums">
            ${monthlyPrice.toLocaleString("es-CO")} {currency}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
          <div className="text-sm text-[#A8A29E]">
            {subscription.effectiveStatus === "TRIAL" ? "Fin de prueba" : "Vigente hasta"}
          </div>
          <div className="mt-2 text-lg font-semibold text-[#F6F4F0] capitalize">
            {subscription.expiresAt
              ? formatDateMedium(subscription.expiresAt.slice(0, 10))
              : "Pendiente de activación"}
          </div>
        </div>
      </div>

      {notice ? (
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-5">
          <p className="text-[15px] text-emerald-200">{notice.message}</p>
          {notice.whatsappUrl ? (
            <a
              href={notice.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              Enviar comprobante por WhatsApp
            </a>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      ) : null}

      {/* Opciones de renovacion */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-2xl border border-white/10 bg-[#121216] p-6 lg:col-span-7">
          <h2 className="font-display text-xl font-bold text-[#F6F4F0]">
            Renovar acceso mensual
          </h2>

          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">
              1. Elige el periodo a pagar
            </label>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
              {PLAN_OPTIONS.map((opt) => {
                const selected = months === opt.months;
                return (
                  <button
                    key={opt.months}
                    type="button"
                    onClick={() => setMonths(opt.months)}
                    className={`rounded-xl border p-3.5 text-left transition-colors ${
                      selected
                        ? "border-[#D8B27A] bg-[#D8B27A]/15"
                        : "border-white/10 bg-[#09090B] hover:border-white/30"
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#F6F4F0]">{opt.label}</div>
                    <div className="mt-1 text-base font-bold text-[#D8B27A] tabular-nums">
                      ${(monthlyPrice * opt.months).toLocaleString("es-CO")} {currency}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#09090B] p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#A8A29E]">Total a pagar ({months * 30} días)</span>
              <span className="text-xl font-bold text-[#D8B27A] tabular-nums">
                ${totalAmount.toLocaleString("es-CO")} {currency}
              </span>
            </div>
          </div>

          {/* Pasarelas automaticas si estan configuradas */}
          {(gatewayCapabilities.wompiEnabled || gatewayCapabilities.stripeEnabled) && (
            <div className="space-y-2.5">
              <div className="text-sm font-medium text-[#E5E0D8]">
                Pago en línea instantáneo
              </div>
              <div className="flex flex-wrap gap-3">
                {gatewayCapabilities.wompiEnabled ? (
                  <button
                    type="button"
                    disabled={busyProvider !== null}
                    onClick={() => startCheckout("WOMPI")}
                    className="inline-flex items-center gap-2 rounded-md bg-[#D8B27A] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:opacity-90 disabled:opacity-50"
                  >
                    <CreditCard className="h-4 w-4" />
                    {busyProvider === "WOMPI"
                      ? "Abriendo Wompi..."
                      : "Pagar con Wompi (Nequi / PSE / Tarjeta)"}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                ) : null}

                {gatewayCapabilities.stripeEnabled ? (
                  <button
                    type="button"
                    disabled={busyProvider !== null}
                    onClick={() => startCheckout("STRIPE")}
                    className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#18181E] px-5 py-2.5 text-sm font-semibold text-[#F6F4F0] hover:border-[#D8B27A] disabled:opacity-50"
                  >
                    <CreditCard className="h-4 w-4 text-[#D8B27A]" />
                    {busyProvider === "STRIPE"
                      ? "Abriendo Stripe..."
                      : "Pagar con Tarjeta Internacional (Stripe)"}
                  </button>
                ) : null}
              </div>
            </div>
          )}

          {/* Reporte de transferencia Nequi / Daviplata / Banco */}
          <div className="space-y-3 border-t border-white/10 pt-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F6F4F0]">
              <Wallet className="h-4 w-4 text-[#D8B27A]" />
              <span>Reportar transferencia local (Nequi, Daviplata o banco)</span>
            </div>
            <div>
              <label className="block text-xs text-[#A8A29E]">
                Número de comprobante, banco o nota breve (opcional)
              </label>
              <input
                type="text"
                value={payerNote}
                onChange={(e) => setPayerNote(e.target.value)}
                placeholder="Ej. Transferencia Nequi desde 310... Ref 4589"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F6F4F0] placeholder:text-[#78716C] outline-none focus:border-[#D8B27A]"
              />
            </div>

            <button
              type="button"
              disabled={busyProvider !== null}
              onClick={() => startCheckout("MANUAL_TRANSFER")}
              style={{ backgroundColor: business.accentColor }}
              className="inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {busyProvider === "MANUAL_TRANSFER"
                ? "Registrando pago..."
                : `Registrar pago por $${totalAmount.toLocaleString("es-CO")} ${currency}`}
            </button>
          </div>
        </div>

        {/* Datos para transferencia configurados por el propietario */}
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#121216] p-6 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-[#F6F4F0]">
            Datos de recaudo oficial
          </h2>
          <p className="text-sm leading-relaxed text-[#A8A29E]">
            {platformSettings.paymentInstructions}
          </p>

          <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#09090B] p-4 text-sm">
            {platformSettings.nequiNumber ? (
              <div className="flex justify-between gap-3">
                <span className="text-[#A8A29E]">Nequi</span>
                <span className="font-semibold text-[#F6F4F0] tabular-nums">
                  {platformSettings.nequiNumber}
                </span>
              </div>
            ) : null}
            {platformSettings.daviplataNumber ? (
              <div className="flex justify-between gap-3 border-t border-white/10 pt-2">
                <span className="text-[#A8A29E]">Daviplata</span>
                <span className="font-semibold text-[#F6F4F0] tabular-nums">
                  {platformSettings.daviplataNumber}
                </span>
              </div>
            ) : null}
            {platformSettings.bankDetails ? (
              <div className="border-t border-white/10 pt-2">
                <span className="block text-xs text-[#A8A29E]">Cuenta bancaria</span>
                <span className="mt-0.5 block font-medium text-[#F6F4F0]">
                  {platformSettings.bankDetails}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Historial de pagos */}
      <div className="rounded-2xl border border-white/10 bg-[#121216] p-6">
        <h2 className="font-display text-lg font-bold text-[#F6F4F0]">
          Historial de pagos y renovaciones
        </h2>
        {payments.length === 0 ? (
          <p className="mt-3 text-sm text-[#A8A29E]">
            Aún no hay pagos registrados para este salón.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-white/10">
            {payments.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <div className="font-semibold text-[#F6F4F0] tabular-nums">
                    {p.reference} · ${p.amount.toLocaleString("es-CO")} {p.currency} (
                    {p.months} {p.months === 1 ? "mes" : "meses"})
                  </div>
                  <div className="text-xs text-[#A8A29E]">
                    Método: {p.provider}
                    {p.payerNote ? ` · ${p.payerNote}` : ""}
                  </div>
                </div>
                <span
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                    p.status === "PAID"
                      ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                      : p.status === "REJECTED"
                      ? "border-rose-400/30 bg-rose-500/15 text-rose-200"
                      : "border-amber-400/30 bg-amber-500/15 text-amber-200"
                  }`}
                >
                  {p.status === "PAID"
                    ? "Aprobado"
                    : p.status === "REJECTED"
                    ? "Rechazado"
                    : "Pendiente"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
