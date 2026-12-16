"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { BUSINESS_TEMPLATES } from "@/lib/templates";

export default function CrearNegocioPage() {
  const [salonName, setSalonName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [category, setCategory] = useState(BUSINESS_TEMPLATES[0].label);
  const [cityAddress, setCityAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState<{
    whatsappUrl: string;
    trialDays: number;
    salonName: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/salon-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salonName,
          ownerName,
          ownerEmail,
          ownerPhone,
          category,
          cityAddress,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo enviar tu solicitud.");
        setLoading(false);
        return;
      }
      setSubmitted({
        whatsappUrl: data.whatsappUrl,
        trialDays: data.trialDays || 14,
        salonName: data.request?.salonName || salonName,
      });
    } catch {
      setError("Error de conexión al enviar tu solicitud.");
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
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-[#A8A29E] transition-colors hover:text-[#F6F4F0]"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al inicio
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 py-12">
        {submitted ? (
          <div className="rounded-2xl border border-emerald-400/30 bg-[#121216] p-7 sm:p-9">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="mt-5 font-display text-3xl font-bold text-[#F6F4F0]">
              Solicitud recibida para {submitted.salonName}
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#A8A29E]">
              Nuestro equipo configurará tu salón independiente con su propio enlace QR, logotipo, colores y carta de servicios, activando tus{" "}
              <span className="font-semibold text-[#D8B27A]">
                {submitted.trialDays} días de prueba gratis
              </span>
              . Al finalizar la prueba podrás continuar con la suscripción mensual.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={submitted.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
              >
                <MessageCircle className="h-4 w-4" />
                Coordinar activación por WhatsApp
              </a>
              <Link
                href="/"
                className="inline-flex items-center rounded-md border border-white/15 bg-[#18181E] px-5 py-3 text-sm text-[#F6F4F0] hover:border-[#D8B27A]"
              >
                Volver al inicio
              </Link>
            </div>
          </div>
        ) : (
          <>
            <h1 className="font-display text-4xl font-bold tracking-[-0.02em] text-[#F6F4F0]">
              Solicita tu salón en StyleSkill
            </h1>
            <p className="mt-2 text-[15px] text-[#A8A29E]">
              Configuramos tu salón a medida de forma independiente: nombre, enlace QR propio, logotipo, paleta visual y lista de servicios con{" "}
              <span className="font-semibold text-[#D8B27A]">14 días de prueba gratis</span>. Después de la prueba, continúas con suscripción mensual.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-[#121216] p-4">
                <Clock className="h-4 w-4 text-[#D8B27A]" />
                <div className="mt-2 text-sm font-semibold text-[#F6F4F0]">14 días gratis</div>
                <div className="mt-0.5 text-xs text-[#A8A29E]">
                  Prueba todas las funciones con clientas reales.
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#121216] p-4">
                <Sparkles className="h-4 w-4 text-[#D8B27A]" />
                <div className="mt-2 text-sm font-semibold text-[#F6F4F0]">Marca independiente</div>
                <div className="mt-0.5 text-xs text-[#A8A29E]">
                  Tu propio nombre, logo, colores y tema.
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#121216] p-4">
                <ShieldCheck className="h-4 w-4 text-[#D8B27A]" />
                <div className="mt-2 text-sm font-semibold text-[#F6F4F0]">Activación asistida</div>
                <div className="mt-0.5 text-xs text-[#A8A29E]">
                  Te entregamos tu salón y QR listos para usar.
                </div>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-7 space-y-5 rounded-2xl border border-white/10 bg-[#121216] p-6 sm:p-8"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#F6F4F0]">
                    Nombre de tu salón o negocio
                  </label>
                  <input
                    type="text"
                    required
                    value={salonName}
                    onChange={(e) => setSalonName(e.target.value)}
                    placeholder="Ej. Estudio Luna"
                    className="mt-1.5 w-full rounded-md border border-white/10 bg-[#18181E] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#F6F4F0]">
                    Tu nombre completo
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Ej. Camila Torres"
                    className="mt-1.5 w-full rounded-md border border-white/10 bg-[#18181E] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#F6F4F0]">Rubro</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-white/10 bg-[#18181E] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                  >
                    {BUSINESS_TEMPLATES.map((tpl) => (
                      <option key={tpl.key} value={tpl.label}>
                        {tpl.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#F6F4F0]">
                    Celular / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="Ej. 300 456 7890"
                    className="mt-1.5 w-full rounded-md border border-white/10 bg-[#18181E] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#F6F4F0]">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    required
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="contacto@tusalon.com"
                    className="mt-1.5 w-full rounded-md border border-white/10 bg-[#18181E] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#F6F4F0]">
                    Ciudad y dirección del salón
                  </label>
                  <input
                    type="text"
                    value={cityAddress}
                    onChange={(e) => setCityAddress(e.target.value)}
                    placeholder="Ej. Medellín, Laureles Circular 4"
                    className="mt-1.5 w-full rounded-md border border-white/10 bg-[#18181E] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#F6F4F0]">
                    ¿Qué colores o estilo prefieres? (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ej. Estilo claro marfil con dorado, 4 servicios de uñas..."
                    className="mt-1.5 w-full rounded-md border border-white/10 bg-[#18181E] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
                  />
                </div>
              </div>

              {error ? (
                <div className="rounded-md border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#D8B27A] px-6 py-3.5 text-[15px] font-semibold text-[#09090B] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Enviando solicitud..." : "Solicitar mis 14 días de prueba gratis"}
              </button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
