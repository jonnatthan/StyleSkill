export function sanitizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function normalizeWhatsAppNumber(phone: string, defaultCountryCode = "57"): string {
  const digits = sanitizePhone(phone);
  if (!digits) return "";
  // Si ya tiene codigo de pais (ej. 11+ digitos o empieza por 57/52/34/54/1), lo conservamos
  if (digits.length >= 11) return digits;
  if (digits.length === 10 && defaultCountryCode) {
    return `${defaultCountryCode}${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = normalizeWhatsAppNumber(phone);
  const encoded = encodeURIComponent(message);
  if (!cleanPhone) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${cleanPhone}?text=${encoded}`;
}

export interface WhatsAppMessageContext {
  businessName: string;
  clientName: string;
  code: string;
  dateLabel: string;
  startTime: string;
  servicesLabel: string;
  totalPriceLabel: string;
  specialistName?: string | null;
  reason?: string | null;
  trackingUrl?: string;
}

export function buildClientRequestMessage(ctx: WhatsAppMessageContext): string {
  const lines = [
    `Hola ${ctx.businessName}, acabo de solicitar una cita.`,
    `Código: ${ctx.code}`,
    `Nombre: ${ctx.clientName}`,
    `Servicio: ${ctx.servicesLabel}`,
    `Fecha y hora: ${ctx.dateLabel} a las ${ctx.startTime}`,
    ctx.specialistName ? `Especialista: ${ctx.specialistName}` : null,
    `Total estimado: ${ctx.totalPriceLabel}`,
    ctx.trackingUrl ? `Seguimiento: ${ctx.trackingUrl}` : null,
  ].filter(Boolean);
  return lines.join("\n");
}

export function buildAdminDecisionMessage(
  status: string,
  ctx: WhatsAppMessageContext
): string {
  if (status === "CONFIRMED") {
    const lines = [
      `Hola ${ctx.clientName}, te escribimos de ${ctx.businessName}.`,
      `Tu cita (${ctx.code}) quedó CONFIRMADA para el ${ctx.dateLabel} a las ${ctx.startTime}.`,
      `Servicios: ${ctx.servicesLabel} (${ctx.totalPriceLabel}).`,
      ctx.specialistName ? `Te atenderá: ${ctx.specialistName}.` : null,
      ctx.trackingUrl ? `Puedes consultar los detalles aquí: ${ctx.trackingUrl}` : null,
    ].filter(Boolean);
    return lines.join("\n");
  }

  if (status === "REJECTED") {
    const lines = [
      `Hola ${ctx.clientName}, te escribimos de ${ctx.businessName}.`,
      `Lamentablemente no pudimos confirmar tu solicitud (${ctx.code}) para el ${ctx.dateLabel} a las ${ctx.startTime}.`,
      ctx.reason ? `Motivo: ${ctx.reason}.` : null,
      `Si deseas, podemos buscar otro horario disponible para ti.`,
      ctx.trackingUrl ? `Detalles: ${ctx.trackingUrl}` : null,
    ].filter(Boolean);
    return lines.join("\n");
  }

  if (status === "RESCHEDULED") {
    const lines = [
      `Hola ${ctx.clientName}, te escribimos de ${ctx.businessName}.`,
      `Tu cita (${ctx.code}) ha sido reprogramada para el ${ctx.dateLabel} a las ${ctx.startTime}.`,
      `Servicios: ${ctx.servicesLabel}.`,
      ctx.trackingUrl ? `Consulta tu nueva cita aquí: ${ctx.trackingUrl}` : null,
    ].filter(Boolean);
    return lines.join("\n");
  }

  return [
    `Hola ${ctx.clientName}, te saludamos de ${ctx.businessName}.`,
    `Recordatorio de tu cita (${ctx.code}) el ${ctx.dateLabel} a las ${ctx.startTime} para ${ctx.servicesLabel}.`,
    ctx.trackingUrl ? `Detalles: ${ctx.trackingUrl}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}
