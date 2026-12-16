"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BellRing,
  Check,
  MessageCircle,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { StatusPill } from "@/components/shared/StatusPill";
import {
  AdminAppointmentItem,
  RejectModal,
} from "@/components/admin/AppointmentActionModal";
import { ManualBookingModal } from "@/components/admin/ManualBookingModal";
import {
  formatDateMedium,
  formatPrice,
  formatShortPrice,
  formatTime12h,
} from "@/lib/formatting";

interface DashboardPayload {
  business: {
    id: string;
    slug: string;
    name: string;
    currency: string;
    currencySymbol: string;
    accentColor: string;
  };
  kpis: {
    pendingCount: number;
    todayCount: number;
    weekConfirmedCount: number;
    monthEstimatedRevenue: number;
  };
  pendingAppointments: AdminAppointmentItem[];
  todayAppointments: AdminAppointmentItem[];
  today: string;
}

export function DashboardView() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [services, setServices] = useState<
    Array<{ id: string; name: string; durationMinutes: number; price: number; isActive: boolean }>
  >([]);
  const [specialists, setSpecialists] = useState<
    Array<{ id: string; name: string; isActive: boolean }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<AdminAppointmentItem | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);
  const [whatsappBanner, setWhatsappBanner] = useState<{
    clientName: string;
    code: string;
    label: string;
    url: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [dashRes, svcRes, specRes] = await Promise.all([
        fetch("/api/admin/dashboard", { cache: "no-store" }),
        fetch("/api/admin/services", { cache: "no-store" }),
        fetch("/api/admin/specialists", { cache: "no-store" }),
      ]);
      if (dashRes.ok) {
        setData(await dashRes.json());
      }
      if (svcRes.ok) {
        const svcData = await svcRes.json();
        setServices(svcData.services || []);
      }
      if (specRes.ok) {
        const specData = await specRes.json();
        setSpecialists(specData.specialists || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      setAlertsEnabled(true);
    }

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel("citario_live_sync");
        channel.onmessage = () => {
          loadAll();
        };
      }
    } catch {
      // Ignorar
    }

    return () => {
      channel?.close();
    };
  }, [loadAll]);

  async function handleSimulateBooking() {
    setSimulating(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/appointments/simulate", {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "No se pudo simular la cita.");
        return;
      }
      try {
        if (typeof BroadcastChannel !== "undefined") {
          const ch = new BroadcastChannel("citario_live_sync");
          ch.postMessage({ type: "SIMULATED_BOOKING", id: json.appointment?.id });
          ch.close();
        }
      } catch {
        // Ignorar
      }
      await loadAll();
    } finally {
      setSimulating(false);
    }
  }

  async function handleEnableAlerts() {
    if (typeof Notification === "undefined") {
      setAlertsEnabled(true);
      return;
    }
    const perm = await Notification.requestPermission();
    setAlertsEnabled(perm === "granted");
  }

  async function handleAccept(appt: AdminAppointmentItem) {
    setActionBusyId(appt.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/appointments/${appt.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ACCEPT" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "No se pudo aceptar la cita.");
        return;
      }
      if (json.whatsappUrl) {
        setWhatsappBanner({
          clientName: appt.client.name,
          code: appt.code,
          label: "confirmada",
          url: json.whatsappUrl,
        });
      }
      await loadAll();
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleRejectConfirm(reason: string) {
    if (!rejectTarget) return;
    setActionBusyId(rejectTarget.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/appointments/${rejectTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REJECT", reason }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "No se pudo rechazar la cita.");
        return;
      }
      if (json.whatsappUrl) {
        setWhatsappBanner({
          clientName: rejectTarget.client.name,
          code: rejectTarget.code,
          label: "rechazada",
          url: json.whatsappUrl,
        });
      }
      setRejectTarget(null);
      await loadAll();
    } finally {
      setActionBusyId(null);
    }
  }

  if (loading || !data) {
    return <p className="text-sm text-[#A8A29E]">Cargando panel...</p>;
  }

  const { business, kpis, pendingAppointments, todayAppointments } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
            Resumen del día
          </h1>
          <p className="mt-1 text-[15px] text-[#A8A29E]">
            Revisa solicitudes nuevas, confirma horarios y avisa a tus clientas por WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={simulating}
            onClick={handleSimulateBooking}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#121216] px-4 py-2 text-sm font-medium text-[#F6F4F0] transition-colors hover:border-[#D8B27A] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-[#D8B27A]" />
            {simulating ? "Simulando..." : "Simular cita"}
          </button>

          <button
            type="button"
            onClick={handleEnableAlerts}
            className={`inline-flex items-center gap-1.5 rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
              alertsEnabled
                ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                : "border-white/15 bg-[#121216] text-[#F6F4F0] hover:border-[#D8B27A]"
            }`}
          >
            <BellRing className="h-4 w-4" />
            {alertsEnabled ? "Alertas activas" : "Activar alertas"}
          </button>

          <button
            type="button"
            onClick={() => setShowManualModal(true)}
            style={{ backgroundColor: business.accentColor }}
            className="inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Nueva cita manual
          </button>
        </div>
      </div>

      {whatsappBanner ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4">
          <div className="text-[15px] text-emerald-200">
            La cita <span className="font-semibold">{whatsappBanner.code}</span> de{" "}
            <span className="font-semibold">{whatsappBanner.clientName}</span> quedó{" "}
            {whatsappBanner.label}. Envía el aviso con un clic:
          </div>
          <div className="flex items-center gap-2">
            <a
              href={whatsappBanner.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              Enviar aviso por WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setWhatsappBanner(null)}
              aria-label="Cerrar aviso"
              className="rounded-lg p-1.5 text-emerald-200 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      ) : null}

      {/* 4 Metricas clave */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
          <div className="text-sm text-[#A8A29E]">Por aprobar</div>
          <div className="mt-2 text-3xl font-semibold text-[#F6F4F0] tabular-nums">
            {kpis.pendingCount}
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
          <div className="text-sm text-[#A8A29E]">Citas de hoy</div>
          <div className="mt-2 text-3xl font-semibold text-[#F6F4F0] tabular-nums">
            {kpis.todayCount}
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
          <div className="text-sm text-[#A8A29E]">Confirmadas (7 días)</div>
          <div className="mt-2 text-3xl font-semibold text-[#F6F4F0] tabular-nums">
            {kpis.weekConfirmedCount}
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
          <div className="text-sm text-[#A8A29E]">Ingresos del mes</div>
          <div className="mt-2 text-2xl font-semibold text-[#D8B27A] tabular-nums sm:text-3xl">
            {formatShortPrice(kpis.monthEstimatedRevenue, business.currencySymbol)}
          </div>
        </div>
      </div>

      {/* Cola de aprobacion */}
      <section>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#F6F4F0]">
            Solicitudes por aprobar
          </h2>
          <Link
            href="/admin/citas"
            className="text-sm font-medium text-[#D8B27A] underline underline-offset-2 hover:opacity-85"
          >
            Ver todas las citas
          </Link>
        </div>

        {pendingAppointments.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-white/10 bg-[#121216] p-6 text-[15px] text-[#A8A29E]">
            No tienes solicitudes pendientes en este momento.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#121216]">
            {pendingAppointments.map((appt) => (
              <div
                key={appt.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-base font-semibold text-[#F6F4F0]">
                      {appt.client.name}
                    </span>
                    <span className="text-sm text-[#A8A29E] tabular-nums">
                      {appt.code}
                    </span>
                    <StatusPill status={appt.status} />
                  </div>

                  <div className="text-[15px] text-[#F6F4F0]">
                    <span className="capitalize">{formatDateMedium(appt.date)}</span> ·{" "}
                    <span className="font-medium text-[#D8B27A] tabular-nums">
                      {formatTime12h(appt.startTime)} a {formatTime12h(appt.endTime)}
                    </span>
                    {appt.specialist ? ` · ${appt.specialist.name}` : ""}
                  </div>

                  <div className="text-sm text-[#A8A29E]">
                    {appt.services.map((s) => s.serviceName).join(", ")} ·{" "}
                    <span className="font-medium text-[#F6F4F0] tabular-nums">
                      {formatPrice(appt.totalPrice, business.currencySymbol, business.currency)}
                    </span>
                  </div>

                  {appt.clientNotes ? (
                    <p className="text-sm text-[#A8A29E]">Nota: {appt.clientNotes}</p>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <button
                    type="button"
                    disabled={actionBusyId === appt.id}
                    onClick={() => handleAccept(appt)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" />
                    Aceptar
                  </button>
                  <button
                    type="button"
                    disabled={actionBusyId === appt.id}
                    onClick={() => setRejectTarget(appt)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-sm font-medium text-rose-200 transition-colors hover:bg-rose-500/20 disabled:opacity-50"
                  >
                    <X className="h-4 w-4" />
                    Rechazar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Agenda de hoy */}
      <section>
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#F6F4F0]">
          Agenda de hoy
        </h2>
        {todayAppointments.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-white/10 bg-[#121216] p-6 text-[15px] text-[#A8A29E]">
            No hay citas programadas para hoy.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#121216]">
            {todayAppointments.map((appt) => (
              <div
                key={appt.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5"
              >
                <div className="flex items-center gap-4">
                  <div className="w-24 shrink-0 text-sm font-semibold text-[#D8B27A] tabular-nums">
                    {formatTime12h(appt.startTime)}
                  </div>
                  <div>
                    <div className="font-medium text-[#F6F4F0]">{appt.client.name}</div>
                    <div className="text-sm text-[#A8A29E]">
                      {appt.services.map((s) => s.serviceName).join(", ")}
                      {appt.specialist ? ` · ${appt.specialist.name}` : ""}
                    </div>
                  </div>
                </div>
                <StatusPill status={appt.status} />
              </div>
            ))}
          </div>
        )}
      </section>

      {rejectTarget ? (
        <RejectModal
          appointment={rejectTarget}
          onClose={() => setRejectTarget(null)}
          onConfirm={handleRejectConfirm}
        />
      ) : null}

      {showManualModal ? (
        <ManualBookingModal
          services={services}
          specialists={specialists}
          currencySymbol={business.currencySymbol}
          onClose={() => setShowManualModal(false)}
          onCreated={loadAll}
        />
      ) : null}
    </div>
  );
}
