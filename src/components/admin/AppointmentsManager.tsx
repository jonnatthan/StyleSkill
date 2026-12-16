"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { StatusPill } from "@/components/shared/StatusPill";
import {
  AdminAppointmentItem,
  RejectModal,
  RescheduleModal,
} from "@/components/admin/AppointmentActionModal";
import { ManualBookingModal } from "@/components/admin/ManualBookingModal";
import { AdminMonthlyCalendar } from "@/components/admin/AdminMonthlyCalendar";
import { toLocalDateString } from "@/lib/availability";
import {
  formatDateLong,
  formatDateMedium,
  formatPrice,
  formatTime12h,
} from "@/lib/formatting";
import { buildAdminDecisionMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

const STATUS_TABS = [
  { key: "ALL", label: "Todas" },
  { key: "PENDING", label: "Pendientes" },
  { key: "CONFIRMED", label: "Confirmadas" },
  { key: "COMPLETED", label: "Completadas" },
  { key: "REJECTED", label: "Rechazadas" },
  { key: "CANCELLED", label: "Canceladas" },
];

export function AppointmentsManager() {
  const [appointments, setAppointments] = useState<AdminAppointmentItem[]>([]);
  const [services, setServices] = useState<
    Array<{ id: string; name: string; durationMinutes: number; price: number; isActive: boolean }>
  >([]);
  const [specialists, setSpecialists] = useState<
    Array<{ id: string; name: string; isActive: boolean }>
  >([]);
  const [business, setBusiness] = useState<{
    name: string;
    slug: string;
    currency: string;
    currencySymbol: string;
    accentColor: string;
  } | null>(null);

  const [viewMode, setViewMode] = useState<"LIST" | "AGENDA">("LIST");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");
  const [agendaDate, setAgendaDate] = useState(toLocalDateString(new Date()));
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [calendarRefreshKey, setCalendarRefreshKey] = useState(0);

  const [rejectTarget, setRejectTarget] = useState<AdminAppointmentItem | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<AdminAppointmentItem | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);
  const [whatsappBanner, setWhatsappBanner] = useState<{
    clientName: string;
    code: string;
    url: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (viewMode === "AGENDA") {
        params.set("date", agendaDate);
        if (statusFilter !== "ALL") params.set("status", statusFilter);
      } else {
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (dateFilter) params.set("date", dateFilter);
        if (searchQuery.trim()) params.set("q", searchQuery.trim());
      }

      const [apptRes, dashRes, svcRes, specRes] = await Promise.all([
        fetch(`/api/admin/appointments?${params.toString()}`, { cache: "no-store" }),
        fetch("/api/admin/dashboard", { cache: "no-store" }),
        fetch("/api/admin/services", { cache: "no-store" }),
        fetch("/api/admin/specialists", { cache: "no-store" }),
      ]);

      if (apptRes.ok) {
        const j = await apptRes.json();
        setAppointments(j.appointments || []);
      }
      if (dashRes.ok) {
        const d = await dashRes.json();
        setBusiness(d.business);
      }
      if (svcRes.ok) {
        const s = await svcRes.json();
        setServices(s.services || []);
      }
      if (specRes.ok) {
        const sp = await specRes.json();
        setSpecialists(sp.specialists || []);
      }
    } finally {
      setLoading(false);
    }
  }, [viewMode, agendaDate, statusFilter, dateFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function refreshAfterMutation() {
    setCalendarRefreshKey((k) => k + 1);
    await loadData();
  }

  async function runAction(
    appt: AdminAppointmentItem,
    action: "ACCEPT" | "COMPLETE" | "NO_SHOW" | "CANCEL"
  ) {
    setError(null);
    const res = await fetch(`/api/admin/appointments/${appt.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "No se pudo actualizar la cita.");
      return;
    }
    if (json.whatsappUrl) {
      setWhatsappBanner({
        clientName: appt.client.name,
        code: appt.code,
        url: json.whatsappUrl,
      });
    }
    await refreshAfterMutation();
  }

  async function handleDelete(appt: AdminAppointmentItem) {
    setError(null);
    const res = await fetch(`/api/admin/appointments/${appt.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error || "No se pudo eliminar la cita.");
      return;
    }
    await refreshAfterMutation();
  }

  async function handleReject(reason: string) {
    if (!rejectTarget) return;
    setError(null);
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
        url: json.whatsappUrl,
      });
    }
    setRejectTarget(null);
    await refreshAfterMutation();
  }

  async function handleReschedule(payload: {
    date: string;
    startTime: string;
    specialistId: string | null;
    adminNotes: string;
  }) {
    if (!rescheduleTarget) return;
    setError(null);
    const res = await fetch(`/api/admin/appointments/${rescheduleTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RESCHEDULE", ...payload }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "No se pudo reprogramar la cita.");
      return;
    }
    if (json.whatsappUrl) {
      setWhatsappBanner({
        clientName: rescheduleTarget.client.name,
        code: rescheduleTarget.code,
        url: json.whatsappUrl,
      });
    }
    setRescheduleTarget(null);
    await refreshAfterMutation();
  }

  function directWhatsappFor(appt: AdminAppointmentItem): string {
    if (!business) return "#";
    const kind =
      appt.status === "CONFIRMED"
        ? "CONFIRMED"
        : appt.status === "REJECTED"
        ? "REJECTED"
        : "REMINDER";
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const msg = buildAdminDecisionMessage(kind, {
      businessName: business.name,
      clientName: appt.client.name,
      code: appt.code,
      dateLabel: formatDateLong(appt.date),
      startTime: formatTime12h(appt.startTime),
      servicesLabel: appt.services.map((s) => s.serviceName).join(", "),
      totalPriceLabel: formatPrice(appt.totalPrice, business.currencySymbol, business.currency),
      specialistName: appt.specialist?.name,
      reason: appt.adminNotes,
      trackingUrl: origin ? `${origin}/b/${business.slug}/cita/${appt.code}` : undefined,
    });
    return buildWhatsAppUrl(appt.client.phone, msg);
  }

  const agendaSorted = useMemo(
    () => [...appointments].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [appointments]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
            Gestión de citas
          </h1>
          <p className="mt-1 text-[15px] text-[#A8A29E]">
            Acepta, rechaza, reprograma o revisa tu calendario mensual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-white/10 bg-[#121216] p-1">
            <button
              type="button"
              onClick={() => setViewMode("LIST")}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                viewMode === "LIST"
                  ? "bg-[#D8B27A] text-[#09090B]"
                  : "text-[#A8A29E] hover:text-[#F6F4F0]"
              }`}
            >
              Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode("AGENDA")}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                viewMode === "AGENDA"
                  ? "bg-[#D8B27A] text-[#09090B]"
                  : "text-[#A8A29E] hover:text-[#F6F4F0]"
              }`}
            >
              Agenda y calendario
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowManualModal(true)}
            style={{ backgroundColor: business?.accentColor || "#B83B6E" }}
            className="inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Nueva cita manual
          </button>
        </div>
      </div>

      {whatsappBanner ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4">
          <span className="text-[15px] text-emerald-200">
            Actualización lista para{" "}
            <span className="font-semibold">{whatsappBanner.clientName}</span> (
            {whatsappBanner.code}).
          </span>
          <div className="flex items-center gap-2">
            <a
              href={whatsappBanner.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              Enviar por WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setWhatsappBanner(null)}
              aria-label="Cerrar"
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

      {viewMode === "LIST" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#121216] p-1">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    statusFilter === tab.key
                      ? "bg-[#1E1E26] text-[#F6F4F0]"
                      : "text-[#A8A29E] hover:text-[#F6F4F0]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar clienta o código..."
                  className="rounded-xl border border-white/15 bg-[#121216] py-2 pr-3 pl-9 text-sm text-[#F6F4F0] placeholder:text-[#78716C] outline-none focus:border-[#D8B27A]"
                />
              </div>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-xl border border-white/15 bg-[#121216] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
              />
              {dateFilter ? (
                <button
                  type="button"
                  onClick={() => setDateFilter("")}
                  className="text-sm text-[#D8B27A] underline"
                >
                  Limpiar fecha
                </button>
              ) : null}
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-[#A8A29E]">Cargando citas...</p>
          ) : appointments.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#121216] p-8 text-center text-[15px] text-[#A8A29E]">
              No hay citas que coincidan con este filtro.
            </div>
          ) : (
            <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#121216]">
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-base font-semibold text-[#F6F4F0]">
                        {appt.client.name}
                      </span>
                      <span className="text-sm text-[#A8A29E] tabular-nums">
                        {appt.client.phone}
                      </span>
                      <span className="text-sm font-medium text-[#D8B27A] tabular-nums">
                        {appt.code}
                      </span>
                      <StatusPill status={appt.status} />
                    </div>

                    <div className="text-[15px] text-[#F6F4F0]">
                      <span className="capitalize">{formatDateMedium(appt.date)}</span> ·{" "}
                      <span className="font-medium tabular-nums">
                        {formatTime12h(appt.startTime)} a {formatTime12h(appt.endTime)}
                      </span>
                      {appt.specialist ? ` · ${appt.specialist.name}` : ""}
                    </div>

                    <div className="text-sm text-[#A8A29E]">
                      {appt.services.map((s) => s.serviceName).join(", ")} ·{" "}
                      <span className="font-medium text-[#F6F4F0] tabular-nums">
                        {formatPrice(
                          appt.totalPrice,
                          business?.currencySymbol || "$",
                          business?.currency || "COP"
                        )}
                      </span>
                    </div>

                    {appt.clientNotes ? (
                      <div className="text-sm text-[#A8A29E]">
                        Nota clienta: {appt.clientNotes}
                      </div>
                    ) : null}
                    {appt.adminNotes ? (
                      <div className="text-sm text-[#D8B27A]">
                        Nota salón: {appt.adminNotes}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {appt.status === "PENDING" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => runAction(appt, "ACCEPT")}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3.5 py-1.5 text-sm font-medium text-white hover:opacity-90"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Aceptar
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectTarget(appt)}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-400/35 px-3.5 py-1.5 text-sm font-medium text-rose-300 hover:bg-rose-500/15"
                        >
                          <X className="h-3.5 w-3.5" />
                          Rechazar
                        </button>
                      </>
                    ) : null}

                    {appt.status === "CONFIRMED" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => runAction(appt, "COMPLETE")}
                          className="rounded-md bg-[#D8B27A] px-3.5 py-1.5 text-sm font-medium text-[#09090B] hover:opacity-90"
                        >
                          Completar
                        </button>
                        <button
                          type="button"
                          onClick={() => runAction(appt, "NO_SHOW")}
                          className="rounded-md border border-white/15 px-3.5 py-1.5 text-sm font-medium text-[#A8A29E] hover:border-[#D8B27A] hover:text-[#F6F4F0]"
                        >
                          No asistió
                        </button>
                      </>
                    ) : null}

                    {["PENDING", "CONFIRMED"].includes(appt.status) ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setRescheduleTarget(appt)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/15 px-3.5 py-1.5 text-sm font-medium text-[#F6F4F0] hover:border-[#D8B27A]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Reprogramar
                        </button>
                        <button
                          type="button"
                          onClick={() => runAction(appt, "CANCEL")}
                          className="rounded-md border border-white/15 px-3.5 py-1.5 text-sm font-medium text-[#A8A29E] hover:border-[#D8B27A] hover:text-[#F6F4F0]"
                        >
                          Cancelar
                        </button>
                      </>
                    ) : null}

                    <a
                      href={directWhatsappFor(appt)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1.5 text-sm font-medium text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>

                    <button
                      type="button"
                      onClick={() => handleDelete(appt)}
                      aria-label={`Eliminar cita ${appt.code}`}
                      className="rounded-md border border-rose-400/35 p-1.5 text-rose-300 hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            <AdminMonthlyCalendar
              selectedDate={agendaDate}
              onSelectDate={setAgendaDate}
              accentColor={business?.accentColor || "#B83B6E"}
              refreshKey={calendarRefreshKey}
            />
          </div>

          <div className="min-w-0 space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold capitalize text-[#F6F4F0]">
                  {formatDateLong(agendaDate)}
                </h2>
                <p className="text-sm text-[#A8A29E]">
                  {agendaSorted.length}{" "}
                  {agendaSorted.length === 1 ? "cita programada" : "citas programadas"}
                </p>
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-white/15 bg-[#121216] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
              >
                {STATUS_TABS.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {loading ? (
              <p className="text-sm text-[#A8A29E]">Cargando agenda...</p>
            ) : agendaSorted.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#121216] p-8 text-center text-[15px] text-[#A8A29E]">
                Sin citas registradas para este día. Usa &quot;Nueva cita manual&quot; si deseas agendar aquí.
              </div>
            ) : (
              <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#121216]">
                {agendaSorted.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-28 shrink-0 text-sm font-semibold text-[#D8B27A] tabular-nums">
                        {formatTime12h(appt.startTime)} - {formatTime12h(appt.endTime)}
                      </div>
                      <div>
                        <div className="font-medium text-[#F6F4F0]">
                          {appt.client.name}{" "}
                          <span className="text-sm font-normal text-[#A8A29E]">
                            ({appt.code})
                          </span>
                        </div>
                        <div className="text-sm text-[#A8A29E]">
                          {appt.services.map((s) => s.serviceName).join(", ")}
                          {appt.specialist ? ` · ${appt.specialist.name}` : ""}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusPill status={appt.status} />
                      <button
                        type="button"
                        onClick={() => setRescheduleTarget(appt)}
                        className="rounded-md border border-white/15 px-3 py-1 text-xs font-medium text-[#F6F4F0] hover:border-[#D8B27A]"
                      >
                        Ajustar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(appt)}
                        aria-label={`Eliminar cita ${appt.code}`}
                        className="rounded-md border border-rose-400/35 p-1.5 text-rose-300 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {rejectTarget ? (
        <RejectModal
          appointment={rejectTarget}
          onClose={() => setRejectTarget(null)}
          onConfirm={handleReject}
        />
      ) : null}

      {rescheduleTarget ? (
        <RescheduleModal
          appointment={rescheduleTarget}
          specialists={specialists}
          onClose={() => setRescheduleTarget(null)}
          onConfirm={handleReschedule}
        />
      ) : null}

      {showManualModal ? (
        <ManualBookingModal
          services={services}
          specialists={specialists}
          currencySymbol={business?.currencySymbol || "$"}
          defaultDate={viewMode === "AGENDA" ? agendaDate : undefined}
          onClose={() => setShowManualModal(false)}
          onCreated={refreshAfterMutation}
        />
      ) : null}
    </div>
  );
}
