import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth";

const prisma = new PrismaClient();

function formatDateOffset(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function nextBusinessDayOffset(minOffset: number): string {
  for (let i = minOffset; i < minOffset + 7; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    if (date.getDay() !== 0) {
      return formatDateOffset(i);
    }
  }
  return formatDateOffset(minOffset);
}

async function seedSalonAura() {
  const salon = await prisma.business.upsert({
    where: { slug: "salon-aura" },
    update: {
      name: "Salón Aura",
      category: "Salón de belleza",
      tagline: "Cuidado capilar, coloración y manicura con atención personalizada",
      description:
        "Un espacio tranquilo y dedicado para resaltar tu estilo natural. Atendemos con cita previa para dedicarte el tiempo exacto que necesitas.",
      phone: "300 123 4567",
      whatsappNumber: "573001234567",
      address: "Calle 45 # 18-32, Local 2",
      currency: "COP",
      currencySymbol: "$",
      accentColor: "#B83B6E",
      secondaryColor: "#D8B27A",
      themePreset: "DARK_LUXURY",
      heroDisplayWord: "AURA",
      heroImageUrl: "/images/styleskill-salon-hero.png",
      licenseCode: "SLN-8492",
      publicToken: "tk_aura_9482a",
      requirePublicToken: false,
      slotIntervalMinutes: 30,
      bookingNoticeMinutes: 60,
      maxAdvanceDays: 30,
      autoConfirm: false,
      isActive: true,
      subscriptionPlan: "LIFETIME_FREE",
      subscriptionStatus: "LIFETIME_FREE",
      isLifetimeFree: true,
      trialStartsAt: null,
      trialEndsAt: null,
      paidUntil: null,
      monthlyPrice: 0,
      billingCurrency: "COP",
    },
    create: {
      slug: "salon-aura",
      name: "Salón Aura",
      category: "Salón de belleza",
      tagline: "Cuidado capilar, coloración y manicura con atención personalizada",
      description:
        "Un espacio tranquilo y dedicado para resaltar tu estilo natural. Atendemos con cita previa para dedicarte el tiempo exacto que necesitas.",
      phone: "300 123 4567",
      whatsappNumber: "573001234567",
      address: "Calle 45 # 18-32, Local 2",
      currency: "COP",
      currencySymbol: "$",
      accentColor: "#B83B6E",
      secondaryColor: "#D8B27A",
      themePreset: "DARK_LUXURY",
      heroDisplayWord: "AURA",
      heroImageUrl: "/images/styleskill-salon-hero.png",
      licenseCode: "SLN-8492",
      publicToken: "tk_aura_9482a",
      requirePublicToken: false,
      slotIntervalMinutes: 30,
      bookingNoticeMinutes: 60,
      maxAdvanceDays: 30,
      autoConfirm: false,
      isActive: true,
      subscriptionPlan: "LIFETIME_FREE",
      subscriptionStatus: "LIFETIME_FREE",
      isLifetimeFree: true,
      trialStartsAt: null,
      trialEndsAt: null,
      paidUntil: null,
      monthlyPrice: 0,
      billingCurrency: "COP",
    },
  });

  await prisma.adminUser.upsert({
    where: { email: "admin@salonaura.com" },
    update: {
      businessId: salon.id,
      phone: "3001234567",
      name: "Elena Morales",
      passwordHash: hashPassword("salon2026"),
      role: "OWNER",
    },
    create: {
      businessId: salon.id,
      email: "admin@salonaura.com",
      phone: "3001234567",
      name: "Elena Morales",
      passwordHash: hashPassword("salon2026"),
      role: "OWNER",
    },
  });

  // Horarios: Lunes (1) a Sabado (6) 09:00-19:00 con descanso 13:00-14:00, Domingo (0) cerrado
  for (let day = 0; day <= 6; day++) {
    const isOpen = day !== 0;
    await prisma.businessHour.upsert({
      where: { businessId_dayOfWeek: { businessId: salon.id, dayOfWeek: day } },
      update: {
        isOpen,
        openTime: "09:00",
        closeTime: "19:00",
        breakStart: isOpen ? "13:00" : null,
        breakEnd: isOpen ? "14:00" : null,
      },
      create: {
        businessId: salon.id,
        dayOfWeek: day,
        isOpen,
        openTime: "09:00",
        closeTime: "19:00",
        breakStart: isOpen ? "13:00" : null,
        breakEnd: isOpen ? "14:00" : null,
      },
    });
  }

  const existingServices = await prisma.service.count({ where: { businessId: salon.id } });
  let services = await prisma.service.findMany({
    where: { businessId: salon.id },
    orderBy: { sortOrder: "asc" },
  });

  if (existingServices === 0) {
    const servicesData = [
      {
        name: "Corte y brushing",
        category: "Cabello",
        description: "Lavado nutritivo, corte diseñado para tu rostro y secado con cepillo.",
        durationMinutes: 45,
        price: 45000,
        sortOrder: 1,
      },
      {
        name: "Coloración completa",
        category: "Color",
        description: "Aplicación uniforme de tinte profesional con protección capilar y sellado de color.",
        durationMinutes: 120,
        price: 130000,
        sortOrder: 2,
      },
      {
        name: "Balayage e iluminación",
        category: "Color",
        description: "Mechas suaves y degradadas a mano alzada con matiz personalizado y tratamiento hidratante.",
        durationMinutes: 180,
        price: 220000,
        sortOrder: 3,
      },
      {
        name: "Alisado con keratina",
        category: "Tratamientos",
        description: "Control de frizz y suavidad duradera sin formol, ideal para cabello rebelde.",
        durationMinutes: 150,
        price: 190000,
        sortOrder: 4,
      },
      {
        name: "Peinado para evento",
        category: "Cabello",
        description: "Recogidos, ondas suaves o semirecogidos de larga duración para ocasiones especiales.",
        durationMinutes: 60,
        price: 75000,
        sortOrder: 5,
      },
      {
        name: "Manicure semipermanente",
        category: "Uñas",
        description: "Limpieza de cutícula, limado, esmaltado en gel y aceite hidratante.",
        durationMinutes: 45,
        price: 40000,
        sortOrder: 6,
      },
      {
        name: "Pedicure spa",
        category: "Uñas",
        description: "Exfoliación aromática, cuidado completo de uñas, hidratación y esmaltado.",
        durationMinutes: 60,
        price: 55000,
        sortOrder: 7,
      },
      {
        name: "Diseño de cejas y laminado",
        category: "Rostro",
        description: "Perfilado con visagismo, fijación natural y nutrición de cejas.",
        durationMinutes: 30,
        price: 35000,
        sortOrder: 8,
      },
    ];

    for (const s of servicesData) {
      await prisma.service.create({
        data: {
          ...s,
          businessId: salon.id,
          isActive: true,
          isFeatured: [
            "Corte y brushing",
            "Balayage e iluminación",
            "Alisado con keratina",
          ].includes(s.name),
        },
      });
    }
    services = await prisma.service.findMany({
      where: { businessId: salon.id },
      orderBy: { sortOrder: "asc" },
    });
  } else {
    await prisma.service.updateMany({
      where: {
        businessId: salon.id,
        name: {
          in: [
            "Corte y brushing",
            "Balayage e iluminación",
            "Alisado con keratina",
          ],
        },
      },
      data: { isFeatured: true },
    });
  }

  let specialists = await prisma.specialist.findMany({ where: { businessId: salon.id } });
  if (specialists.length === 0) {
    await prisma.specialist.createMany({
      data: [
        { businessId: salon.id, name: "Elena Morales", specialty: "Estilista principal y color", isActive: true },
        { businessId: salon.id, name: "Sofía Ríos", specialty: "Manicure, pedicure y cejas", isActive: true },
      ],
    });
    specialists = await prisma.specialist.findMany({ where: { businessId: salon.id } });
  }

  // Citas de ejemplo si no existen aun
  const existingAppointments = await prisma.appointment.count({ where: { businessId: salon.id } });
  if (existingAppointments === 0 && services.length >= 6 && specialists.length >= 2) {
    const elena = specialists[0];
    const sofia = specialists[1];
    const tomorrow = nextBusinessDayOffset(1);
    const dayAfter = nextBusinessDayOffset(2);
    const today = nextBusinessDayOffset(0);
    const pastDay = formatDateOffset(-3);

    const clientsData = [
      {
        name: "Camila Restrepo",
        phone: "311 456 7890",
        normalizedPhone: "3114567890",
        notes: "Prefiere tonos cenizos (7.1) y agua tibia en el lavado.",
      },
      {
        name: "Valentina Gómez",
        phone: "315 890 1122",
        normalizedPhone: "3158901122",
        notes: "Uñas cortas cuadradas, le gustan los tonos nude.",
      },
      {
        name: "Mariana López",
        phone: "320 334 5566",
        normalizedPhone: "3203345566",
        notes: "Cliente frecuente los viernes en la tarde.",
      },
      {
        name: "Lucía Herrera",
        phone: "301 778 9900",
        normalizedPhone: "3017789900",
        notes: null,
      },
    ];

    const clients = [];
    for (const c of clientsData) {
      const client = await prisma.client.upsert({
        where: { businessId_normalizedPhone: { businessId: salon.id, normalizedPhone: c.normalizedPhone } },
        update: { name: c.name, phone: c.phone, notes: c.notes },
        create: { businessId: salon.id, ...c },
      });
      clients.push(client);
    }

    // 1) Pendiente para manana
    await prisma.appointment.create({
      data: {
        code: "AUR-1042",
        businessId: salon.id,
        clientId: clients[0].id,
        specialistId: elena.id,
        date: tomorrow,
        startTime: "10:00",
        endTime: "12:00",
        startMinutes: 600,
        endMinutes: 720,
        totalDurationMinutes: services[1].durationMinutes,
        totalPrice: services[1].price,
        status: "PENDING",
        clientNotes: "Quiero retocar raíz y dar brillo en puntas.",
        source: "ONLINE",
        services: {
          create: [
            {
              serviceId: services[1].id,
              serviceName: services[1].name,
              durationMinutes: services[1].durationMinutes,
              price: services[1].price,
            },
          ],
        },
      },
    });

    // 2) Pendiente para pasado manana
    await prisma.appointment.create({
      data: {
        code: "AUR-1043",
        businessId: salon.id,
        clientId: clients[1].id,
        specialistId: sofia.id,
        date: dayAfter,
        startTime: "15:00",
        endTime: "16:45",
        startMinutes: 900,
        endMinutes: 1005,
        totalDurationMinutes: services[5].durationMinutes + services[6].durationMinutes,
        totalPrice: services[5].price + services[6].price,
        status: "PENDING",
        clientNotes: "Tengo matrimonio el sábado, me gustaría diseño sencillo.",
        source: "ONLINE",
        services: {
          create: [
            {
              serviceId: services[5].id,
              serviceName: services[5].name,
              durationMinutes: services[5].durationMinutes,
              price: services[5].price,
            },
            {
              serviceId: services[6].id,
              serviceName: services[6].name,
              durationMinutes: services[6].durationMinutes,
              price: services[6].price,
            },
          ],
        },
      },
    });

    // 3) Confirmada para hoy/proximo dia laboral
    await prisma.appointment.create({
      data: {
        code: "AUR-1039",
        businessId: salon.id,
        clientId: clients[2].id,
        specialistId: elena.id,
        date: today,
        startTime: "16:00",
        endTime: "16:45",
        startMinutes: 960,
        endMinutes: 1005,
        totalDurationMinutes: services[0].durationMinutes,
        totalPrice: services[0].price,
        status: "CONFIRMED",
        source: "ONLINE",
        reviewedAt: new Date(),
        services: {
          create: [
            {
              serviceId: services[0].id,
              serviceName: services[0].name,
              durationMinutes: services[0].durationMinutes,
              price: services[0].price,
            },
          ],
        },
      },
    });

    // 4) Completada reciente
    await prisma.appointment.create({
      data: {
        code: "AUR-1028",
        businessId: salon.id,
        clientId: clients[3].id,
        specialistId: elena.id,
        date: pastDay,
        startTime: "11:00",
        endTime: "12:00",
        startMinutes: 660,
        endMinutes: 720,
        totalDurationMinutes: services[4].durationMinutes,
        totalPrice: services[4].price,
        status: "COMPLETED",
        source: "MANUAL",
        reviewedAt: new Date(),
        services: {
          create: [
            {
              serviceId: services[4].id,
              serviceName: services[4].name,
              durationMinutes: services[4].durationMinutes,
              price: services[4].price,
            },
          ],
        },
      },
    });
  }
}

async function seedBarberiaNorte() {
  const now = new Date();
  const trialEndsAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const barberia = await prisma.business.upsert({
    where: { slug: "barberia-norte" },
    update: {
      name: "Barbería Norte",
      category: "Barbería",
      tagline: "Cortes clásicos, arreglo de barba y cuidado masculino",
      description:
        "Precisión en cada corte y atención sin esperas innecesarias. Agenda tu turno en línea.",
      phone: "312 987 6543",
      whatsappNumber: "573129876543",
      address: "Carrera 15 # 82-14",
      currency: "COP",
      currencySymbol: "$",
      accentColor: "#2D8A68",
      secondaryColor: "#D8B27A",
      themePreset: "DARK_LUXURY",
      heroDisplayWord: "NORTE",
      heroImageUrl: "/images/styleskill-showcase.png",
      licenseCode: "SLN-4120",
      publicToken: "tk_norte_4120b",
      requirePublicToken: false,
      slotIntervalMinutes: 30,
      bookingNoticeMinutes: 30,
      maxAdvanceDays: 21,
      autoConfirm: false,
      isActive: true,
      subscriptionPlan: "TRIAL_14",
      subscriptionStatus: "TRIAL",
      isLifetimeFree: false,
      trialStartsAt: now,
      trialEndsAt,
      paidUntil: null,
      monthlyPrice: 49000,
      billingCurrency: "COP",
    },
    create: {
      slug: "barberia-norte",
      name: "Barbería Norte",
      category: "Barbería",
      tagline: "Cortes clásicos, arreglo de barba y cuidado masculino",
      description:
        "Precisión en cada corte y atención sin esperas innecesarias. Agenda tu turno en línea.",
      phone: "312 987 6543",
      whatsappNumber: "573129876543",
      address: "Carrera 15 # 82-14",
      currency: "COP",
      currencySymbol: "$",
      accentColor: "#2D8A68",
      secondaryColor: "#D8B27A",
      themePreset: "DARK_LUXURY",
      heroDisplayWord: "NORTE",
      heroImageUrl: "/images/styleskill-showcase.png",
      licenseCode: "SLN-4120",
      publicToken: "tk_norte_4120b",
      requirePublicToken: false,
      slotIntervalMinutes: 30,
      bookingNoticeMinutes: 30,
      maxAdvanceDays: 21,
      autoConfirm: false,
      isActive: true,
      subscriptionPlan: "TRIAL_14",
      subscriptionStatus: "TRIAL",
      isLifetimeFree: false,
      trialStartsAt: now,
      trialEndsAt,
      paidUntil: null,
      monthlyPrice: 49000,
      billingCurrency: "COP",
    },
  });

  await prisma.adminUser.upsert({
    where: { email: "admin@barberianorte.com" },
    update: {
      businessId: barberia.id,
      phone: "3129876543",
      name: "Mateo Vargas",
      passwordHash: hashPassword("barber2026"),
      role: "OWNER",
    },
    create: {
      businessId: barberia.id,
      email: "admin@barberianorte.com",
      phone: "3129876543",
      name: "Mateo Vargas",
      passwordHash: hashPassword("barber2026"),
      role: "OWNER",
    },
  });

  for (let day = 0; day <= 6; day++) {
    const isOpen = day !== 0;
    await prisma.businessHour.upsert({
      where: { businessId_dayOfWeek: { businessId: barberia.id, dayOfWeek: day } },
      update: {
        isOpen,
        openTime: "10:00",
        closeTime: "20:00",
        breakStart: isOpen ? "14:00" : null,
        breakEnd: isOpen ? "15:00" : null,
      },
      create: {
        businessId: barberia.id,
        dayOfWeek: day,
        isOpen,
        openTime: "10:00",
        closeTime: "20:00",
        breakStart: isOpen ? "14:00" : null,
        breakEnd: isOpen ? "15:00" : null,
      },
    });
  }

  const count = await prisma.service.count({ where: { businessId: barberia.id } });
  if (count === 0) {
    await prisma.service.createMany({
      data: [
        {
          businessId: barberia.id,
          name: "Corte clásico o fade",
          category: "Cabello",
          description: "Asesoría, corte a máquina y tijera, lavado rápido y peinado.",
          durationMinutes: 45,
          price: 38000,
          isFeatured: true,
          sortOrder: 1,
        },
        {
          businessId: barberia.id,
          name: "Perfilado de barba con toalla caliente",
          category: "Barba",
          description: "Definición con navaja, vapor aromático e hidratación.",
          durationMinutes: 30,
          price: 28000,
          sortOrder: 2,
        },
        {
          businessId: barberia.id,
          name: "Combo corte y barba",
          category: "Combos",
          description: "Servicio completo de cabello y barba en una sola sesión.",
          durationMinutes: 60,
          price: 58000,
          isFeatured: true,
          sortOrder: 3,
        },
        {
          businessId: barberia.id,
          name: "Corte infantil",
          category: "Cabello",
          description: "Corte cómodo y paciente para niños hasta 12 años.",
          durationMinutes: 30,
          price: 30000,
          sortOrder: 4,
        },
      ],
    });
  }

  const specCount = await prisma.specialist.count({ where: { businessId: barberia.id } });
  if (specCount === 0) {
    await prisma.specialist.create({
      data: {
        businessId: barberia.id,
        name: "Mateo Vargas",
        specialty: "Barbero principal",
        isActive: true,
      },
    });
  }
}

async function main() {
  await seedSalonAura();
  await seedBarberiaNorte();
  await prisma.platformSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      platformName: "StyleSkill",
      ownerWhatsapp: "573001234567",
      defaultMonthlyPrice: 49000,
      defaultCurrency: "COP",
      trialDays: 14,
      nequiNumber: "300 123 4567",
      daviplataNumber: "300 123 4567",
      bankDetails: "Cuenta de Ahorros Bancolombia - Configura tu número aquí",
      paymentInstructions:
        "Realiza el pago en línea o transfiere a Nequi / Daviplata y adjunta tu referencia para activar 30 días de licencia.",
    },
  });
  console.log("Seed completado: Salón Aura, Barbería Norte y configuración StyleSkill listos.");
}

main()
  .catch((error) => {
    console.error("Error ejecutando seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
