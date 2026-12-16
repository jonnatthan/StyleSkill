import { describe, it, expect } from "vitest";
import { buildWhatsAppUrl, buildAdminDecisionMessage, sanitizePhone } from "@/lib/whatsapp";

describe("whatsapp helpers", () => {
  it("sanitizes phones and builds wa.me URLs", () => {
    expect(sanitizePhone("+57 (300) 123-4567")).toBe("573001234567");
    const url = buildWhatsAppUrl("300 123 4567", "Hola prueba");
    expect(url).toContain("https://wa.me/573001234567?text=");
    expect(url).toContain("Hola%20prueba");
  });

  it("formats confirmation and rejection messages with reason", () => {
    const confirmMsg = buildAdminDecisionMessage("CONFIRMED", {
      businessName: "Salón Aura",
      clientName: "Camila",
      code: "AUR-1042",
      dateLabel: "martes 22 de diciembre",
      startTime: "10:00 a. m.",
      servicesLabel: "Corte y brushing",
      totalPriceLabel: "$45.000 COP",
    });
    expect(confirmMsg).toContain("CONFIRMADA");
    expect(confirmMsg).toContain("AUR-1042");

    const rejectMsg = buildAdminDecisionMessage("REJECTED", {
      businessName: "Salón Aura",
      clientName: "Camila",
      code: "AUR-1042",
      dateLabel: "martes 22 de diciembre",
      startTime: "10:00 a. m.",
      servicesLabel: "Corte y brushing",
      totalPriceLabel: "$45.000 COP",
      reason: "La estilista no atiende en ese horario",
    });
    expect(rejectMsg).toContain("Motivo: La estilista no atiende en ese horario");
  });
});
