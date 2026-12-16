import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, ShieldAlert, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { toLocalDateString } from "@/lib/availability";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { evaluateSubscription } from "@/lib/subscription";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const business = await prisma.business.findUnique({
    where: { slug },
    select: { name: true, tagline: true },
  });
  if (!business) {
    return { title: "Salón no encontrado" };
  }
  return {
    title: `${business.name} | Agenda tu cita`,
    description: business.tagline,
  };
}

export default async function BusinessBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { slug } = await params;
  const { token } = await searchParams;
  const today = toLocalDateString(new Date());

  const business = await prisma.business.findUnique({
    where: { slug },
    include: {
      services: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      },
      specialists: {
        where: { isActive: true },
        orderBy: { name: "asc" },
      },
      hours: {
        orderBy: { dayOfWeek: "asc" },
      },
      blockedDates: {
        where: { date: { gte: today } },
        orderBy: { date: "asc" },
      },
    },
  });

  if (!business) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#09090B] px-5 text-[#F6F4F0]">
        <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#121216] p-7 text-center">
          <h1 className="font-display text-3xl font-bold text-[#F6F4F0]">
            Salón no encontrado
          </h1>
          <p className="mt-2 text-[15px] text-[#A8A29E]">
            Verifica el enlace o escanea nuevamente el código QR del salón.
          </p>
        </div>
      </div>
    );
  }

  const subscription = evaluateSubscription(business);
  const isLight = business.themePreset === "LIGHT_EDITORIAL";

  if (!business.isActive || !subscription.isAccessAllowed) {
    const waUrl = buildWhatsAppUrl(
      business.whatsappNumber,
      `Hola ${business.name}, quisiera consultar disponibilidad para agendar una cita.`
    );
    return (
      <div
        className={`flex min-h-dvh items-center justify-center px-5 ${
          isLight ? "bg-[#F7F5F2] text-[#171614]" : "bg-[#09090B] text-[#F6F4F0]"
        }`}
      >
        <div
          className={`w-full max-w-md rounded-xl border p-7 text-center ${
            isLight
              ? "border-[#E5E2DC] bg-white"
              : "border-white/10 bg-[#121216]"
          }`}
        >
          <div
            style={{ backgroundColor: business.accentColor }}
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-md text-white"
          >
            <Clock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold">{business.name}</h1>
          <p className={`mt-2 text-[15px] ${isLight ? "text-[#57544E]" : "text-[#A8A29E]"}`}>
            La agenda en línea se encuentra temporalmente pausada. Escríbenos directamente por WhatsApp para consultar horarios disponibles.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              Escribir por WhatsApp a {business.name}
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (business.requirePublicToken && token !== business.publicToken) {
    return (
      <div
        className={`flex min-h-dvh items-center justify-center px-5 ${
          isLight ? "bg-[#F7F5F2] text-[#171614]" : "bg-[#09090B] text-[#F6F4F0]"
        }`}
      >
        <div
          className={`w-full max-w-md rounded-xl border p-7 text-center ${
            isLight ? "border-[#E5E2DC] bg-white" : "border-white/10 bg-[#121216]"
          }`}
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold">
            Enlace QR actualizado
          </h1>
          <p className={`mt-2 text-[15px] ${isLight ? "text-[#57544E]" : "text-[#A8A29E]"}`}>
            {business.name} renovó su código QR de reservas. Solicita el enlace actual directamente al salón.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/seguir"
              style={{ backgroundColor: business.accentColor }}
              className="rounded-md px-5 py-2.5 text-sm font-semibold text-white"
            >
              Consultar una cita existente
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <BookingFlow business={business} />;
}
