"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { StatusPill } from "@/components/shared/StatusPill";
import { formatDateMedium, formatPrice, formatTime12h } from "@/lib/formatting";

interface PhoneMatchItem {
  id: string;
  code: string;
  date: string;
  startTime: string;
  totalPrice: number;
  status: string;
  adminNotes: string | null;
  business: {
    slug: string;
    name: string;
    currency: string;
    currencySymbol: string;
  };
  services: Array<{ serviceName: string }>;
}

export default function SeguirCitaPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"CODE" | "PHONE">("CODE");
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [phoneResults, setPhoneResults] = useState<PhoneMatchItem[] | null>(null);

  async function handleSubmitCode(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      setError("Ingresa el código de tu cita, por ejemplo AUR-1042.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/appointments/track/${encodeURIComponent(cleaned)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No encontramos una cita con ese código.");
        setLoading(false);
        return;
      }
      router.push(`/b/${data.appointment.business.slug}/cita/${data.appointment.code}`);
    } catch {
      setError("No pudimos conectar con el servidor. Intenta de nuevo.");
      setLoading(false);
    }
  }

  async function handleSubmitPhone(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/appointments/track/by-phone?phone=${encodeURIComponent(phone)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ingresa al menos 6 dígitos de tu celular.");
        setPhoneResults(null);
      } else {
        setPhoneResults(data.appointments || []);
      }
    } catch {
      setError("Error de conexión al consultar tus citas.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#09090B] text-[#F6F4F0]">
      <header className="border-b border-white/10 bg-[#09090B]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Link
            href="/"
            className="font-display text-2xl font-bold tracking-[-0.03em] text-[#F6F4F0]"
          >
            Style<span className="text-[#D8B27A]">Skill</span>
          </Link>
          <Link
            href="/b/salon-aura"
            className="inline-flex items-center gap-1.5 text-sm text-[#A8A29E] transition-colors hover:text-[#F6F4F0]"
          >
            <ArrowLeft className="h-4 w-4" />
            Ir a Salón Aura
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-5 py-14">
        <h1 className="font-display text-4xl font-bold tracking-[-0.02em] text-[#F6F4F0]">
          Consultar estado de cita
        </h1>
        <p className="mt-2.5 text-[15px] text-[#A8A29E]">
          Busca tu turno por el código de seguimiento o directamente con tu número de celular o WhatsApp.
        </p>

        <div className="mt-6 inline-flex rounded-md border border-white/10 bg-[#121216] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("CODE");
              setError(null);
            }}
            className={`rounded-sm px-4 py-2 text-sm font-medium transition-colors ${
              mode === "CODE"
                ? "bg-[#D8B27A] text-[#09090B]"
                : "text-[#A8A29E] hover:text-[#F6F4F0]"
            }`}
          >
            Por código
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("PHONE");
              setError(null);
            }}
            className={`rounded-sm px-4 py-2 text-sm font-medium transition-colors ${
              mode === "PHONE"
                ? "bg-[#D8B27A] text-[#09090B]"
                : "text-[#A8A29E] hover:text-[#F6F4F0]"
            }`}
          >
            Por WhatsApp
          </button>
        </div>

        {mode === "CODE" ? (
          <form
            onSubmit={handleSubmitCode}
            className="mt-5 rounded-xl border border-white/10 bg-[#121216] p-6"
          >
            <label htmlFor="code" className="block text-sm font-medium text-[#F6F4F0]">
              Código de seguimiento
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ej. AUR-1043"
                className="w-full rounded-md border border-white/10 bg-[#18181E] px-4 py-2.5 text-base uppercase tracking-wider text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[#D8B27A] px-5 py-2.5 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <Search className="h-4 w-4" />
                {loading ? "Buscando..." : "Buscar"}
              </button>
            </div>
            {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}

            <p className="mt-5 text-sm text-[#A8A29E]">
              Prueba rápida con cita de ejemplo:{" "}
              <button
                type="button"
                onClick={() => setCode("AUR-1043")}
                className="font-medium text-[#D8B27A] underline underline-offset-2"
              >
                AUR-1043
              </button>
            </p>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <form
              onSubmit={handleSubmitPhone}
              className="rounded-xl border border-white/10 bg-[#121216] p-6"
            >
              <label htmlFor="phone" className="block text-sm font-medium text-[#F6F4F0]">
                Tu número de celular o WhatsApp
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ej. 311 456 7890"
                  className="w-full rounded-md border border-white/10 bg-[#18181E] px-4 py-2.5 text-base text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[#D8B27A] px-5 py-2.5 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <Search className="h-4 w-4" />
                  {loading ? "Buscando..." : "Buscar"}
                </button>
              </div>
              {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
            </form>

            {phoneResults !== null ? (
              phoneResults.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#121216] p-6 text-center text-sm text-[#A8A29E]">
                  No encontramos citas registradas con ese número.
                </div>
              ) : (
                <div className="space-y-3">
                  {phoneResults.map((item) => (
                    <Link
                      key={item.id}
                      href={`/b/${item.business.slug}/cita/${item.code}`}
                      className="block rounded-xl border border-white/10 bg-[#121216] p-5 transition-colors hover:border-[#D8B27A]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StatusPill status={item.status} />
                          <span className="text-sm font-medium text-[#A8A29E] tabular-nums">
                            {item.code}
                          </span>
                        </div>
                        <span className="text-sm text-[#A8A29E]">{item.business.name}</span>
                      </div>
                      <div className="mt-2 font-semibold text-[#F6F4F0]">
                        {item.services.map((s) => s.serviceName).join(" + ")}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-sm text-[#A8A29E]">
                        <span className="capitalize">
                          {formatDateMedium(item.date)} · {formatTime12h(item.startTime)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#D8B27A] tabular-nums">
                          {formatPrice(
                            item.totalPrice,
                            item.business.currencySymbol,
                            item.business.currency
                          )}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
