"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface BusinessHour {
  dayOfWeek: number;
  isOpen: boolean;
}

interface BlockedDateItem {
  date: string;
  isFullDay: boolean;
  reason?: string | null;
}

interface CalendarPickerProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  maxAdvanceDays: number;
  hours: BusinessHour[];
  blockedDates: BlockedDateItem[];
  accentColor: string;
  secondaryColor?: string;
  themePreset?: string;
}

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function CalendarPicker({
  selectedDate,
  onSelectDate,
  maxAdvanceDays,
  hours,
  blockedDates,
  accentColor,
  secondaryColor = "#D8B27A",
  themePreset = "DARK_LUXURY",
}: CalendarPickerProps) {
  const isLight = themePreset === "LIGHT_EDITORIAL";
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const maxDate = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + maxAdvanceDays);
    return d;
  }, [today, maxAdvanceDays]);

  const initialDate = useMemo(() => {
    if (selectedDate) {
      const [y, m] = selectedDate.split("-").map(Number);
      if (y && m) return new Date(y, m - 1, 1);
    }
    return new Date(today.getFullYear(), today.getMonth(), 1);
  }, [selectedDate, today]);

  const [viewMonth, setViewMonth] = useState(initialDate);

  const openDaysSet = useMemo(() => {
    const set = new Set<number>();
    hours.forEach((h) => {
      if (h.isOpen) set.add(h.dayOfWeek);
    });
    return set;
  }, [hours]);

  const fullBlockedMap = useMemo(() => {
    const map = new Map<string, string>();
    blockedDates.forEach((b) => {
      if (b.isFullDay) map.set(b.date, b.reason || "No disponible");
    });
    return map;
  }, [blockedDates]);

  const year = viewMonth.getFullYear();
  const monthIndex = viewMonth.getMonth();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const firstDayJs = new Date(year, monthIndex, 1).getDay();
  const leadingEmpty = (firstDayJs + 6) % 7;

  const monthTitle = new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
  }).format(viewMonth);

  const cells: Array<{ day: number | null; iso?: string }> = [];
  for (let i = 0; i < leadingEmpty; i++) {
    cells.push({ day: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, iso: toIsoDate(year, monthIndex, d) });
  }

  return (
    <div
      className={`rounded-lg border p-4 sm:p-5 ${
        isLight ? "border-[#E5E2DC] bg-white" : "border-white/10 bg-[#121216]"
      }`}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-semibold capitalize">{monthTitle}</h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={() => setViewMonth(new Date(year, monthIndex - 1, 1))}
            className={`rounded-md border p-1.5 transition-colors ${
              isLight
                ? "border-[#E5E2DC] bg-[#F7F5F2] text-[#57544E] hover:border-[#171614]"
                : "border-white/15 bg-[#18181E] text-[#A8A29E] hover:border-[#D8B27A] hover:text-[#F6F4F0]"
            }`}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={() => setViewMonth(new Date(year, monthIndex + 1, 1))}
            className={`rounded-md border p-1.5 transition-colors ${
              isLight
                ? "border-[#E5E2DC] bg-[#F7F5F2] text-[#57544E] hover:border-[#171614]"
                : "border-white/15 bg-[#18181E] text-[#A8A29E] hover:border-[#D8B27A] hover:text-[#F6F4F0]"
            }`}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        className={`mt-4 grid grid-cols-7 gap-1 text-center text-[13px] font-medium ${
          isLight ? "text-[#57544E]" : "text-[#A8A29E]"
        }`}
      >
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell.day || !cell.iso) {
            return <div key={`empty-${idx}`} className="h-10" />;
          }
          const cellDate = new Date(year, monthIndex, cell.day);
          const dayOfWeek = cellDate.getDay();
          const isPast = cellDate < today;
          const isTooFar = cellDate > maxDate;
          const isClosed = !openDaysSet.has(dayOfWeek);
          const blockReason = fullBlockedMap.get(cell.iso);
          const disabled = isPast || isTooFar || isClosed || Boolean(blockReason);
          const isSelected = selectedDate === cell.iso;

          return (
            <button
              key={cell.iso}
              type="button"
              disabled={disabled}
              title={blockReason || (isClosed ? "Cerrado" : undefined)}
              onClick={() => onSelectDate(cell.iso!)}
              style={
                isSelected
                  ? { backgroundColor: accentColor, color: "#FFFFFF", borderColor: accentColor }
                  : undefined
              }
              className={`h-10 rounded-md border text-sm tabular-nums transition-colors ${
                isSelected
                  ? "font-semibold"
                  : disabled
                  ? isLight
                    ? "cursor-not-allowed border-transparent text-[#C7C2BA] line-through"
                    : "cursor-not-allowed border-transparent text-[#4A4745] line-through"
                  : isLight
                  ? "border-[#E5E2DC] bg-[#F7F5F2] text-[#171614] hover:border-[#171614]"
                  : "border-white/10 bg-[#18181E] text-[#F6F4F0] hover:border-[#D8B27A]"
              }`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
      <span className="sr-only">{secondaryColor}</span>
    </div>
  );
}
