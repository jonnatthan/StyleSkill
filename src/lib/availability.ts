export interface BusinessHourRule {
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  breakStart?: string | null;
  breakEnd?: string | null;
}

export interface BlockedDateRule {
  date: string;
  isFullDay: boolean;
  startTime?: string | null;
  endTime?: string | null;
  reason?: string | null;
}

export interface SpecialistItem {
  id: string;
  name: string;
  isActive: boolean;
}

export interface ExistingAppointmentSlot {
  id?: string;
  specialistId: string | null;
  startMinutes: number;
  endMinutes: number;
  status: string;
}

export interface AvailableSlot {
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
  availableSpecialistIds: string[];
}

export interface ComputeAvailabilityInput {
  date: string; // YYYY-MM-DD
  now?: Date;
  totalDurationMinutes: number;
  slotIntervalMinutes: number;
  bookingNoticeMinutes: number;
  maxAdvanceDays: number;
  businessHour: BusinessHourRule | null | undefined;
  blockedDates: BlockedDateRule[];
  specialists: SpecialistItem[];
  preferredSpecialistId?: string | null;
  existingAppointments: ExistingAppointmentSlot[];
}

export interface ComputeAvailabilityResult {
  date: string;
  isAvailable: boolean;
  closedReason?: string;
  slots: AvailableSlot[];
}

const BLOCKING_STATUSES = new Set(["PENDING", "CONFIRMED"]);

export function parseTimeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    throw new Error(`Hora inválida: ${timeStr}`);
  }
  return h * 60 + m;
}

export function formatMinutesToTime(minutes: number): string {
  const safe = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function getDayOfWeekFromDateString(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCDay();
}

export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function diffDaysBetweenDates(dateA: string, dateB: string): number {
  const [yA, mA, dA] = dateA.split("-").map(Number);
  const [yB, mB, dB] = dateB.split("-").map(Number);
  const utcA = Date.UTC(yA, mA - 1, dA);
  const utcB = Date.UTC(yB, mB - 1, dB);
  return Math.round((utcA - utcB) / (1000 * 60 * 60 * 24));
}

export function intervalsOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function hasTimeConflict(
  candidateStart: number,
  candidateEnd: number,
  appointments: ExistingAppointmentSlot[],
  specialistId?: string | null,
  excludeAppointmentId?: string
): boolean {
  return appointments.some((appt) => {
    if (excludeAppointmentId && appt.id === excludeAppointmentId) return false;
    if (!BLOCKING_STATUSES.has(appt.status)) return false;
    if (!intervalsOverlap(candidateStart, candidateEnd, appt.startMinutes, appt.endMinutes)) {
      return false;
    }
    if (!specialistId) return true;
    // Si la cita existente no tiene especialista asignado, bloquea todo el negocio en esa franja
    return appt.specialistId === null || appt.specialistId === specialistId;
  });
}

export function computeAvailableSlots(input: ComputeAvailabilityInput): ComputeAvailabilityResult {
  const {
    date,
    now = new Date(),
    totalDurationMinutes,
    slotIntervalMinutes,
    bookingNoticeMinutes,
    maxAdvanceDays,
    businessHour,
    blockedDates,
    specialists,
    preferredSpecialistId,
    existingAppointments,
  } = input;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { date, isAvailable: false, closedReason: "Fecha inválida.", slots: [] };
  }

  const todayStr = toLocalDateString(now);
  const dayOffset = diffDaysBetweenDates(date, todayStr);

  if (dayOffset < 0) {
    return { date, isAvailable: false, closedReason: "No es posible agendar en fechas pasadas.", slots: [] };
  }
  if (dayOffset > maxAdvanceDays) {
    return {
      date,
      isAvailable: false,
      closedReason: `Solo se aceptan reservas con hasta ${maxAdvanceDays} días de anticipación.`,
      slots: [],
    };
  }

  if (!businessHour || !businessHour.isOpen) {
    return { date, isAvailable: false, closedReason: "Cerrado este día de la semana.", slots: [] };
  }

  const dayBlocks = blockedDates.filter((b) => b.date === date);
  const fullDayBlock = dayBlocks.find((b) => b.isFullDay);
  if (fullDayBlock) {
    return {
      date,
      isAvailable: false,
      closedReason: fullDayBlock.reason || "Fecha no disponible por bloqueo del negocio.",
      slots: [],
    };
  }

  const openMinutes = parseTimeToMinutes(businessHour.openTime);
  const closeMinutes = parseTimeToMinutes(businessHour.closeTime);
  const breakRange =
    businessHour.breakStart && businessHour.breakEnd
      ? {
          start: parseTimeToMinutes(businessHour.breakStart),
          end: parseTimeToMinutes(businessHour.breakEnd),
        }
      : null;

  const partialBlocks = dayBlocks
    .filter((b) => !b.isFullDay && b.startTime && b.endTime)
    .map((b) => ({
      start: parseTimeToMinutes(b.startTime!),
      end: parseTimeToMinutes(b.endTime!),
    }));

  const activeSpecialists = specialists.filter((s) => s.isActive);
  const candidateSpecialists = preferredSpecialistId
    ? activeSpecialists.filter((s) => s.id === preferredSpecialistId)
    : activeSpecialists;

  // Si no hay especialistas configurados, tratamos al negocio como 1 recurso general
  const hasSpecialistPool = activeSpecialists.length > 0;
  if (preferredSpecialistId && hasSpecialistPool && candidateSpecialists.length === 0) {
    return { date, isAvailable: false, closedReason: "Especialista no disponible.", slots: [] };
  }

  const nowMinutesToday = now.getHours() * 60 + now.getMinutes();
  const minStartToday = nowMinutesToday + bookingNoticeMinutes;

  const interval = Math.max(10, slotIntervalMinutes);
  const duration = Math.max(15, totalDurationMinutes);
  const slots: AvailableSlot[] = [];

  for (let start = openMinutes; start + duration <= closeMinutes; start += interval) {
    const end = start + duration;

    // Respetar anticipacion minima para hoy
    if (dayOffset === 0 && start < minStartToday) {
      continue;
    }

    // Respetar descanso de almuerzo
    if (breakRange && intervalsOverlap(start, end, breakRange.start, breakRange.end)) {
      continue;
    }

    // Respetar bloqueos parciales de ese dia
    if (partialBlocks.some((pb) => intervalsOverlap(start, end, pb.start, pb.end))) {
      continue;
    }

    if (!hasSpecialistPool) {
      if (!hasTimeConflict(start, end, existingAppointments, null)) {
        slots.push({
          startTime: formatMinutesToTime(start),
          endTime: formatMinutesToTime(end),
          startMinutes: start,
          endMinutes: end,
          availableSpecialistIds: [],
        });
      }
      continue;
    }

    const freeSpecialistIds = candidateSpecialists
      .filter((spec) => !hasTimeConflict(start, end, existingAppointments, spec.id))
      .map((spec) => spec.id);

    if (freeSpecialistIds.length > 0) {
      slots.push({
        startTime: formatMinutesToTime(start),
        endTime: formatMinutesToTime(end),
        startMinutes: start,
        endMinutes: end,
        availableSpecialistIds: freeSpecialistIds,
      });
    }
  }

  return {
    date,
    isAvailable: slots.length > 0,
    closedReason: slots.length === 0 ? "No quedan horarios disponibles para esta fecha y duración." : undefined,
    slots,
  };
}
