"use client";

import { useState } from "react";
import { Check, Clock, MessageCircle, QrCode, ShieldCheck, X } from "lucide-react";

const DEMO_SERVICES = [
  { id: "s1", name: "Balayage e iluminación", duration: "3 h", price: "$220.000" },
  { id: "s2", name: "Corte y brushing", duration: "45 min", price: "$45.000" },
  { id: "s3", name: "Manicure semipermanente", duration: "45 min", price: "$40.000" },
];

const DEMO_SLOTS = ["10:00 a. m.", "11:30 a. m.", "3:00 p. m."];

export function InteractiveDualPreview() {
  const [mode, setMode] = useState<"CLIENT" | "OWNER">("CLIENT");
  const [selectedSvc, setSelectedSvc] = useState("s1");
  const [selectedSlot, setSelectedSlot] = useState("10:00 a. m.");
  const [clientBooked, setClientBooked] = useState(false);

  const [ownerStatus, setOwnerStatus] = useState<"PENDING" | "CONFIRMED" | "REJECTED">("PENDING");

  const activeService =
    DEMO_SERVICES.find((s) => s.id === selectedSvc) ?? DEMO_SERVICES[0];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#121216] p-6 sm:p-10">
      {/* Iluminacion ambiental sutil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            mode === "CLIENT"
              ? "radial-gradient(circle, #D8B27A 0%, transparent 70%)"
              : "radial-gradient(circle, #B83B6E 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12">
        {/* Columna izquierda: selector de modo dual + explicacion clara */}
        <div className="space-y-6 lg:col-span-6">
          <div
            role="tablist"
            aria-label="Vista interactiva del sistema dual"
            className="inline-flex rounded-lg border border-white/10 bg-[#09090B] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "CLIENT"}
              onClick={() => setMode("CLIENT")}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                mode === "CLIENT"
                  ? "bg-[#D8B27A] text-[#09090B]"
                  : "text-[#A8A29E] hover:text-[#F6F4F0]"
              }`}
            >
              <QrCode className="h-4 w-4" />
              Carta QR Clienta
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "OWNER"}
              onClick={() => setMode("OWNER")}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                mode === "OWNER"
                  ? "bg-[#D8B27A] text-[#09090B]"
                  : "text-[#A8A29E] hover:text-[#F6F4F0]"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              App Privada Dueña
            </button>
          </div>

          {mode === "CLIENT" ? (
            <div className="space-y-3">
              <h2 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
                Reserva directa sin descargas ni contraseñas
              </h2>
              <p className="text-[15px] leading-relaxed text-[#A8A29E]">
                Tu clienta escanea el código QR del salón, elige su tratamiento, selecciona un horario real disponible y recibe su código de seguimiento al instante.
              </p>
              <ul className="space-y-2 pt-2 text-sm text-[#F6F4F0]">
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D8B27A]" />
                  Cero enlaces o botones de administración visibles
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D8B27A]" />
                  Consulta de turnos ingresando solo su número de WhatsApp
                </li>
              </ul>
            </div>
          ) : (
            <div className="space-y-3">
              <h2 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
                Control total de tu agenda desde el celular
              </h2>
              <p className="text-[15px] leading-relaxed text-[#A8A29E]">
                Recibe alertas en vivo cada vez que entra una solicitud, aprueba o rechaza con un toque y envía la confirmación por WhatsApp con el mensaje prellenado.
              </p>
              <ul className="space-y-2 pt-2 text-sm text-[#F6F4F0]">
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B83B6E]" />
                  Calendario mensual con bloqueos por día completo o por horas
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B83B6E]" />
                  Póster QR descargable con enlace revocable para tu local
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Columna derecha: mockup interactivo de celular */}
        <div className="flex justify-center lg:col-span-6">
          <div className="w-full max-w-[360px] rounded-[28px] border border-white/15 bg-[#09090B] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <div className="font-display text-lg font-bold text-[#F6F4F0]">
                  Salón Aura
                </div>
                <div className="text-xs text-[#A8A29E]">
                  {mode === "CLIENT" ? "Carta Digital QR" : "App Privada de Gestión"}
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  mode === "CLIENT"
                    ? "bg-[#D8B27A]/15 text-[#D8B27A]"
                    : "bg-[#B83B6E]/20 text-[#F4A6C5]"
                }`}
              >
                {mode === "CLIENT" ? "En vivo" : "Admin"}
              </span>
            </div>

            {mode === "CLIENT" ? (
              <div className="space-y-3.5">
                <div className="space-y-2">
                  {DEMO_SERVICES.map((svc) => {
                    const active = selectedSvc === svc.id;
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => {
                          setSelectedSvc(svc.id);
                          setClientBooked(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                          active
                            ? "border-[#D8B27A] bg-[#18181E]"
                            : "border-white/10 bg-[#121216] hover:border-white/25"
                        }`}
                      >
                        <div>
                          <div className="text-sm font-medium text-[#F6F4F0]">
                            {svc.name}
                          </div>
                          <div className="text-xs text-[#A8A29E] tabular-nums">
                            {svc.duration}
                          </div>
                        </div>
                        <span className="text-sm font-semibold text-[#D8B27A] tabular-nums">
                          {svc.price}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs text-[#A8A29E]">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Horarios disponibles hoy</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {DEMO_SLOTS.map((slot) => {
                      const active = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => {
                            setSelectedSlot(slot);
                            setClientBooked(false);
                          }}
                          className={`rounded-lg border py-2 text-xs font-medium tabular-nums transition-colors ${
                            active
                              ? "border-[#D8B27A] bg-[#D8B27A] text-[#09090B]"
                              : "border-white/10 bg-[#121216] text-[#F6F4F0]"
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {clientBooked ? (
                  <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                    Solicitud AUR-4821 enviada para {activeService.name} a las {selectedSlot}.
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setClientBooked(true)}
                    className="w-full rounded-xl bg-[#F6F4F0] py-2.5 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90"
                  >
                    Simular reserva ({activeService.price})
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="rounded-xl border border-white/10 bg-[#121216] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#A8A29E] tabular-nums">
                      AUR-1042
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        ownerStatus === "CONFIRMED"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : ownerStatus === "REJECTED"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {ownerStatus === "CONFIRMED"
                        ? "Confirmada"
                        : ownerStatus === "REJECTED"
                        ? "Rechazada"
                        : "Pendiente"}
                    </span>
                  </div>
                  <div className="mt-2 text-sm font-semibold text-[#F6F4F0]">
                    Camila Restrepo
                  </div>
                  <div className="mt-0.5 text-xs text-[#A8A29E]">
                    Coloración completa · Mañana 10:00 a. m.
                  </div>
                  <div className="mt-2 text-xs text-[#D8B27A] tabular-nums">
                    $130.000 COP
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOwnerStatus("CONFIRMED")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Aceptar
                  </button>
                  <button
                    type="button"
                    onClick={() => setOwnerStatus("REJECTED")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 py-2.5 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/20"
                  >
                    <X className="h-3.5 w-3.5" />
                    Rechazar
                  </button>
                </div>

                {ownerStatus !== "PENDING" ? (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle className="h-3.5 w-3.5" />
                      Aviso WhatsApp listo en 1 clic
                    </span>
                    <button
                      type="button"
                      onClick={() => setOwnerStatus("PENDING")}
                      className="underline"
                    >
                      Reiniciar
                    </button>
                  </div>
                ) : (
                  <p className="text-center text-xs text-[#A8A29E]">
                    Prueba aprobar o rechazar esta solicitud demo
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
