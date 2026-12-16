"use client";

import { useState } from "react";
import { X } from "lucide-react";

export interface AdminAppointmentItem {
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
  source: string;
  client: {
    id: string;
    name: string;
    phone: string;
  };
  specialist: {
    id: string;
    name: string;
  } | null;
  services: Array<{
    id: string;
    serviceName: string;
    durationMinutes: number;
    price: number;
  }>;
}

const REJECT_PRESETS = [
  "Ese horario ya fue reservado por otra clienta.",
  "La especialista no atiende en esa franja horaria.",
  "El servicio requiere más tiempo disponible ese día.",
];

export function RejectModal({
  appointment,
  onClose,
  onConfirm,
}: {
  appointment: AdminAppointmentItem;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState(REJECT_PRESETS[0]);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onConfirm(reason);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#121216] p-6 text-[#F6F4F0]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#F6F4F0]">
            Rechazar cita {appointment.code}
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
          Clienta: {appointment.client.name}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#F6F4F0]">
              Motivo rápido
            </span>
            {REJECT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className={`block w-full rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                  reason === preset
                    ? "border-[#D8B27A] bg-[#18181E] text-[#F6F4F0]"
                    : "border-white/10 bg-[#09090B] text-[#A8A29E] hover:border-white/25"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="reject-reason" className="block text-sm font-medium text-[#F6F4F0]">
              Mensaje visible para la clienta
            </label>
            <textarea
              id="reject-reason"
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-[#F6F4F0] hover:border-white/35"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-rose-600 px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Confirmar rechazo"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function RescheduleModal({
  appointment,
  specialists,
  onClose,
  onConfirm,
}: {
  appointment: AdminAppointmentItem;
  specialists: Array<{ id: string; name: string }>;
  onClose: () => void;
  onConfirm: (payload: {
    date: string;
    startTime: string;
    specialistId: string | null;
    adminNotes: string;
  }) => Promise<void>;
}) {
  const [date, setDate] = useState(appointment.date);
  const [startTime, setStartTime] = useState(appointment.startTime);
  const [specialistId, setSpecialistId] = useState(appointment.specialist?.id ?? "");
  const [adminNotes, setAdminNotes] = useState(appointment.adminNotes ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onConfirm({
        date,
        startTime,
        specialistId: specialistId || null,
        adminNotes,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#121216] p-6 text-[#F6F4F0]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#F6F4F0]">
            Reprogramar cita {appointment.code}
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#F6F4F0]">Nueva fecha</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F6F4F0]">Nueva hora</label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

          {specialists.length > 0 ? (
            <div>
              <label className="block text-sm font-medium text-[#F6F4F0]">Especialista</label>
              <select
                value={specialistId}
                onChange={(e) => setSpecialistId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
              >
                <option value="">Sin preferencia</option>
                {specialists.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <label className="block text-sm font-medium text-[#F6F4F0]">
              Nota (opcional)
            </label>
            <input
              type="text"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Ej. Acordado por teléfono"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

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
              {saving ? "Guardando..." : "Guardar nuevo horario"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
