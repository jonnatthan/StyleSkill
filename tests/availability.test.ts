import { describe, it, expect } from "vitest";
import { computeAvailableSlots, hasTimeConflict } from "@/lib/availability";

const baseHour = {
  dayOfWeek: 2,
  isOpen: true,
  openTime: "09:00",
  closeTime: "18:00",
  breakStart: "13:00",
  breakEnd: "14:00",
};

describe("computeAvailableSlots", () => {
  it("excludes break times and existing PENDING/CONFIRMED appointments", () => {
    const result = computeAvailableSlots({
      date: "2026-12-22",
      now: new Date("2026-12-20T10:00:00"),
      totalDurationMinutes: 60,
      slotIntervalMinutes: 30,
      bookingNoticeMinutes: 60,
      maxAdvanceDays: 30,
      businessHour: baseHour,
      blockedDates: [],
      specialists: [{ id: "sp1", name: "Elena", isActive: true }],
      preferredSpecialistId: "sp1",
      existingAppointments: [
        { id: "a1", specialistId: "sp1", startMinutes: 600, endMinutes: 660, status: "CONFIRMED" }, // 10:00-11:00
        { id: "a2", specialistId: "sp1", startMinutes: 900, endMinutes: 960, status: "PENDING" }, // 15:00-16:00
        { id: "a3", specialistId: "sp1", startMinutes: 660, endMinutes: 720, status: "REJECTED" }, // 11:00-12:00 does NOT block
      ],
    });

    expect(result.isAvailable).toBe(true);
    const times = result.slots.map((s) => s.startTime);
    expect(times).toContain("09:00");
    expect(times).not.toContain("09:30"); // overlaps 10:00-11:00
    expect(times).not.toContain("10:00");
    expect(times).toContain("11:00"); // REJECTED does not block
    expect(times).not.toContain("12:30"); // overlaps 13:00-14:00 break
    expect(times).not.toContain("13:00");
    expect(times).toContain("14:00");
    expect(times).not.toContain("15:00"); // PENDING blocks
  });

  it("allows slot if at least one specialist is free when preferredSpecialistId is null", () => {
    const result = computeAvailableSlots({
      date: "2026-12-22",
      now: new Date("2026-12-20T10:00:00"),
      totalDurationMinutes: 60,
      slotIntervalMinutes: 60,
      bookingNoticeMinutes: 60,
      maxAdvanceDays: 30,
      businessHour: baseHour,
      blockedDates: [],
      specialists: [
        { id: "sp1", name: "Elena", isActive: true },
        { id: "sp2", name: "Sofía", isActive: true },
      ],
      preferredSpecialistId: null,
      existingAppointments: [
        { id: "a1", specialistId: "sp1", startMinutes: 540, endMinutes: 600, status: "CONFIRMED" },
      ],
    });

    const nineAm = result.slots.find((s) => s.startTime === "09:00");
    expect(nineAm).toBeDefined();
    expect(nineAm?.availableSpecialistIds).toEqual(["sp2"]);
  });

  it("returns closed when full day is blocked", () => {
    const result = computeAvailableSlots({
      date: "2026-12-24",
      now: new Date("2026-12-20T10:00:00"),
      totalDurationMinutes: 45,
      slotIntervalMinutes: 30,
      bookingNoticeMinutes: 60,
      maxAdvanceDays: 30,
      businessHour: baseHour,
      blockedDates: [{ date: "2026-12-24", isFullDay: true, reason: "Festivo" }],
      specialists: [],
      existingAppointments: [],
    });

    expect(result.isAvailable).toBe(false);
    expect(result.closedReason).toBe("Festivo");
    expect(result.slots).toHaveLength(0);
  });

  it("detects conflicts accurately ignoring excluded appointment id", () => {
    const existing = [
      { id: "a1", specialistId: "sp1", startMinutes: 600, endMinutes: 660, status: "CONFIRMED" },
    ];
    expect(hasTimeConflict(630, 690, existing, "sp1")).toBe(true);
    expect(hasTimeConflict(630, 690, existing, "sp1", "a1")).toBe(false);
    expect(hasTimeConflict(660, 720, existing, "sp1")).toBe(false);
  });
});
