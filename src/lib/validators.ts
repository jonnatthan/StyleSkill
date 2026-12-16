import { z } from "zod";

export const VALID_APPOINTMENT_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;

export type AppointmentStatus = (typeof VALID_APPOINTMENT_STATUSES)[number];

export const ALLOWED_ADMIN_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ["CONFIRMED", "REJECTED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "NO_SHOW", "CANCELLED"],
  REJECTED: ["CONFIRMED"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export function canAdminTransition(fromStatus: string, toStatus: string): boolean {
  if (fromStatus === toStatus) return true;
  const allowed = ALLOWED_ADMIN_TRANSITIONS[fromStatus as AppointmentStatus];
  if (!allowed) return false;
  return allowed.includes(toStatus as AppointmentStatus);
}

export const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
export const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
export const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;
export const slugRegex = /^[a-z0-9-]+$/;

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(3, "Ingresa tu correo o celular.").optional(),
    email: z.string().trim().min(3, "Ingresa un correo o celular válido.").optional(),
    password: z.string().min(4, "La contraseña debe tener al menos 4 caracteres."),
  })
  .refine((data) => Boolean((data.identifier || data.email || "").trim()), {
    message: "Ingresa tu correo o celular.",
    path: ["identifier"],
  });

export const createBookingSchema = z.object({
  serviceIds: z.array(z.string().min(1)).min(1, "Selecciona al menos un servicio."),
  specialistId: z.string().optional().nullable(),
  date: z.string().regex(dateRegex, "Fecha inválida (YYYY-MM-DD)."),
  startTime: z.string().regex(timeRegex, "Hora inválida (HH:mm)."),
  clientName: z.string().trim().min(2, "Escribe tu nombre completo.").max(100),
  clientPhone: z.string().trim().min(7, "Ingresa un número de celular o WhatsApp válido.").max(25),
  clientEmail: z.string().trim().email("Correo inválido.").optional().or(z.literal("")),
  clientNotes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const manualBookingSchema = createBookingSchema.extend({
  force: z.boolean().optional(),
  adminNotes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const adminAppointmentPatchSchema = z.object({
  action: z.enum([
    "ACCEPT",
    "REJECT",
    "COMPLETE",
    "NO_SHOW",
    "CANCEL",
    "RESCHEDULE",
    "UPDATE_NOTES",
  ]),
  reason: z.string().trim().max(500).optional().nullable(),
  adminNotes: z.string().trim().max(500).optional().nullable(),
  date: z.string().regex(dateRegex).optional(),
  startTime: z.string().regex(timeRegex).optional(),
  specialistId: z.string().optional().nullable(),
});

export const serviceSchema = z.object({
  name: z.string().trim().min(2, "El nombre es obligatorio.").max(100),
  category: z.string().trim().min(2, "La categoría es obligatoria.").max(50),
  description: z.string().trim().max(400).optional().default(""),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(15, "Mínimo 15 minutos.")
    .max(480, "Máximo 8 horas."),
  price: z.coerce.number().int().min(0, "El precio no puede ser negativo.").max(100000000),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().optional().default(0),
});

export const specialistSchema = z.object({
  name: z.string().trim().min(2, "El nombre es obligatorio.").max(100),
  specialty: z.string().trim().max(120).optional().default(""),
  isActive: z.boolean().optional().default(true),
});

export const businessHourItemSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  isOpen: z.boolean(),
  openTime: z.string().regex(timeRegex, "Hora de apertura inválida."),
  closeTime: z.string().regex(timeRegex, "Hora de cierre inválida."),
  breakStart: z.string().regex(timeRegex).nullable().optional().or(z.literal("")),
  breakEnd: z.string().regex(timeRegex).nullable().optional().or(z.literal("")),
});

export const updateHoursSchema = z.object({
  hours: z.array(businessHourItemSchema).length(7),
});

export const blockedDateSchema = z.object({
  date: z.string().regex(dateRegex, "Fecha inválida."),
  reason: z.string().trim().max(200).optional().or(z.literal("")),
  isFullDay: z.boolean().default(true),
  startTime: z.string().regex(timeRegex).optional().nullable().or(z.literal("")),
  endTime: z.string().regex(timeRegex).optional().nullable().or(z.literal("")),
});

export const settingsSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, "El enlace solo puede usar letras minúsculas, números y guiones.")
    .min(3, "El enlace debe tener al menos 3 caracteres.")
    .max(50)
    .optional(),
  name: z.string().trim().min(2).max(100),
  category: z.string().trim().min(2).max(60),
  tagline: z.string().trim().min(2).max(160),
  description: z.string().trim().min(2).max(600),
  phone: z.string().trim().min(5).max(30),
  whatsappNumber: z.string().trim().min(7).max(25),
  address: z.string().trim().min(2).max(200),
  currency: z.string().trim().min(2).max(10),
  currencySymbol: z.string().trim().min(1).max(5),
  accentColor: z.string().regex(hexColorRegex, "Color hexadecimal inválido."),
  secondaryColor: z.string().regex(hexColorRegex, "Color secundario inválido.").optional(),
  themePreset: z.enum(["DARK_LUXURY", "LIGHT_EDITORIAL"]).optional(),
  heroDisplayWord: z.string().trim().max(24).nullable().optional(),
  campaignTitle: z.string().trim().max(140).nullable().optional(),
  logoUrl: z.string().max(450000, "El logotipo excede el tamaño permitido.").nullable().optional(),
  heroImageUrl: z
    .string()
    .max(450000, "La imagen excede el tamaño permitido.")
    .nullable()
    .optional(),
  requirePublicToken: z.boolean().optional(),
  slotIntervalMinutes: z.coerce.number().int().min(15).max(120),
  bookingNoticeMinutes: z.coerce.number().int().min(0).max(1440),
  maxAdvanceDays: z.coerce.number().int().min(1).max(180),
  autoConfirm: z.boolean(),
});

export const updateCredentialsSchema = z.object({
  email: z.string().trim().email("Correo inválido."),
  phone: z.string().trim().min(7, "Celular inválido.").max(25),
  newPassword: z
    .string()
    .min(4, "La contraseña debe tener al menos 4 caracteres.")
    .max(100)
    .optional()
    .or(z.literal("")),
});

export const createBusinessSchema = z.object({
  name: z.string().trim().min(2, "Nombre del negocio requerido.").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, "El enlace solo puede usar letras minúsculas, números y guiones.")
    .min(3)
    .max(50),
  category: z.string().trim().min(2).max(60),
  tagline: z.string().trim().max(160).optional().or(z.literal("")),
  phone: z.string().trim().min(7, "Teléfono requerido.").max(25),
  whatsappNumber: z.string().trim().min(7, "WhatsApp requerido.").max(25),
  address: z.string().trim().min(3, "Dirección requerida.").max(200),
  accentColor: z.string().regex(hexColorRegex).optional(),
  secondaryColor: z.string().regex(hexColorRegex).optional(),
  themePreset: z.enum(["DARK_LUXURY", "LIGHT_EDITORIAL"]).optional(),
  heroDisplayWord: z.string().trim().max(24).optional().or(z.literal("")),
  adminName: z.string().trim().min(2, "Tu nombre es requerido.").max(100),
  adminEmail: z.string().trim().email("Correo inválido."),
  adminPhone: z.string().trim().min(7).max(25).optional().or(z.literal("")),
  adminPassword: z.string().min(6, "La contraseña debe tener al menos 6 caracteres.").max(100),
});

export const superAdminCreateBusinessSchema = createBusinessSchema.extend({
  planMode: z.enum(["TRIAL_14", "ACTIVE_30", "LIFETIME_FREE"]).default("TRIAL_14"),
  monthlyPrice: z.coerce.number().int().min(0).max(50000000).optional(),
  requestId: z.string().optional(),
});

export const superAdminUpdateBusinessSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex)
    .min(3)
    .max(50)
    .optional(),
  category: z.string().trim().min(2).max(60).optional(),
  accentColor: z.string().regex(hexColorRegex).optional(),
  secondaryColor: z.string().regex(hexColorRegex).optional(),
  themePreset: z.enum(["DARK_LUXURY", "LIGHT_EDITORIAL"]).optional(),
  heroDisplayWord: z.string().trim().max(24).nullable().optional(),
  monthlyPrice: z.coerce.number().int().min(0).max(50000000).optional(),
  isLifetimeFree: z.boolean().optional(),
  subscriptionStatus: z.enum(["LIFETIME_FREE", "TRIAL", "ACTIVE", "SUSPENDED"]).optional(),
  extendMonths: z.coerce.number().int().min(1).max(36).optional(),
  resetTrial: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const salonRequestSchema = z.object({
  salonName: z.string().trim().min(2, "Escribe el nombre de tu salón.").max(100),
  ownerName: z.string().trim().min(2, "Escribe tu nombre.").max(100),
  ownerEmail: z.string().trim().email("Ingresa un correo válido."),
  ownerPhone: z.string().trim().min(7, "Ingresa un número de WhatsApp válido.").max(25),
  category: z.string().trim().min(2).max(60),
  cityAddress: z.string().trim().max(200).optional().default(""),
  notes: z.string().trim().max(600).optional().default(""),
});

export const platformSettingsSchema = z.object({
  platformName: z.string().trim().min(2).max(60),
  ownerWhatsapp: z.string().trim().min(7).max(25),
  defaultMonthlyPrice: z.coerce.number().int().min(0).max(50000000),
  defaultCurrency: z.string().trim().min(2).max(10),
  trialDays: z.coerce.number().int().min(1).max(90),
  nequiNumber: z.string().trim().max(60).optional().default(""),
  daviplataNumber: z.string().trim().max(60).optional().default(""),
  bankDetails: z.string().trim().max(250).optional().default(""),
  paymentInstructions: z.string().trim().max(500),
});

export const subscriptionCheckoutSchema = z.object({
  months: z.union([z.literal(1), z.literal(3), z.literal(12)]),
  provider: z.enum(["WOMPI", "STRIPE", "MANUAL_TRANSFER"]),
  payerNote: z.string().trim().max(300).optional().default(""),
});
