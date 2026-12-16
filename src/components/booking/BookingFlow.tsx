"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Download,
  MessageCircle,
  Plus,
  Search,
  Star,
} from "lucide-react";
import { CalendarPicker } from "./CalendarPicker";
import { SalonNavbar } from "./SalonNavbar";
import { SalonHero } from "./SalonHero";
import { SalonCampaign } from "./SalonCampaign";
import { SalonRitualStage } from "./SalonRitualStage";
import { ScrollReveal } from "./ScrollReveal";
import { StatusPill } from "@/components/shared/StatusPill";
import {
  formatDateLong,
  formatDateMedium,
  formatDuration,
  formatPrice,
  formatShortPrice,
  formatTime12h,
} from "@/lib/formatting";
import { generateIcsContent } from "@/lib/ics";

export interface PublicService {
  id: string;
  name: string;
  category: string;
  description: string;
  durationMinutes: number;
  price: number;
  isFeatured?: boolean;
}

export interface PublicSpecialist {
  id: string;
  name: string;
  specialty: string;
}

export interface PublicBusinessHour {
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  breakStart: string | null;
  breakEnd: string | null;
}

export interface PublicBlockedDate {
  id: string;
  date: string;
  reason: string | null;
  isFullDay: boolean;
}

export interface PublicBusinessData {
  id: string;
  slug: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  phone: string;
  whatsappNumber: string;
  address: string;
  currency: string;
  currencySymbol: string;
  accentColor: string;
  secondaryColor?: string;
  themePreset?: string;
  heroDisplayWord?: string | null;
  campaignTitle?: string | null;
  logoUrl?: string | null;
  heroImageUrl: string | null;
  slotIntervalMinutes: number;
  bookingNoticeMinutes: number;
  maxAdvanceDays: number;
  autoConfirm: boolean;
  services: PublicService[];
  specialists: PublicSpecialist[];
  hours: PublicBusinessHour[];
  blockedDates: PublicBlockedDate[];
}

interface SlotItem {
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
}

interface BookingResult {
  appointment: {
    code: string;
    date: string;
    startTime: string;
    endTime: string;
    totalDurationMinutes: number;
    totalPrice: number;
    status: string;
    specialist: { name: string } | null;
    services: Array<{ serviceName: string }>;
  };
  trackingPath: string;
  whatsappUrl: string;
}

interface PhoneLookupAppointment {
  id: string;
  code: string;
  date: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  status: string;
  clientNotes: string | null;
  adminNotes: string | null;
  client: { name: string; phone: string };
  specialist: { name: string } | null;
  services: Array<{ serviceName: string }>;
}

function getInitialAvailableDate(business: PublicBusinessData): string {
  const openDays = new Set(business.hours.filter((h) => h.isOpen).map((h) => h.dayOfWeek));
  const blockedFull = new Set(
    business.blockedDates.filter((b) => b.isFullDay).map((b) => b.date)
  );
  const now = new Date();
  for (let i = 0; i <= business.maxAdvanceDays; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    if (openDays.has(d.getDay()) && !blockedFull.has(iso)) {
      return iso;
    }
  }
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export function BookingFlow({ business }: { business: PublicBusinessData }) {
  const categories = useMemo(() => {
    const unique = Array.from(new Set(business.services.map((s) => s.category)));
    return ["Todos", ...unique];
  }, [business.services]);

  const featuredServices = useMemo(
    () => business.services.filter((s) => s.isFeatured),
    [business.services]
  );

  const [bookingTab, setBookingTab] = useState<"BOOK" | "MY_APPOINTMENTS">("BOOK");
  const [activeCategory, setActiveCategory] = useState("Todos");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() =>
    business.services[0] ? [business.services[0].id] : []
  );
  const [specialistId, setSpecialistId] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getInitialAvailableDate(business)
  );
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [closedReason, setClosedReason] = useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string>("");

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientNotes, setClientNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingResult, setBookingResult] = useState<BookingResult | null>(null);

  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResults, setLookupResults] = useState<PhoneLookupAppointment[] | null>(null);

  const visibleServices = useMemo(() => {
    if (activeCategory === "Todos") return business.services;
    return business.services.filter((s) => s.category === activeCategory);
  }, [business.services, activeCategory]);

  const selectedServices = useMemo(
    () => business.services.filter((s) => selectedServiceIds.includes(s.id)),
    [business.services, selectedServiceIds]
  );

  const totalDuration = selectedServices.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);

  function toggleService(id: string) {
    setSelectedTime("");
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function openMyAppointmentsTab() {
    setBookingTab("MY_APPOINTMENTS");
    const el = document.getElementById("reservar");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function scrollToDateStep() {
    const el = document.getElementById("fecha-horario");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  useEffect(() => {
    const controller = new AbortController();
    async function fetchAvailability() {
      if (!selectedDate || selectedServiceIds.length === 0) {
        setSlots([]);
        setClosedReason(
          selectedServiceIds.length === 0
            ? "Selecciona al menos un servicio para ver horarios disponibles."
            : null
        );
        return;
      }

      setLoadingSlots(true);
      setClosedReason(null);
      try {
        const params = new URLSearchParams({
          date: selectedDate,
          serviceIds: selectedServiceIds.join(","),
        });
        if (specialistId) {
          params.set("specialistId", specialistId);
        }
        const res = await fetch(
          `/api/businesses/${business.slug}/availability?${params.toString()}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (!res.ok) {
          setSlots([]);
          setClosedReason(data.error || "No se pudo consultar disponibilidad.");
        } else {
          setSlots(data.slots || []);
          setClosedReason(
            data.isAvailable ? null : data.closedReason || "Sin horarios disponibles."
          );
          setSelectedTime((prev) =>
            (data.slots || []).some((s: SlotItem) => s.startTime === prev) ? prev : ""
          );
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setSlots([]);
        setClosedReason("Error de red al consultar horarios.");
      } finally {
        if (!controller.signal.aborted) setLoadingSlots(false);
      }
    }

    fetchAvailability();
    return () => {
      controller.abort();
    };
  }, [business.slug, selectedDate, selectedServiceIds, specialistId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedServiceIds.length === 0) {
      setError("Elige al menos un servicio.");
      return;
    }
    if (!selectedDate || !selectedTime) {
      setError("Elige una fecha y un horario disponible.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/businesses/${business.slug}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceIds: selectedServiceIds,
          specialistId: specialistId || null,
          date: selectedDate,
          startTime: selectedTime,
          clientName,
          clientPhone,
          clientEmail,
          clientNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo registrar tu solicitud.");
        setSubmitting(false);
        return;
      }

      try {
        if (typeof BroadcastChannel !== "undefined") {
          const ch = new BroadcastChannel("citario_live_sync");
          ch.postMessage({
            type: "NEW_BOOKING",
            businessSlug: business.slug,
            code: data.appointment?.code,
          });
          ch.close();
        }
      } catch {
        // Ignorar
      }

      setLookupPhone(clientPhone);
      setBookingResult(data);
    } catch {
      setError("Error de conexión al enviar la solicitud.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLookupByPhone(e: React.FormEvent) {
    e.preventDefault();
    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await fetch(
        `/api/businesses/${business.slug}/appointments/by-phone?phone=${encodeURIComponent(
          lookupPhone
        )}`
      );
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data.error || "No se pudo consultar tus citas.");
        setLookupResults(null);
      } else {
        setLookupResults(data.appointments || []);
      }
    } catch {
      setLookupError("Error de conexión al buscar tus citas.");
    } finally {
      setLookupLoading(false);
    }
  }

  function handleDownloadIcs() {
    if (!bookingResult) return;
    const appt = bookingResult.appointment;
    const content = generateIcsContent({
      code: appt.code,
      businessName: business.name,
      address: business.address,
      date: appt.date,
      startTime: appt.startTime,
      endTime: appt.endTime,
      servicesLabel: appt.services.map((s) => s.serviceName).join(", "),
      specialistName: appt.specialist?.name,
    });
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cita-${appt.code}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const isLight = business.themePreset === "LIGHT_EDITORIAL";
  const highlightColor = business.secondaryColor || "#D8B27A";
  const accentStyle = {
    "--accent": business.accentColor,
    "--secondary": highlightColor,
  } as React.CSSProperties;

  if (bookingResult) {
    const appt = bookingResult.appointment;
    const isConfirmed = appt.status === "CONFIRMED";
    return (
      <div style={accentStyle} className="min-h-dvh bg-[#09090B] text-[#F6F4F0]">
        <header className="border-b border-white/10 bg-[#09090B]">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
            <Link
              href={`/b/${business.slug}`}
              onClick={() => setBookingResult(null)}
              className="font-display text-2xl font-bold tracking-[-0.02em] text-[#F6F4F0]"
            >
              {business.name}
            </Link>
            <Link
              href="/seguir"
              className="text-sm text-[#A8A29E] transition-colors hover:text-[#F6F4F0]"
            >
              Consultar otra cita
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-2xl px-5 py-12">
          <div className="rounded-xl border border-white/10 bg-[#121216] p-6 sm:p-8">
            <div
              className="inline-flex h-11 w-11 items-center justify-center rounded-md text-white"
              style={{ backgroundColor: business.accentColor }}
            >
              <Check className="h-5 w-5" />
            </div>

            <h1 className="mt-5 font-display text-4xl font-bold tracking-[-0.02em] text-[#F6F4F0]">
              {isConfirmed ? "Tu cita quedó confirmada" : "Solicitud enviada al salón"}
            </h1>
            <p className="mt-2 text-[15px] text-[#A8A29E]">
              {isConfirmed
                ? "Tu horario quedó reservado automáticamente."
                : "Tu horario quedó reservado provisionalmente mientras la administración revisa y confirma tu solicitud."}
            </p>

            <div className="mt-6 rounded-lg border border-white/10 bg-[#18181E] p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm text-[#A8A29E]">Código de seguimiento</span>
                <span className="text-xl font-semibold tracking-wider text-[#D8B27A] tabular-nums">
                  {appt.code}
                </span>
              </div>
              <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-[15px]">
                <div className="flex justify-between gap-4">
                  <span className="text-[#A8A29E]">Fecha</span>
                  <span className="font-medium capitalize text-[#F6F4F0]">
                    {formatDateLong(appt.date)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#A8A29E]">Hora</span>
                  <span className="font-medium text-[#F6F4F0] tabular-nums">
                    {formatTime12h(appt.startTime)} a {formatTime12h(appt.endTime)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#A8A29E]">Servicios</span>
                  <span className="text-right font-medium text-[#F6F4F0]">
                    {appt.services.map((s) => s.serviceName).join(", ")}
                  </span>
                </div>
                {appt.specialist ? (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#A8A29E]">Especialista</span>
                    <span className="font-medium text-[#F6F4F0]">{appt.specialist.name}</span>
                  </div>
                ) : null}
                <div className="flex justify-between gap-4">
                  <span className="text-[#A8A29E]">Total estimado</span>
                  <span className="font-semibold text-[#D8B27A] tabular-nums">
                    {formatPrice(appt.totalPrice, business.currencySymbol, business.currency)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href={bookingResult.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-emerald-600 px-5 py-3 text-[15px] font-medium text-white transition-opacity hover:opacity-90"
              >
                <MessageCircle className="h-4 w-4" />
                Avisar por WhatsApp
              </a>
              <Link
                href={bookingResult.trackingPath}
                style={{ backgroundColor: business.accentColor }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-md px-5 py-3 text-[15px] font-medium text-white transition-opacity hover:opacity-90"
              >
                Ver estado de mi cita
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm">
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="inline-flex items-center gap-1.5 text-[#A8A29E] transition-colors hover:text-[#F6F4F0]"
              >
                <Download className="h-4 w-4" />
                Guardar en mi calendario (.ics)
              </button>
              <button
                type="button"
                onClick={() => {
                  setBookingResult(null);
                  setSelectedTime("");
                  setClientNotes("");
                }}
                className="text-[#A8A29E] underline underline-offset-2 transition-colors hover:text-[#F6F4F0]"
              >
                Agendar otra cita
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      style={accentStyle}
      data-salon-theme={business.themePreset || "DARK_LUXURY"}
      className={`min-h-dvh ${
        isLight ? "bg-[#F7F5F2] text-[#171614]" : "bg-[#09090B] text-[#F6F4F0]"
      }`}
    >
      <SalonNavbar
        businessName={business.name}
        logoUrl={business.logoUrl}
        accentColor={business.accentColor}
        themePreset={business.themePreset}
        onOpenMyAppointments={openMyAppointmentsTab}
      />

      <SalonHero
        slug={business.slug}
        name={business.name}
        tagline={business.tagline}
        address={business.address}
        phone={business.phone}
        accentColor={business.accentColor}
        secondaryColor={highlightColor}
        themePreset={business.themePreset}
        heroDisplayWord={business.heroDisplayWord}
        heroImageUrl={business.heroImageUrl}
      />

      <SalonCampaign
        slug={business.slug}
        category={business.category}
        description={business.description}
        accentColor={business.accentColor}
        secondaryColor={highlightColor}
        campaignTitle={business.campaignTitle}
      />

      <SalonRitualStage
        accentColor={business.accentColor}
        secondaryColor={highlightColor}
        themePreset={business.themePreset}
      />

      {/* Acto 4: Configurador + Mis citas por WhatsApp */}
      <section
        id="reservar"
        className={`relative overflow-x-hidden border-t pt-16 pb-28 sm:pt-24 lg:pb-24 ${
          isLight
            ? "border-[#E5E2DC] bg-[#F7F5F2] text-[#171614]"
            : "border-white/10 bg-[#0D0D11] text-[#F6F4F0]"
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <ScrollReveal>
            <div
              className={`flex flex-col justify-between gap-5 border-b pb-8 md:flex-row md:items-end ${
                isLight ? "border-[#E5E2DC]" : "border-white/10"
              }`}
            >
              <div>
                <h2 className="font-display text-4xl font-bold tracking-[-0.02em] sm:text-5xl">
                  {bookingTab === "BOOK"
                    ? `Configura tu cita en ${business.name}`
                    : `Tus citas en ${business.name}`}
                </h2>
                <p className={`mt-2 max-w-xl text-[15px] ${isLight ? "text-[#57544E]" : "text-[#A8A29E]"}`}>
                  {bookingTab === "BOOK"
                    ? "Elige tus tratamientos, selecciona un horario libre en tiempo real y recibe tu código de seguimiento."
                    : "Ingresa tu número de celular o WhatsApp para consultar si tus solicitudes fueron confirmadas o ajustadas."}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Modo de reserva o consulta"
                className={`inline-flex w-full shrink-0 rounded-md border p-1 md:w-auto ${
                  isLight ? "border-[#E5E2DC] bg-white" : "border-white/10 bg-[#121216]"
                }`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={bookingTab === "BOOK"}
                  onClick={() => setBookingTab("BOOK")}
                  style={
                    bookingTab === "BOOK"
                      ? { backgroundColor: highlightColor, color: "#09090B" }
                      : undefined
                  }
                  className={`flex-1 rounded-sm px-4 py-2 text-sm font-medium transition-colors md:flex-initial ${
                    bookingTab === "BOOK"
                      ? ""
                      : isLight
                      ? "text-[#57544E] hover:text-[#171614]"
                      : "text-[#A8A29E] hover:text-[#F6F4F0]"
                  }`}
                >
                  Agendar cita
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={bookingTab === "MY_APPOINTMENTS"}
                  onClick={() => setBookingTab("MY_APPOINTMENTS")}
                  style={
                    bookingTab === "MY_APPOINTMENTS"
                      ? { backgroundColor: highlightColor, color: "#09090B" }
                      : undefined
                  }
                  className={`flex-1 rounded-sm px-4 py-2 text-sm font-medium transition-colors md:flex-initial ${
                    bookingTab === "MY_APPOINTMENTS"
                      ? ""
                      : isLight
                      ? "text-[#57544E] hover:text-[#171614]"
                      : "text-[#A8A29E] hover:text-[#F6F4F0]"
                  }`}
                >
                  Mis citas
                </button>
              </div>
            </div>
          </ScrollReveal>

          {bookingTab === "MY_APPOINTMENTS" ? (
            <div className="mx-auto mt-10 max-w-2xl space-y-6">
              <form
                onSubmit={handleLookupByPhone}
                className="rounded-xl border border-white/10 bg-[#121216] p-5 sm:p-6"
              >
                <label
                  htmlFor="lookup-whatsapp-input"
                  className="block text-sm font-medium text-[#F6F4F0]"
                >
                  Número de celular o WhatsApp
                </label>
                <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    id="lookup-whatsapp-input"
                    type="tel"
                    required
                    value={lookupPhone}
                    onChange={(e) => setLookupPhone(e.target.value)}
                    placeholder="Ej. 311 456 7890"
                    className="flex-1 rounded-md border border-white/10 bg-[#18181E] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D8B27A] px-5 py-2.5 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    <Search className="h-4 w-4" />
                    {lookupLoading ? "Buscando..." : "Buscar mis citas"}
                  </button>
                </div>
                {lookupError ? (
                  <p className="mt-2.5 text-sm text-rose-400">{lookupError}</p>
                ) : null}
              </form>

              {lookupResults !== null ? (
                lookupResults.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-[#121216] p-8 text-center">
                    <p className="text-base font-medium text-[#F6F4F0]">
                      No encontramos citas con ese número
                    </p>
                    <p className="mt-1 text-sm text-[#A8A29E]">
                      Verifica los dígitos o agenda una nueva cita desde la pestaña Agendar cita.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {lookupResults.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/10 bg-[#121216] p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <StatusPill status={item.status} />
                              <span className="text-sm font-medium text-[#A8A29E] tabular-nums">
                                {item.code}
                              </span>
                            </div>
                            <h3 className="mt-2 text-base font-semibold text-[#F6F4F0]">
                              {item.services.map((s) => s.serviceName).join(" + ")}
                            </h3>
                          </div>
                          <div className="text-right">
                            <div className="text-base font-semibold text-[#D8B27A] tabular-nums">
                              {formatTime12h(item.startTime)}
                            </div>
                            <div className="text-sm capitalize text-[#A8A29E]">
                              {formatDateMedium(item.date)}
                            </div>
                          </div>
                        </div>

                        {item.clientNotes ? (
                          <p className="mt-3 rounded-md border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#A8A29E]">
                            <span className="font-medium text-[#F6F4F0]">Tu nota: </span>
                            {item.clientNotes}
                          </p>
                        ) : null}

                        {item.adminNotes ? (
                          <p className="mt-2 rounded-md border border-white/10 bg-[#18181E] px-3 py-2 text-sm text-[#F6F4F0]">
                            <span className="font-medium text-[#D8B27A]">
                              Respuesta de {business.name}:{" "}
                            </span>
                            {item.adminNotes}
                          </p>
                        ) : null}

                        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-sm">
                          <span className="font-semibold text-[#D8B27A] tabular-nums">
                            {formatPrice(
                              item.totalPrice,
                              business.currencySymbol,
                              business.currency
                            )}
                          </span>
                          <Link
                            href={`/b/${business.slug}/cita/${item.code}`}
                            className="inline-flex items-center gap-1 font-medium text-[#F6F4F0] underline underline-offset-2"
                          >
                            Ver detalle completo
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : null}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-10 grid gap-10 lg:grid-cols-12">
              {/* Columna izquierda: Resumen y formulario */}
              <div className="min-w-0 lg:col-span-5">
                <div className="sticky top-24 overflow-hidden rounded-xl border border-white/10 bg-[#141419] p-6 sm:p-7">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none overflow-hidden font-display text-5xl font-extrabold leading-none tracking-[-0.04em] text-white/[0.06] uppercase transition-opacity duration-300 sm:text-6xl"
                  >
                    {activeCategory}
                  </div>

                  <div className="relative z-10 mt-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-lg font-semibold text-[#F6F4F0]">
                        Resumen de tu cita
                      </h3>
                      <span className="text-sm text-[#A8A29E] tabular-nums">
                        {selectedServices.length}{" "}
                        {selectedServices.length === 1 ? "servicio" : "servicios"}
                      </span>
                    </div>

                    <div className="mt-4 rounded-lg border border-white/10 bg-[#1B1B22] p-4">
                      {selectedServices.length === 0 ? (
                        <p className="text-sm text-[#A8A29E]">
                          Selecciona al menos un servicio a la derecha para comenzar.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          <ul className="space-y-1.5">
                            {selectedServices.map((s) => (
                              <li
                                key={s.id}
                                className="flex items-baseline justify-between gap-3 text-sm"
                              >
                                <span className="font-medium text-[#F6F4F0]">{s.name}</span>
                                <span className="shrink-0 text-[#A8A29E] tabular-nums">
                                  {formatShortPrice(s.price, business.currencySymbol)}
                                </span>
                              </li>
                            ))}
                          </ul>

                          <div className="flex items-center justify-between border-t border-white/10 pt-3 text-sm">
                            <span className="text-[#A8A29E]">
                              Duración: {formatDuration(totalDuration)}
                            </span>
                            <span className="text-base font-semibold text-[#D8B27A] tabular-nums">
                              {formatPrice(totalPrice, business.currencySymbol, business.currency)}
                            </span>
                          </div>

                          {selectedDate && selectedTime ? (
                            <div className="flex items-center gap-2 border-t border-white/10 pt-2.5 text-sm font-medium text-[#F6F4F0]">
                              <Calendar className="h-4 w-4 text-[#D8B27A]" />
                              <span className="capitalize">
                                {formatDateLong(selectedDate)}, {formatTime12h(selectedTime)}
                              </span>
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 space-y-3.5">
                      <div>
                        <label
                          htmlFor="clientName"
                          className="block text-sm font-medium text-[#F6F4F0]"
                        >
                          Nombre completo
                        </label>
                        <input
                          id="clientName"
                          type="text"
                          required
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          placeholder="Ej. María Fernanda Gómez"
                          className="mt-1 w-full rounded-md border border-white/10 bg-[#1B1B22] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="clientPhone"
                          className="block text-sm font-medium text-[#F6F4F0]"
                        >
                          Celular o WhatsApp
                        </label>
                        <input
                          id="clientPhone"
                          type="tel"
                          required
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          placeholder="Ej. 300 123 4567"
                          className="mt-1 w-full rounded-md border border-white/10 bg-[#1B1B22] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="clientEmail"
                          className="block text-sm font-medium text-[#F6F4F0]"
                        >
                          Correo electrónico (opcional)
                        </label>
                        <input
                          id="clientEmail"
                          type="email"
                          value={clientEmail}
                          onChange={(e) => setClientEmail(e.target.value)}
                          placeholder="tu@correo.com"
                          className="mt-1 w-full rounded-md border border-white/10 bg-[#1B1B22] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="clientNotes"
                          className="block text-sm font-medium text-[#F6F4F0]"
                        >
                          Notas o preferencias (opcional)
                        </label>
                        <textarea
                          id="clientNotes"
                          rows={2}
                          value={clientNotes}
                          onChange={(e) => setClientNotes(e.target.value)}
                          placeholder="Ej. Prefiero horario puntual o tono natural..."
                          className="mt-1 w-full rounded-md border border-white/10 bg-[#1B1B22] px-3.5 py-2 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                        />
                      </div>
                    </div>

                    {error ? (
                      <div className="mt-4 rounded-md border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
                        {error}
                      </div>
                    ) : null}

                    <button
                      type="submit"
                      disabled={submitting || selectedServiceIds.length === 0 || !selectedTime}
                      style={{ backgroundColor: business.accentColor }}
                      className="mt-5 w-full rounded-md px-6 py-3.5 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {submitting
                        ? "Enviando solicitud..."
                        : business.autoConfirm
                        ? "Confirmar cita ahora"
                        : "Solicitar cita"}
                    </button>
                    <p className="mt-2.5 text-center text-[13px] text-[#A8A29E]">
                      {business.autoConfirm
                        ? "Confirmación inmediata en pantalla."
                        : "Recibirás código de seguimiento y aviso por WhatsApp."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Columna derecha: Recomendados, Categorias, Servicios, Calendario y Horarios */}
              <div className="min-w-0 space-y-8 lg:col-span-7">
                {featuredServices.length > 0 ? (
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#D8B27A]">
                      <Star className="h-4 w-4 fill-[#D8B27A] text-[#D8B27A]" />
                      <span>Recomendados del salón</span>
                    </div>
                    <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                      {featuredServices.map((svc) => {
                        const selected = selectedServiceIds.includes(svc.id);
                        return (
                          <button
                            key={svc.id}
                            type="button"
                            onClick={() => toggleService(svc.id)}
                            style={
                              selected
                                ? {
                                    borderColor: business.accentColor,
                                    backgroundColor: "rgba(184, 59, 110, 0.14)",
                                  }
                                : undefined
                            }
                            className={`flex min-w-[205px] max-w-[225px] shrink-0 flex-col justify-between rounded-lg border p-3.5 text-left transition-colors ${
                              selected
                                ? ""
                                : "border-white/10 bg-[#121216] hover:border-white/30"
                            }`}
                          >
                            <div>
                              <span className="text-[13px] text-[#A8A29E] tabular-nums">
                                {formatDuration(svc.durationMinutes)}
                              </span>
                              <div className="mt-1 text-sm font-semibold text-[#F6F4F0]">
                                {svc.name}
                              </div>
                            </div>
                            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
                              <span className="text-sm font-semibold text-[#D8B27A] tabular-nums">
                                {formatShortPrice(svc.price, business.currencySymbol)}
                              </span>
                              <span
                                className={`flex h-6 w-6 items-center justify-center rounded-sm border ${
                                  selected
                                    ? "border-transparent text-white"
                                    : "border-white/20 bg-[#18181E] text-[#A8A29E]"
                                }`}
                                style={
                                  selected ? { backgroundColor: business.accentColor } : undefined
                                }
                              >
                                {selected ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <Plus className="h-3.5 w-3.5" />
                                )}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold text-[#F6F4F0]">
                      Categoría y servicios
                    </h3>
                    <span className="text-sm text-[#A8A29E]">{activeCategory}</span>
                  </div>

                  {categories.length > 2 ? (
                    <div
                      role="tablist"
                      aria-label="Categorías de servicios"
                      className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
                    >
                      {categories.map((cat) => {
                        const active = activeCategory === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setActiveCategory(cat)}
                            className={`rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                              active
                                ? "border-[#D8B27A] bg-[#D8B27A] text-[#09090B]"
                                : "border-white/10 bg-[#121216] text-[#A8A29E] hover:border-white/30 hover:text-[#F6F4F0]"
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  <div className="mt-4 divide-y divide-white/10 overflow-hidden rounded-lg border border-white/10 bg-[#121216]">
                    {visibleServices.map((service) => {
                      const selected = selectedServiceIds.includes(service.id);
                      return (
                        <button
                          key={service.id}
                          type="button"
                          onClick={() => toggleService(service.id)}
                          className={`flex w-full items-start justify-between gap-4 p-4 text-left transition-colors sm:p-5 ${
                            selected ? "bg-[#1D171C]" : "hover:bg-[#18181E]"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                                  selected
                                    ? "border-transparent text-white"
                                    : "border-white/25 bg-[#18181E]"
                                }`}
                                style={
                                  selected ? { backgroundColor: business.accentColor } : undefined
                                }
                              >
                                {selected ? <Check className="h-3.5 w-3.5" /> : null}
                              </span>
                              <span className="text-base font-medium text-[#F6F4F0]">
                                {service.name}
                              </span>
                            </div>
                            {service.description ? (
                              <p className="mt-1 pl-7.5 text-[14px] text-[#A8A29E]">
                                {service.description}
                              </p>
                            ) : null}
                          </div>

                          <div className="shrink-0 text-right">
                            <div className="text-base font-semibold text-[#D8B27A] tabular-nums">
                              {formatShortPrice(service.price, business.currencySymbol)}
                            </div>
                            <div className="mt-0.5 text-[13px] text-[#A8A29E] tabular-nums">
                              {formatDuration(service.durationMinutes)}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {business.specialists.length > 0 ? (
                  <div>
                    <label
                      htmlFor="specialist-select"
                      className="block text-lg font-semibold text-[#F6F4F0]"
                    >
                      Especialista
                    </label>
                    <select
                      id="specialist-select"
                      value={specialistId}
                      onChange={(e) => {
                        setSpecialistId(e.target.value);
                        setSelectedTime("");
                      }}
                      className="mt-2 w-full rounded-md border border-white/10 bg-[#121216] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A] sm:max-w-md"
                    >
                      <option value="">Cualquier especialista disponible</option>
                      {business.specialists.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.name} {sp.specialty ? `(${sp.specialty})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <div id="fecha-horario">
                  <h3 className="text-lg font-semibold text-[#F6F4F0]">
                    Fecha y horario disponible
                  </h3>
                  <div className="mt-3 grid gap-5 md:grid-cols-2">
                    <CalendarPicker
                    selectedDate={selectedDate}
                    onSelectDate={(d) => {
                      setSelectedDate(d);
                      setSelectedTime("");
                    }}
                    maxAdvanceDays={business.maxAdvanceDays}
                    hours={business.hours}
                    blockedDates={business.blockedDates}
                    accentColor={business.accentColor}
                    secondaryColor={highlightColor}
                    themePreset={business.themePreset}
                  />

                    <div className="rounded-lg border border-white/10 bg-[#121216] p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-[15px] font-semibold capitalize text-[#F6F4F0]">
                          {selectedDate ? formatDateLong(selectedDate) : "Elige un día"}
                        </h4>
                        <Clock className="h-4 w-4 text-[#D8B27A]" />
                      </div>

                      {loadingSlots ? (
                        <p className="mt-6 text-sm text-[#A8A29E]">Consultando horarios...</p>
                      ) : closedReason ? (
                        <p className="mt-6 text-sm text-[#A8A29E]">{closedReason}</p>
                      ) : (
                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {slots.map((slot) => {
                            const active = selectedTime === slot.startTime;
                            return (
                              <button
                                key={slot.startTime}
                                type="button"
                                onClick={() => setSelectedTime(slot.startTime)}
                                style={
                                  active
                                    ? {
                                        backgroundColor: business.accentColor,
                                        borderColor: business.accentColor,
                                        color: "#FFFFFF",
                                      }
                                    : undefined
                                }
                                className={`whitespace-nowrap rounded-md border px-2 py-2.5 text-[13px] font-medium tabular-nums transition-colors ${
                                  active
                                    ? ""
                                    : "border-white/10 bg-[#18181E] text-[#F6F4F0] hover:border-[#D8B27A]"
                                }`}
                              >
                                {formatTime12h(slot.startTime)}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Barra flotante inferior en movil */}
      {bookingTab === "BOOK" && selectedServices.length > 0 ? (
        <div className="salon-mobile-float-bar fixed inset-x-3 bottom-3 z-30 flex items-center justify-between gap-3 rounded-lg border border-white/15 bg-[#121216]/95 px-4 py-3 text-[#F6F4F0] shadow-2xl backdrop-blur-md lg:hidden">
          <div className="min-w-0">
            <div className="truncate text-[13px] text-[#A8A29E] tabular-nums">
              {selectedServices.length}{" "}
              {selectedServices.length === 1 ? "servicio" : "servicios"} ·{" "}
              {formatDuration(totalDuration)}
            </div>
            <div className="text-base font-semibold text-[#D8B27A] tabular-nums">
              {formatPrice(totalPrice, business.currencySymbol, business.currency)}
            </div>
          </div>
          <button
            type="button"
            onClick={scrollToDateStep}
            style={{ backgroundColor: business.accentColor }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium text-white"
          >
            <span>Elegir hora</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
