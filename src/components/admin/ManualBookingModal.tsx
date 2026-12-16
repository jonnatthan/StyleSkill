"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { toLocalDateString } from "@/lib/availability";
import { formatDuration, formatShortPrice } from "@/lib/formatting";

interface ManualBookingModalProps {
  services: Array<{ id: string; name: string; durationMinutes: number; price: number; isActive: boolean }>;
  specialists: Array<{ id: string; name: string; isActive: boolean }>;
  currencySymbol: string;
  defaultDate?: string;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export function ManualBookingModal({
  services,
  specialists,
  currencySymbol,
  defaultDate,
  onClose,
  onCreated,
}: ManualBookingModalProps) {
  const activeServices = services.filter((s) => s.isActive);
  const activeSpecialists = specialists.filter((s) => s.isActive);

  const [selectedIds, setSelectedIds] = useState<string[]>(
    activeServices[0] ? [activeServices[0].id] : []
  );
  const [specialistId, setSpecialistId] = useState(activeSpecialists[0]?.id ?? "");
  const [date, setDate] = useState(defaultDate || toLocalDateString(new Date()));
  const [startTime, setStartTime] = useState("10:00");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [force, setForce] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggleService(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.length === 0) {
      setError("Selecciona al menos un servicio.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceIds: selectedIds,
          specialistId: specialistId || null,
          date,
          startTime,
          clientName,
          clientPhone,
          adminNotes,
          force,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo crear la cita.");
        setSaving(false);
        return;
      }
      await onCreated();
      onClose();
    } catch {
      setError("Error de conexión al guardar cita.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#121216] p-6 text-[#F6F4F0]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#F6F4F0]">
            Agendar cita manual
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1 text-[#A8A29E] hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-sm text-[#A8A29E]">
          Para citas agendadas por teléfono, WhatsApp o directamente en el salón (quedan confirmadas).
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <span className="block text-sm font-medium text-[#F6F4F0]">Servicios</span>
            <div className="mt-1.5 max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-white/10 bg-[#09090B] p-2.5">
              {activeServices.map((s) => (
                <label
                  key={s.id}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-white/5"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(s.id)}
                      onChange={() => toggleService(s.id)}
                    />
                    <span>{s.name}</span>
                  </span>
                  <span className="text-[#A8A29E] tabular-nums">
                    {formatDuration(s.durationMinutes)} · {formatShortPrice(s.price, currencySymbol)}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#F6F4F0]">Fecha</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#F6F4F0]">Hora</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
              />
            </div>
          </div>

          {activeSpecialists.length > 0 ? (
            <div>
              <label className="block text-sm font-medium text-[#F6F4F0]">Especialista</label>
              <select
                value={specialistId}
                onChange={(e) => setSpecialistId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
              >
                <option value="">Sin asignar</option>
                {activeSpecialists.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#F6F4F0]">Nombre clienta</label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Nombre completo"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#F6F4F0]">Celular / WhatsApp</label>
              <input
                type="tel"
                required
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="300 000 0000"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F6F4F0]">Nota interna</label>
            <input
              type="text"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Ej. Reservó por llamada"
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-[#A8A29E]">
            <input
              type="checkbox"
              checked={force}
              onChange={(e) => setForce(e.target.checked)}
            />
            <span>Permitir aunque coincida con otra cita existente</span>
          </label>

          {error ? (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-sm text-rose-200">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-[#F6F4F0]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-[#D8B27A] px-5 py-2 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Crear cita"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
