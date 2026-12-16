export interface IcsEventInput {
  code: string;
  businessName: string;
  address?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  servicesLabel: string;
  specialistName?: string | null;
}

function formatIcsDateTime(date: string, time: string): string {
  const d = date.replace(/-/g, "");
  const t = time.replace(":", "") + "00";
  return `${d}T${t}`;
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function generateIcsContent(input: IcsEventInput): string {
  const dtStart = formatIcsDateTime(input.date, input.startTime);
  const dtEnd = formatIcsDateTime(input.date, input.endTime);
  const nowStamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const descriptionParts = [
    `Código de cita: ${input.code}`,
    `Servicios: ${input.servicesLabel}`,
    input.specialistName ? `Especialista: ${input.specialistName}` : null,
  ].filter(Boolean);

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StyleSkill//Reservas//ES",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${input.code}@styleskill.app`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(`Cita en ${input.businessName}`)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join("\n"))}`,
    input.address ? `LOCATION:${escapeIcsText(input.address)}` : null,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}
