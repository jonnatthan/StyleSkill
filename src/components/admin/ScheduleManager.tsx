"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { DAY_OF_WEEK_LABELS, formatDateLong, formatTime12h } from "@/lib/formatting";

interface HourRow {
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  breakStart: string | null;
  breakEnd: string | null;
}

interface BlockedDateRow {
  id: string;
  date: string;
  reason: string | null;
  isFullDay: boolean;
  startTime: string | null;
  endTime: string | null;
}

const ORDERED_DAYS = [1, 2, 3, 4, 5, 6, 0];

export function ScheduleManager() {
  const [hours, setHours] = useState<HourRow[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingHours, setSavingHours] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [blockDate, setBlockDate] = useState("");
  const [blockType, setBlockType] = useState<"FULL_DAY" | "HOURS">("HOURS");
  const [blockStart, setBlockStart] = useState("12:00");
  const [blockEnd, setBlockEnd] = useState("14:00");
  const [blockReason, setBlockReason] = useState("");
  const [addingBlock, setAddingBlock] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [hRes, bRes] = await Promise.all([
        fetch("/api/admin/hours", { cache: "no-store" }),
        fetch("/api/admin/blocked-dates", { cache: "no-store" }),
      ]);
      if (hRes.ok) {
        const j = await hRes.json();
        setHours(j.hours || []);
      }
      if (bRes.ok) {
        const b = await bRes.json();
        setBlockedDates(b.blockedDates || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function updateDay(dayOfWeek: number, patch: Partial<HourRow>) {
    setHours((prev) =>
      prev.map((h) => (h.dayOfWeek === dayOfWeek ? { ...h, ...patch } : h))
    );
  }

  async function saveHours() {
    setSavingHours(true);
    setSavedNotice(false);
    try {
      const res = await fetch("/api/admin/hours", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hours }),
      });
      if (res.ok) {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 3000);
      }
    } finally {
      setSavingHours(false);
    }
  }

  async function addBlockedDate(e: React.FormEvent) {
    e.preventDefault();
    if (!blockDate) return;
    setAddingBlock(true);
    try {
      const isFullDay = blockType === "FULL_DAY";
      const res = await fetch("/api/admin/blocked-dates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: blockDate,
          reason: blockReason || (isFullDay ? "Día cerrado" : "Franja bloqueada"),
          isFullDay,
          startTime: isFullDay ? null : blockStart,
          endTime: isFullDay ? null : blockEnd,
        }),
      });
      if (res.ok) {
        setBlockDate("");
        setBlockReason("");
        await load();
      }
    } finally {
      setAddingBlock(false);
    }
  }

  async function removeBlockedDate(id: string) {
    await fetch(`/api/admin/blocked-dates/${id}`, { method: "DELETE" });
    await load();
  }

  if (loading) {
    return <p className="text-sm text-[#A8A29E]">Cargando horarios...</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
          Horarios y días cerrados
        </h1>
        <p className="mt-1 text-[15px] text-[#A8A29E]">
          Define los días de atención, hora de almuerzo y bloqueos por día completo o franja horaria.
        </p>
      </div>

      <section className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[#F6F4F0]">Horario semanal</h2>
          <button
            type="button"
            disabled={savingHours}
            onClick={saveHours}
            className="inline-flex items-center gap-2 rounded-md bg-[#D8B27A] px-5 py-2 text-sm font-semibold text-[#09090B] hover:opacity-90 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            {savingHours ? "Guardando..." : savedNotice ? "Horario guardado" : "Guardar horario"}
          </button>
        </div>

        <div className="mt-5 divide-y divide-white/10">
          {ORDERED_DAYS.map((day) => {
            const row = hours.find((h) => h.dayOfWeek === day);
            if (!row) return null;
            return (
              <div
                key={day}
                className="flex flex-col gap-3 py-3.5 lg:flex-row lg:items-center lg:justify-between"
              >
                <label className="flex w-40 items-center gap-2.5 text-[15px] font-medium text-[#F6F4F0]">
                  <input
                    type="checkbox"
                    checked={row.isOpen}
                    onChange={(e) => updateDay(day, { isOpen: e.target.checked })}
                    className="accent-[#D8B27A]"
                  />
                  <span>{DAY_OF_WEEK_LABELS[day]}</span>
                </label>

                {row.isOpen ? (
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#A8A29E]">Abre</span>
                      <input
                        type="time"
                        value={row.openTime}
                        onChange={(e) => updateDay(day, { openTime: e.target.value })}
                        className="rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#A8A29E]">Cierra</span>
                      <input
                        type="time"
                        value={row.closeTime}
                        onChange={(e) => updateDay(day, { closeTime: e.target.value })}
                        className="rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#A8A29E]">Descanso</span>
                      <input
                        type="time"
                        value={row.breakStart || ""}
                        onChange={(e) =>
                          updateDay(day, { breakStart: e.target.value || null })
                        }
                        className="rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
                      />
                      <span className="text-[#A8A29E]">a</span>
                      <input
                        type="time"
                        value={row.breakEnd || ""}
                        onChange={(e) =>
                          updateDay(day, { breakEnd: e.target.value || null })
                        }
                        className="rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
                      />
                    </div>
                  </div>
                ) : (
                  <span className="text-sm text-[#78716C]">Cerrado</span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-[#F6F4F0]">
          Bloqueos de disponibilidad y festivos
        </h2>
        <form onSubmit={addBlockedDate} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-[#E5E0D8]">Fecha</label>
              <input
                type="date"
                required
                value={blockDate}
                onChange={(e) => setBlockDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#E5E0D8]">Tipo de bloqueo</label>
              <select
                value={blockType}
                onChange={(e) =>
                  setBlockType(e.target.value === "FULL_DAY" ? "FULL_DAY" : "HOURS")
                }
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
              >
                <option value="HOURS">Franja de horas</option>
                <option value="FULL_DAY">Día completo</option>
              </select>
            </div>

            {blockType === "HOURS" ? (
              <>
                <div>
                  <label className="block text-sm font-medium text-[#E5E0D8]">
                    Hora inicio
                  </label>
                  <input
                    type="time"
                    required
                    value={blockStart}
                    onChange={(e) => setBlockStart(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#E5E0D8]">
                    Hora fin
                  </label>
                  <input
                    type="time"
                    required
                    value={blockEnd}
                    onChange={(e) => setBlockEnd(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
                  />
                </div>
              </>
            ) : null}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-52 flex-1">
              <label className="block text-sm font-medium text-[#E5E0D8]">
                Motivo (visible si cierra el día)
              </label>
              <input
                type="text"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Ej. Almuerzo, diligencia médica, festivo..."
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] placeholder:text-[#78716C] outline-none focus:border-[#D8B27A]"
              />
            </div>
            <button
              type="submit"
              disabled={addingBlock}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#D8B27A] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:opacity-90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Bloquear disponibilidad
            </button>
          </div>
        </form>

        <div className="mt-5 divide-y divide-white/10">
          {blockedDates.length === 0 ? (
            <p className="py-3 text-sm text-[#A8A29E]">
              No hay fechas ni franjas bloqueadas.
            </p>
          ) : (
            blockedDates.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-4 py-3 text-[15px]"
              >
                <div>
                  <span className="font-medium capitalize text-[#F6F4F0]">
                    {formatDateLong(b.date)}
                  </span>
                  <span className="ml-2 text-sm font-medium text-[#D8B27A] tabular-nums">
                    {b.isFullDay
                      ? "· Día completo"
                      : `· ${formatTime12h(b.startTime || "12:00")} a ${formatTime12h(
                          b.endTime || "14:00"
                        )}`}
                  </span>
                  {b.reason ? (
                    <span className="ml-2 text-sm text-[#A8A29E]">· {b.reason}</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => removeBlockedDate(b.id)}
                  aria-label="Eliminar bloqueo"
                  className="rounded-lg p-1.5 text-rose-300 hover:bg-rose-500/15"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
