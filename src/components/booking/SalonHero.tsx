"use client";

import { useEffect, useRef } from "react";
import { ArrowDownRight, MapPin, Phone } from "lucide-react";

interface SalonHeroProps {
  slug: string;
  name: string;
  tagline: string;
  address: string;
  phone: string;
  accentColor: string;
  secondaryColor?: string;
  themePreset?: string;
  heroDisplayWord?: string | null;
  heroImageUrl: string | null;
}

function extractMonumentWord(name: string, customWord?: string | null): string {
  if (customWord && customWord.trim().length > 0) {
    return customWord.trim().toUpperCase().slice(0, 24);
  }
  const cleaned = name
    .replace(/^(sal[oó]n|barber[ií]a|estudio|spa)\s+/i, "")
    .trim();
  const first = cleaned.split(/\s+/)[0] || name.split(/\s+/)[0] || "AURA";
  return first.toUpperCase();
}

export function SalonHero({
  slug,
  name,
  tagline,
  address,
  phone,
  accentColor,
  secondaryColor = "#D8B27A",
  themePreset = "DARK_LUXURY",
  heroDisplayWord,
  heroImageUrl,
}: SalonHeroProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const wordRef = useRef<HTMLDivElement | null>(null);
  const objectRef = useRef<HTMLDivElement | null>(null);

  const isLight = themePreset === "LIGHT_EDITORIAL";
  const monumentWord = extractMonumentWord(name, heroDisplayWord);
  const objectSrc =
    heroImageUrl ||
    (slug === "salon-aura" ? "/images/styleskill-salon-hero.png" : null);
  const isDarkCutout =
    objectSrc === "/images/styleskill-salon-hero.png" ||
    objectSrc === "/images/aura-hero-object.png";

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let currentScroll = 0;
    let rafId = 0;

    function onPointerMove(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      targetX = nx * 16;
      targetY = ny * 10;
    }

    function animate() {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      const sy = Math.min(window.scrollY, window.innerHeight);
      currentScroll += (sy - currentScroll) * 0.12;

      if (wordRef.current) {
        wordRef.current.style.transform = `translate3d(${(-currentX * 0.45).toFixed(2)}px, ${(
          currentScroll * 0.14 -
          currentY * 0.35
        ).toFixed(2)}px, 0)`;
      }
      if (objectRef.current) {
        objectRef.current.style.transform = `translate3d(${currentX.toFixed(2)}px, ${(
          -currentScroll * 0.12 +
          currentY
        ).toFixed(2)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(animate);
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="inicio"
      ref={stageRef}
      className={`relative flex min-h-[100dvh] flex-col justify-between overflow-hidden pt-20 ${
        isLight ? "bg-[#F7F5F2] text-[#171614]" : "bg-[#09090B] text-[#F6F4F0]"
      }`}
    >
      {/* Halo ambiental sutil en los colores del salon */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl ${
          isLight ? "opacity-20" : "opacity-30"
        }`}
        style={{
          background: `radial-gradient(circle, ${accentColor} 0%, ${secondaryColor}44 45%, transparent 75%)`,
        }}
      />

      {/* Relieve topografico ondulado sutil */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
      >
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const yOffset = 140 + i * 95;
          return (
            <path
              key={i}
              d={`M -120 ${yOffset} C 280 ${yOffset - 90}, 620 ${yOffset + 110}, 980 ${
                yOffset - 40
              } C 1220 ${yOffset - 130}, 1420 ${yOffset + 40}, 1580 ${yOffset - 20}`}
              fill="none"
              stroke={isLight ? "rgba(23,22,20,0.12)" : "rgba(255,255,255,0.12)"}
              strokeWidth="1.2"
            />
          );
        })}
      </svg>

      {/* Escenario central con tipografia monumental del salon */}
      <div className="relative mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-8 sm:px-8">
        <div
          ref={wordRef}
          className="pointer-events-none relative z-10 flex w-full select-none items-center justify-center text-center will-change-transform"
        >
          <span
            className={`font-display text-[clamp(4.4rem,20vw,17rem)] font-extrabold leading-[0.84] tracking-[0.04em] ${
              isLight ? "text-[#171614]/15" : "text-[#F6F4F0]/18"
            }`}
          >
            {monumentWord}
          </span>
          <span
            aria-hidden="true"
            className={`absolute inset-x-[2%] top-[53%] h-[6px] -rotate-[5deg] sm:h-[10px] ${
              isLight ? "bg-[#F7F5F2]" : "bg-[#09090B]"
            }`}
          />
        </div>

        {objectSrc ? (
          <div
            ref={objectRef}
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-6 will-change-transform"
          >
            {!isLight && objectSrc === "/images/styleskill-salon-hero.png" ? (
              <img
                src={objectSrc}
                alt={name}
                style={{
                  maskImage: "radial-gradient(closest-side, black 64%, transparent 96%)",
                  WebkitMaskImage:
                    "radial-gradient(closest-side, black 64%, transparent 96%)",
                }}
                className="max-h-[42dvh] w-auto max-w-[82vw] object-contain mix-blend-lighten sm:max-h-[54dvh] sm:max-w-[540px]"
              />
            ) : isDarkCutout ? (
              <div
                className={`overflow-hidden rounded-2xl border p-1.5 shadow-2xl ${
                  isLight ? "border-[#E5E2DC] bg-white" : "border-white/15 bg-[#121216]"
                }`}
              >
                <img
                  src={objectSrc}
                  alt={name}
                  className="aspect-[4/3] max-h-[38dvh] w-auto max-w-[76vw] rounded-xl object-cover sm:max-h-[46dvh] sm:max-w-[460px]"
                />
              </div>
            ) : (
              <div
                className={`overflow-hidden rounded-2xl border p-1.5 shadow-2xl ${
                  isLight ? "border-[#E5E2DC] bg-white" : "border-white/15 bg-[#121216]"
                }`}
              >
                <img
                  src={objectSrc}
                  alt={name}
                  className="aspect-[4/3] max-h-[38dvh] w-auto max-w-[76vw] rounded-xl object-cover sm:max-h-[46dvh] sm:max-w-[460px]"
                />
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Franja inferior limpia del Hero */}
      <div
        className={`relative z-30 border-t backdrop-blur-md ${
          isLight
            ? "border-[#E5E2DC] bg-[#F7F5F2]/92"
            : "border-white/10 bg-[#09090B]/88"
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:py-6">
          <div className="max-w-xl">
            <h1
              className={`font-display text-3xl font-bold leading-tight tracking-[-0.02em] sm:text-4xl ${
                isLight ? "text-[#171614]" : "text-[#F6F4F0]"
              }`}
            >
              {name}
            </h1>
            <p className={`mt-1 text-[15px] ${isLight ? "text-[#57544E]" : "text-[#A8A29E]"}`}>
              {tagline}
            </p>
            <div
              className={`mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] ${
                isLight ? "text-[#57544E]" : "text-[#A8A29E]"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" style={{ color: secondaryColor }} />
                {address}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Phone className="h-3.5 w-3.5" style={{ color: secondaryColor }} />
                {phone}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#reservar"
              style={{ backgroundColor: accentColor }}
              className="inline-flex items-center gap-2 rounded-md px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Reservar cita
              <ArrowDownRight className="h-4 w-4" />
            </a>
            <a
              href="#ritual"
              className={`inline-flex items-center rounded-md border px-5 py-3 text-sm font-medium transition-colors ${
                isLight
                  ? "border-[#E5E2DC] bg-white text-[#171614] hover:border-[#171614]"
                  : "border-white/20 bg-[#121216] text-[#F6F4F0] hover:border-[#D8B27A]"
              }`}
            >
              Ver el ritual
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
