"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toLocalDateString } from "@/lib/availability";

interface CalendarDayBucket {
  confirmed: number;
  pending: number;
  rejected: number;
  isBlocked: boolean;
}

interface AdminMonthlyCalendarProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  accentColor: string;
  refreshKey?: number;
}

const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export function AdminMonthlyCalendar({
  selectedDate,
  onSelectDate,
  accentColor,
  refreshKey = 0,
}: AdminMonthlyCalendarProps) {
  const todayStr = toLocalDateString(new Date());
  const [viewYear, setViewYear] = useState(
    () => Number(selectedDate.slice(0, 4)) || new Date().getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(
    () => Number(selectedDate.slice(5, 7)) || new Date().getMonth() + 1
  );
  const [daysMap, setDaysMap] = useState<Record<string, CalendarDayBucket>>({});

  const loadMonth = useCallback(async () => {
    const res = await fetch(
      `/api/admin/appointments/calendar?year=${viewYear}&month=${viewMonth}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data = await res.json();
      setDaysMap(data.days || {});
    }
  }, [viewYear, viewMonth]);

  useEffect(() => {
    loadMonth();
  }, [loadMonth, refreshKey]);

  function changeMonth(delta: number) {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setViewMonth(nextMonth);
    setViewYear(nextYear);
  }

  function jumpToday() {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth() + 1);
    onSelectDate(todayStr);
  }

  const firstWeekday = new Date(viewYear, viewMonth - 1, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  const monthLabel = new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
  }).format(new Date(viewYear, viewMonth - 1, 1));

  const cells: Array<{ day: number | null; iso?: string }> = [];
  for (let i = 0; i < firstWeekday; i++) {
    cells.push({ day: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, iso });
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-[#121216] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => changeMonth(-1)}
          aria-label="Mes anterior"
          className="rounded-lg border border-white/15 bg-[#18181E] p-2 text-[#F6F4F0] transition-colors hover:border-[#D8B27A]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="text-center">
          <h2 className="font-display text-lg font-bold capitalize text-[#F6F4F0]">
            {monthLabel}
          </h2>
          <button
            type="button"
            onClick={jumpToday}
            className="text-xs font-medium text-[#D8B27A] underline underline-offset-2 hover:text-[#F6F4F0]"
          >
            Ir a hoy
          </button>
        </div>

        <button
          type="button"
          onClick={() => changeMonth(1)}
          aria-label="Mes siguiente"
          className="rounded-lg border border-white/15 bg-[#18181E] p-2 text-[#F6F4F0] transition-colors hover:border-[#D8B27A]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs font-medium text-[#78716C]">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell.day || !cell.iso) {
            return <div key={`blank-${idx}`} className="h-12" />;
          }
          const bucket = daysMap[cell.iso];
          const isSelected = selectedDate === cell.iso;
          const isToday = todayStr === cell.iso;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelectDate(cell.iso!)}
              style={
                isSelected
                  ? { backgroundColor: accentColor, borderColor: accentColor, color: "#FFFFFF" }
                  : undefined
              }
              className={`flex h-12 flex-col items-center justify-center rounded-xl border text-sm tabular-nums transition-colors ${
                isSelected
                  ? "font-semibold"
                  : isToday
                  ? "border-[#D8B27A]/60 bg-[#D8B27A]/15 font-semibold text-[#F6F4F0]"
                  : bucket?.isBlocked
                  ? "border-transparent bg-[#0D0D11] text-[#78716C]"
                  : "border-transparent bg-[#18181E] text-[#F6F4F0] hover:border-white/20"
              }`}
            >
              <span className="leading-none">{cell.day}</span>
              <div className="mt-1.5 flex h-1.5 items-center gap-0.5">
                {bucket && bucket.confirmed > 0 ? (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isSelected ? "bg-white" : "bg-emerald-400"
                    }`}
                  />
                ) : null}
                {bucket && bucket.pending > 0 ? (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isSelected ? "bg-amber-200" : "bg-amber-400"
                    }`}
                  />
                ) : null}
                {bucket && bucket.isBlocked ? (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isSelected ? "bg-rose-200" : "bg-rose-400"
                    }`}
                  />
                ) : null}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-5 border-t border-white/10 pt-3 text-xs text-[#A8A29E]">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Confirmada
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          Pendiente
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-400" />
          Cerrado o bloqueado
        </span>
      </div>
    </div>
  );
}
