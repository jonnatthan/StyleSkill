"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, MessageCircle, XCircle } from "lucide-react";
import { StatusPill } from "@/components/shared/StatusPill";
import { formatDateLong, formatPrice, formatTime12h } from "@/lib/formatting";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { generateIcsContent } from "@/lib/ics";

interface TrackedAppointment {
  id: string;
  code: string;
  date: string;
  startTime: string;
  endTime: string;
  totalDurationMinutes: number;
  totalPrice: number;
  status: string;
  clientNotes: string | null;
  adminNotes: string | null;
  business: {
    slug: string;
    name: string;
    phone: string;
    whatsappNumber: string;
    address: string;
    currency: string;
    currencySymbol: string;
    accentColor: string;
  };
  client: {
    name: string;
    phone: string;
  };
  specialist: {
    name: string;
  } | null;
  services: Array<{
    id: string;
    serviceName: string;
    durationMinutes: number;
    price: number;
  }>;
}

export function TrackingView({ initialAppointment }: { initialAppointment: TrackedAppointment }) {
  const [appointment, setAppointment] = useState(initialAppointment);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canCancel = ["PENDING", "CONFIRMED"].includes(appointment.status);
  const servicesLabel = appointment.services.map((s) => s.serviceName).join(", ");

  const whatsappUrl = buildWhatsAppUrl(
    appointment.business.whatsappNumber,
    `Hola ${appointment.business.name}, te escribo por mi cita ${appointment.code} del ${formatDateLong(
      appointment.date
    )} a las ${formatTime12h(appointment.startTime)}.`
  );

  async function handleCancel() {
    setCancelling(true);
    setError(null);
    try {
      const res = await fetch(`/api/appointments/track/${appointment.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CANCEL" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo cancelar la cita.");
      } else {
        setAppointment(data.appointment);
      }
    } catch {
      setError("Error de conexión al cancelar.");
    } finally {
      setCancelling(false);
    }
  }

  function handleDownloadIcs() {
    const content = generateIcsContent({
      code: appointment.code,
      businessName: appointment.business.name,
      address: appointment.business.address,
      date: appointment.date,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
      servicesLabel,
      specialistName: appointment.specialist?.name,
    });
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cita-${appointment.code}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-dvh bg-[#09090B] text-[#F6F4F0]">
      <header className="border-b border-white/10 bg-[#09090B]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Link
            href={`/b/${appointment.business.slug}`}
            className="font-display text-2xl font-bold tracking-[-0.02em] text-[#F6F4F0]"
          >
            {appointment.business.name}
          </Link>
          <Link
            href={`/b/${appointment.business.slug}`}
            className="inline-flex items-center gap-1.5 text-sm text-[#A8A29E] transition-colors hover:text-[#F6F4F0]"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al salón
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 py-12">
        <div className="rounded-2xl border border-white/10 bg-[#121216] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-[#A8A29E] tabular-nums">
              Código {appointment.code}
            </span>
            <StatusPill status={appointment.status} />
          </div>

          <h1 className="mt-4 font-display text-4xl font-bold tracking-[-0.02em] text-[#F6F4F0]">
            {appointment.status === "CONFIRMED" && "Cita confirmada"}
            {appointment.status === "PENDING" && "Solicitud pendiente de revisión"}
            {appointment.status === "REJECTED" && "Solicitud no confirmada"}
            {appointment.status === "COMPLETED" && "Cita completada"}
            {appointment.status === "CANCELLED" && "Cita cancelada"}
            {appointment.status === "NO_SHOW" && "Inasistencia registrada"}
          </h1>

          {appointment.status === "PENDING" ? (
            <p className="mt-2 text-[15px] text-[#A8A29E]">
              El equipo de {appointment.business.name} revisará tu solicitud pronto y te notificará.
            </p>
          ) : null}

          {appointment.status === "REJECTED" && appointment.adminNotes ? (
            <div className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/15 p-4 text-[15px] text-rose-200">
              <div className="font-medium">Mensaje del salón:</div>
              <p className="mt-1">{appointment.adminNotes}</p>
            </div>
          ) : null}

          {appointment.status !== "REJECTED" && appointment.adminNotes ? (
            <div className="mt-5 rounded-xl border border-white/10 bg-[#18181E] p-4 text-[15px] text-[#F6F4F0]">
              <div className="text-sm font-medium text-[#D8B27A]">Nota del salón:</div>
              <p className="mt-1">{appointment.adminNotes}</p>
            </div>
          ) : null}

          <div className="mt-6 space-y-3 border-t border-white/10 pt-5 text-[15px]">
            <div className="flex justify-between gap-4">
              <span className="text-[#A8A29E]">Clienta</span>
              <span className="font-medium text-[#F6F4F0]">{appointment.client.name}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#A8A29E]">Fecha</span>
              <span className="font-medium capitalize text-[#F6F4F0]">
                {formatDateLong(appointment.date)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#A8A29E]">Horario</span>
              <span className="font-medium text-[#F6F4F0] tabular-nums">
                {formatTime12h(appointment.startTime)} a {formatTime12h(appointment.endTime)}
              </span>
            </div>
            {appointment.specialist ? (
              <div className="flex justify-between gap-4">
                <span className="text-[#A8A29E]">Especialista</span>
                <span className="font-medium text-[#F6F4F0]">{appointment.specialist.name}</span>
              </div>
            ) : null}
            <div className="flex justify-between gap-4">
              <span className="text-[#A8A29E]">Servicios</span>
              <span className="text-right font-medium text-[#F6F4F0]">{servicesLabel}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#A8A29E]">Total estimado</span>
              <span className="font-semibold text-[#D8B27A] tabular-nums">
                {formatPrice(
                  appointment.totalPrice,
                  appointment.business.currencySymbol,
                  appointment.business.currency
                )}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#A8A29E]">Dirección</span>
              <span className="text-right text-[#F6F4F0]">{appointment.business.address}</span>
            </div>
          </div>

          {error ? <p className="mt-4 text-sm text-rose-400">{error}</p> : null}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-emerald-600 px-5 py-3 text-[15px] font-medium text-white transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              Escribir por WhatsApp
            </a>
            {appointment.status === "REJECTED" ? (
              <Link
                href={`/b/${appointment.business.slug}`}
                style={{ backgroundColor: appointment.business.accentColor }}
                className="inline-flex flex-1 items-center justify-center rounded-md px-5 py-3 text-[15px] font-medium text-white transition-opacity hover:opacity-90"
              >
                Solicitar otro horario
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-white/15 bg-[#18181E] px-5 py-3 text-[15px] font-medium text-[#F6F4F0] transition-colors hover:border-[#D8B27A]"
              >
                <Download className="h-4 w-4" />
                Agregar a calendario
              </button>
            )}
          </div>

          {canCancel ? (
            <div className="mt-5 border-t border-white/10 pt-4 text-right">
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancel}
                className="inline-flex items-center gap-1.5 text-sm text-rose-400 transition-opacity hover:opacity-80 disabled:opacity-50"
              >
                <XCircle className="h-4 w-4" />
                {cancelling ? "Cancelando..." : "Cancelar esta cita"}
              </button>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
