export interface TemplateService {
  name: string;
  category: string;
  description: string;
  durationMinutes: number;
  price: number;
}

export interface BusinessTemplate {
  key: string;
  label: string;
  tagline: string;
  accentColor: string;
  services: TemplateService[];
}

export const BUSINESS_TEMPLATES: BusinessTemplate[] = [
  {
    key: "salon",
    label: "Salón de belleza",
    tagline: "Cuidado capilar, coloración y estética con reserva previa",
    accentColor: "#7A284B",
    services: [
      {
        name: "Corte y brushing",
        category: "Cabello",
        description: "Lavado nutritivo, corte y secado con cepillo.",
        durationMinutes: 45,
        price: 45000,
      },
      {
        name: "Coloración completa",
        category: "Color",
        description: "Aplicación de tinte profesional con hidratación posterior.",
        durationMinutes: 120,
        price: 130000,
      },
      {
        name: "Manicure semipermanente",
        category: "Uñas",
        description: "Limpieza, limado y esmaltado en gel de larga duración.",
        durationMinutes: 45,
        price: 40000,
      },
      {
        name: "Diseño de cejas",
        category: "Rostro",
        description: "Perfilado y diseño según la forma de tu rostro.",
        durationMinutes: 30,
        price: 30000,
      },
    ],
  },
  {
    key: "barberia",
    label: "Barbería",
    tagline: "Cortes precisos, arreglo de barba y cuidado masculino",
    accentColor: "#1E4D3B",
    services: [
      {
        name: "Corte clásico o fade",
        category: "Cabello",
        description: "Asesoría personalizada, corte y peinado.",
        durationMinutes: 45,
        price: 38000,
      },
      {
        name: "Perfilado de barba",
        category: "Barba",
        description: "Definición con toalla caliente e hidratación.",
        durationMinutes: 30,
        price: 28000,
      },
      {
        name: "Combo corte y barba",
        category: "Combos",
        description: "Sesión completa de cabello y barba.",
        durationMinutes: 60,
        price: 58000,
      },
    ],
  },
  {
    key: "spa",
    label: "Spa y estética",
    tagline: "Masajes, cuidado facial y bienestar integral",
    accentColor: "#3D5A58",
    services: [
      {
        name: "Limpieza facial profunda",
        category: "Facial",
        description: "Exfoliación, extracción suave e hidratación calmante.",
        durationMinutes: 60,
        price: 95000,
      },
      {
        name: "Masaje relajante de cuerpo completo",
        category: "Corporal",
        description: "Sesión con aceites esenciales para liberar tensión.",
        durationMinutes: 60,
        price: 110000,
      },
    ],
  },
  {
    key: "consultorio",
    label: "Consultorio / Salud",
    tagline: "Atención profesional organizada por horarios",
    accentColor: "#1E3A5F",
    services: [
      {
        name: "Consulta de primera vez",
        category: "Consultas",
        description: "Evaluación inicial completa y plan de seguimiento.",
        durationMinutes: 45,
        price: 120000,
      },
      {
        name: "Control y seguimiento",
        category: "Consultas",
        description: "Revisión periódica de evolución y ajustes.",
        durationMinutes: 30,
        price: 80000,
      },
    ],
  },
  {
    key: "general",
    label: "Servicios generales",
    tagline: "Agenda ordenada para citas y asesorías personalizadas",
    accentColor: "#5B3A29",
    services: [
      {
        name: "Sesión estándar",
        category: "General",
        description: "Atención individual de 60 minutos con reserva confirmada.",
        durationMinutes: 60,
        price: 60000,
      },
      {
        name: "Sesión express",
        category: "General",
        description: "Atención rápida de 30 minutos.",
        durationMinutes: 30,
        price: 35000,
      },
    ],
  },
];

export function findTemplateByCategory(categoryOrKey: string): BusinessTemplate {
  const lower = categoryOrKey.toLowerCase();
  return (
    BUSINESS_TEMPLATES.find(
      (t) => t.key === lower || t.label.toLowerCase() === lower
    ) ?? BUSINESS_TEMPLATES[4]
  );
}
