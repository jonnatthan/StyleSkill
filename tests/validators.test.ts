import { describe, it, expect } from "vitest";
import {
  blockedDateSchema,
  canAdminTransition,
  createBookingSchema,
  loginSchema,
  serviceSchema,
} from "@/lib/validators";

describe("validators and state transitions", () => {
  it("enforces valid appointment status transitions", () => {
    expect(canAdminTransition("PENDING", "CONFIRMED")).toBe(true);
    expect(canAdminTransition("PENDING", "REJECTED")).toBe(true);
    expect(canAdminTransition("CONFIRMED", "COMPLETED")).toBe(true);
    expect(canAdminTransition("COMPLETED", "PENDING")).toBe(false);
    expect(canAdminTransition("CANCELLED", "CONFIRMED")).toBe(false);
  });

  it("validates booking payloads cleanly", () => {
    const valid = createBookingSchema.safeParse({
      serviceIds: ["svc1"],
      date: "2026-12-22",
      startTime: "10:30",
      clientName: "Camila Restrepo",
      clientPhone: "3001234567",
      clientEmail: "",
      clientNotes: "",
    });
    expect(valid.success).toBe(true);

    const invalid = createBookingSchema.safeParse({
      serviceIds: [],
      date: "22-12-2026",
      startTime: "99:99",
      clientName: "A",
      clientPhone: "123",
    });
    expect(invalid.success).toBe(false);
  });

  it("supports login by email or phone identifier", () => {
    expect(
      loginSchema.safeParse({ identifier: "3001234567", password: "salon2026" }).success
    ).toBe(true);
    expect(
      loginSchema.safeParse({ email: "admin@salonaura.com", password: "salon2026" }).success
    ).toBe(true);
    expect(
      loginSchema.safeParse({ identifier: "", password: "123" }).success
    ).toBe(false);
  });

  it("validates service isFeatured and partial-hour blocked dates", () => {
    const svc = serviceSchema.parse({
      name: "Balayage",
      category: "Color",
      durationMinutes: 120,
      price: 220000,
      isFeatured: true,
    });
    expect(svc.isFeatured).toBe(true);

    const block = blockedDateSchema.safeParse({
      date: "2026-12-20",
      reason: "Almuerzo",
      isFullDay: false,
      startTime: "12:00",
      endTime: "14:00",
    });
    expect(block.success).toBe(true);
  });
});
