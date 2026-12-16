import Link from "next/link";
import { ArrowRight, QrCode, Search, ShieldCheck, Store } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { InteractiveDualPreview } from "@/components/home/InteractiveDualPreview";
import { evaluateSubscription } from "@/lib/subscription";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rawBusinesses = await prisma.business.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      category: true,
      tagline: true,
      address: true,
      accentColor: true,
      heroImageUrl: true,
      isActive: true,
      isLifetimeFree: true,
      subscriptionStatus: true,
      trialEndsAt: true,
      paidUntil: true,
      _count: {
        select: {
          services: { where: { isActive: true } },
        },
      },
    },
  });

  const businesses = rawBusinesses.filter((b) => evaluateSubscription(b).isAccessAllowed);

  const featured = businesses.find((b) => b.slug === "salon-aura") ?? businesses[0];

  return (
    <div className="min-h-dvh bg-[#09090B] text-[#F6F4F0]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link
            href="/"
            className="font-display text-2xl font-bold tracking-[-0.03em] text-[#F6F4F0]"
          >
            Style<span className="text-[#D8B27A]">Skill</span>
          </Link>
          <nav className="flex items-center gap-5 text-[15px]">
            <a
              href="#salones"
              className="hidden text-[#A8A29E] transition-colors hover:text-[#F6F4F0] md:inline"
            >
              Salones
            </a>
            <Link
              href="/seguir"
              className="text-[#A8A29E] transition-colors hover:text-[#F6F4F0]"
            >
              Consultar cita
            </Link>
            <Link
              href="/crear-negocio"
              className="hidden text-[#A8A29E] transition-colors hover:text-[#F6F4F0] sm:inline"
            >
              Solicitar salón
            </Link>
            <Link
              href="/admin/login"
              className="rounded-md border border-white/20 bg-[#18181E] px-4 py-1.5 text-sm font-medium text-[#F6F4F0] transition-colors hover:border-[#D8B27A] hover:text-[#D8B27A]"
            >
              App Admin
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero monumental oscuro con luz ambiental */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, #D8B27A 0%, #B83B6E 45%, transparent 75%)",
          }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 560"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
        >
          {[0, 1, 2, 3, 4].map((i) => {
            const y = 80 + i * 95;
            return (
              <path
                key={i}
                d={`M -100 ${y} C 320 ${y - 70}, 660 ${y + 90}, 1020 ${y - 30} C 1250 ${
                  y - 95
                }, 1420 ${y + 30}, 1560 ${y - 10}`}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.2"
              />
            );
          })}
        </svg>

        <div className="relative mx-auto max-w-7xl px-5 pt-14 pb-16 sm:px-8 sm:pt-20 sm:pb-20">
          <div className="max-w-4xl">
            <h1 className="font-display text-5xl font-bold leading-[0.95] tracking-[-0.03em] text-[#F6F4F0] sm:text-7xl">
              La vitrina QR y agenda privada que tu salón merece
            </h1>
            <p className="mt-5 max-w-2xl text-base text-[#A8A29E] sm:text-lg">
              Diseñada para que la dueña controle cada cita desde su celular y las clientas reserven al instante sin descargar apps ni crear contraseñas.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              {featured ? (
                <Link
                  href={`/b/${featured.slug}`}
                  className="inline-flex items-center gap-2 rounded-md bg-[#D8B27A] px-6 py-3.5 text-[15px] font-semibold text-[#09090B] transition-opacity hover:opacity-90"
                >
                  Probar {featured.name}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : null}
              <Link
                href="/crear-negocio"
                className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#121216] px-5 py-3.5 text-[15px] font-medium text-[#F6F4F0] transition-colors hover:border-[#D8B27A]"
              >
                <Store className="h-4 w-4 text-[#D8B27A]" />
                Solicitar mi salón (14 días gratis)
              </Link>
            </div>
          </div>

          <div className="mt-12">
            <InteractiveDualPreview />
          </div>
        </div>
      </section>

      <main id="salones" className="mx-auto max-w-7xl space-y-16 px-5 py-16 sm:px-8">
        {/* Salones activos en vitrina editorial */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
                Salones activos en StyleSkill
              </h2>
              <p className="mt-1.5 text-[15px] text-[#A8A29E]">
                Cada negocio tiene su propia carta QR con token revocable, identidad visual y panel privado.
              </p>
            </div>
            <Link
              href="/crear-negocio"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D8B27A] hover:underline"
            >
              Solicitar nuevo salón
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {businesses.map((biz, idx) => {
              const previewImg =
                biz.slug === "salon-aura"
                  ? biz.heroImageUrl || "/images/styleskill-salon-hero.png"
                  : biz.heroImageUrl ||
                    (idx % 2 === 1
                      ? "/images/styleskill-showcase.png"
                      : "/images/aura-campaign.png");

              return (
                <Link
                  key={biz.id}
                  href={`/b/${biz.slug}`}
                  className="group overflow-hidden rounded-2xl border border-white/10 bg-[#121216] transition-colors hover:border-[#D8B27A]/60"
                >
                  <div className="relative h-56 overflow-hidden border-b border-white/10 bg-[#09090B]">
                    <img
                      src={previewImg}
                      alt={biz.name}
                      className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#121216] via-transparent to-transparent"
                    />
                  </div>

                  <div className="p-6">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: biz.accentColor }}
                      />
                      <span className="text-sm text-[#A8A29E]">
                        {biz.category} · {biz._count.services} servicios
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-2xl font-bold tracking-[-0.02em] text-[#F6F4F0]">
                      {biz.name}
                    </h3>
                    <p className="mt-2 text-[15px] text-[#A8A29E]">{biz.tagline}</p>

                    <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-sm">
                      <span className="text-[#A8A29E]">{biz.address}</span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#D8B27A] transition-transform group-hover:translate-x-0.5">
                        Abrir Carta QR
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Bloque dual de accesos rapidos */}
        <section className="grid gap-6 border-t border-white/10 pt-14 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#121216] p-6">
            <Search className="h-5 w-5 text-[#D8B27A]" />
            <h2 className="mt-3 text-lg font-semibold text-[#F6F4F0]">
              ¿Ya tienes una cita?
            </h2>
            <p className="mt-1.5 text-sm text-[#A8A29E]">
              Consulta con tu código o número de WhatsApp si tu turno fue confirmado o ajustado.
            </p>
            <Link
              href="/seguir"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#D8B27A] hover:underline"
            >
              Consultar mi cita
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121216] p-6">
            <ShieldCheck className="h-5 w-5 text-[#D8B27A]" />
            <h2 className="mt-3 text-lg font-semibold text-[#F6F4F0]">
              App privada para dueñas
            </h2>
            <p className="mt-1.5 text-sm text-[#A8A29E]">
              Acepta o rechaza turnos, bloquea días y descarga tu póster QR imprimible.
            </p>
            <Link
              href="/admin/login"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#D8B27A] hover:underline"
            >
              Entrar a App Admin
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121216] p-6">
            <QrCode className="h-5 w-5 text-[#D8B27A]" />
            <h2 className="mt-3 text-lg font-semibold text-[#F6F4F0]">
              Lanza tu propio salón
            </h2>
            <p className="mt-1.5 text-sm text-[#A8A29E]">
              14 días de prueba gratis con configuración personalizada a tu marca y mensualidad accesible al finalizar.
            </p>
            <Link
              href="/crear-negocio"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#D8B27A] hover:underline"
            >
              Solicitar mi salón
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#09090B]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-xs text-[#78716C] sm:px-8">
          <span>StyleSkill · Agenda privada y Carta QR para salones</span>
          <Link
            href="/superadmin"
            className="text-[#A8A29E] transition-colors hover:text-[#D8B27A]"
          >
            Panel Propietario
          </Link>
        </div>
      </footer>
    </div>
  );
}
