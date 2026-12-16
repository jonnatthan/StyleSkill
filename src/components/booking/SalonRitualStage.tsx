"use client";

import { useEffect, useRef, useState } from "react";

interface RitualLayer {
  id: string;
  title: string;
  subtitle: string;
  detail: string;
  metric: string;
}

const SALON_LAYERS: RitualLayer[] = [
  {
    id: "diagnostico",
    title: "Diagnóstico",
    subtitle: "Escucha y valoración previa",
    detail:
      "Revisamos la salud de tu cabello, tono natural o uñas antes de comenzar para elegir la fórmula justa.",
    metric: "10 min iniciales",
  },
  {
    id: "preparacion",
    title: "Preparación",
    subtitle: "Protección y limpieza suave",
    detail:
      "Lavado nutritivo, protectores térmicos y preparación de cutícula con productos seleccionados.",
    metric: "Cuidado activo",
  },
  {
    id: "tecnica",
    title: "Técnica",
    subtitle: "Ejecución precisa sin afanes",
    detail:
      "Trabajamos cada cita con bloques de tiempo exclusivos para que el resultado quede parejo y duradero.",
    metric: "Tiempo reservado",
  },
  {
    id: "acabado",
    title: "Acabado",
    subtitle: "Sellado y guía en casa",
    detail:
      "Brushing o sellado final y recomendaciones sencillas para conservar el color, brillo y forma por semanas.",
    metric: "Seguimiento",
  },
];

export function SalonRitualStage({
  accentColor,
  secondaryColor = "#D8B27A",
  themePreset = "DARK_LUXURY",
}: {
  accentColor: string;
  secondaryColor?: string;
  themePreset?: string;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const layerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileSelected, setMobileSelected] = useState(0);
  const isLight = themePreset === "LIGHT_EDITORIAL";

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let currentProgress = 0;

    function updateDesktopLayers() {
      if (trackRef.current && window.innerWidth >= 768) {
        const rect = trackRef.current.getBoundingClientRect();
        const scrollable = Math.max(1, trackRef.current.offsetHeight - window.innerHeight);
        const raw = Math.max(0, Math.min(1, -rect.top / scrollable));
        currentProgress = reduced ? raw : currentProgress + (raw - currentProgress) * 0.12;

        const spread = currentProgress;
        const idx = Math.min(3, Math.floor(currentProgress * 3.99));
        setActiveIndex((prev) => (prev !== idx ? idx : prev));

        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${Math.max(0.12, currentProgress)})`;
        }

        const baseOffsets = [-1.5, -0.5, 0.5, 1.5];
        layerRefs.current.forEach((el, i) => {
          if (!el) return;
          const compactY = baseOffsets[i] * 14;
          const explodedY = baseOffsets[i] * 102;
          const y = compactY + (explodedY - compactY) * spread;
          const isFocus = i === idx;
          const scale = isFocus ? 1.03 : 0.98 + spread * 0.01;
          const zTilt = (i - 1.5) * (1 - spread) * 0.6;
          el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(
            3
          )}) rotate(${zTilt.toFixed(2)}deg)`;
        });
      }
      rafId = window.requestAnimationFrame(updateDesktopLayers);
    }

    rafId = window.requestAnimationFrame(updateDesktopLayers);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  function jumpToLayer(index: number) {
    setMobileSelected(index);
    if (!trackRef.current || window.innerWidth < 768) return;
    const top = trackRef.current.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, trackRef.current.offsetHeight - window.innerHeight);
    const target = top + (scrollable * index) / 3.2;
    window.scrollTo({ top: target, behavior: "smooth" });
  }

  const activeLayer = SALON_LAYERS[activeIndex] ?? SALON_LAYERS[0];

  return (
    <section
      id="ritual"
      className={`relative border-t ${
        isLight
          ? "border-[#E5E2DC] bg-[#F2EFEA] text-[#171614]"
          : "border-white/10 bg-[#0B0B0E] text-[#F6F4F0]"
      }`}
    >
      {/* Desktop */}
      <div ref={trackRef} className="hidden md:block md:h-[220vh]">
        <div className="sticky top-0 flex h-[100dvh] items-center overflow-hidden">
          <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-8 lg:grid-cols-12">
            <div className="relative flex h-[440px] items-center justify-center lg:col-span-6">
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute h-96 w-96 rounded-full blur-3xl ${
                  isLight ? "opacity-20" : "opacity-40"
                }`}
                style={{
                  background: `radial-gradient(circle, ${accentColor} 0%, ${secondaryColor}33 50%, transparent 72%)`,
                }}
              />

              <div className="relative flex w-full max-w-md flex-col items-center justify-center">
                {SALON_LAYERS.map((layer, i) => {
                  const isFocus = activeIndex === i;
                  return (
                    <div
                      key={layer.id}
                      ref={(el) => {
                        layerRefs.current[i] = el;
                      }}
                      onClick={() => jumpToLayer(i)}
                      style={{
                        borderColor: isFocus
                          ? accentColor
                          : isLight
                          ? "#E5E2DC"
                          : "rgba(255,255,255,0.14)",
                        backgroundColor: isLight
                          ? isFocus
                            ? "#FFFFFF"
                            : "rgba(255,255,255,0.92)"
                          : isFocus
                          ? "rgba(24, 24, 30, 0.96)"
                          : "rgba(16, 16, 20, 0.88)",
                        zIndex: 4 - i,
                      }}
                      className="absolute flex w-full cursor-pointer items-center justify-between rounded-xl border px-6 py-4 shadow-2xl transition-colors duration-300 will-change-transform"
                    >
                      <div>
                        <div className="text-base font-semibold">{layer.title}</div>
                        <div className={`text-sm ${isLight ? "text-[#57544E]" : "text-[#A8A29E]"}`}>
                          {layer.subtitle}
                        </div>
                      </div>
                      <span
                        className="text-sm font-medium tabular-nums"
                        style={{
                          color: isFocus
                            ? isLight
                              ? accentColor
                              : secondaryColor
                            : isLight
                            ? "#78716C"
                            : "rgba(255,255,255,0.5)",
                        }}
                      >
                        {layer.metric}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div
                className={`h-[2px] w-full overflow-hidden ${
                  isLight ? "bg-[#E5E2DC]" : "bg-white/10"
                }`}
              >
                <div
                  ref={progressBarRef}
                  style={{
                    backgroundColor: isLight ? accentColor : secondaryColor,
                    transformOrigin: "left",
                  }}
                  className="h-full w-full will-change-transform"
                />
              </div>

              <h2 className="mt-6 font-display text-4xl font-bold tracking-[-0.02em] lg:text-5xl">
                Anatomía de tu visita
              </h2>
              <p
                className={`mt-3 max-w-lg text-[15px] leading-relaxed ${
                  isLight ? "text-[#57544E]" : "text-[#A8A29E]"
                }`}
              >
                {activeLayer.detail}
              </p>

              <div
                className={`mt-6 grid grid-cols-2 gap-4 border-t pt-5 text-sm ${
                  isLight ? "border-[#E5E2DC]" : "border-white/10"
                }`}
              >
                <div>
                  <div className={isLight ? "text-[#57544E]" : "text-[#A8A29E]"}>
                    Estructura
                  </div>
                  <div className="mt-1 font-semibold">4 etapas continuas</div>
                </div>
                <div>
                  <div className={isLight ? "text-[#57544E]" : "text-[#A8A29E]"}>
                    Atención
                  </div>
                  <div className="mt-1 font-semibold">Bloques sin esperas</div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {SALON_LAYERS.map((layer, idx) => {
                  const selected = activeIndex === idx;
                  const activeHighlight = isLight ? accentColor : secondaryColor;
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      onClick={() => jumpToLayer(idx)}
                      style={
                        selected
                          ? {
                              borderColor: activeHighlight,
                              backgroundColor: `${activeHighlight}1F`,
                            }
                          : undefined
                      }
                      className={`rounded-md border px-4 py-3 text-left transition-colors ${
                        selected
                          ? ""
                          : isLight
                          ? "border-[#E5E2DC] bg-white text-[#57544E] hover:border-[#171614]"
                          : "border-white/15 bg-[#121216] text-[#A8A29E] hover:border-white/35 hover:text-[#F6F4F0]"
                      }`}
                    >
                      <div className="text-sm font-medium">{layer.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Movil */}
      <div className="px-4 py-14 md:hidden">
        <div className="mx-auto max-w-lg">
          <h2 className="font-display text-3xl font-bold tracking-[-0.02em]">
            Anatomía de tu visita
          </h2>
          <p className={`mt-2 text-[15px] ${isLight ? "text-[#57544E]" : "text-[#A8A29E]"}`}>
            Toca cada etapa para ver cómo preparamos tu cita de principio a fin.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-2.5">
            {SALON_LAYERS.map((layer, idx) => {
              const active = mobileSelected === idx;
              const activeHighlight = isLight ? accentColor : secondaryColor;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setMobileSelected(idx)}
                  style={
                    active
                      ? {
                          borderColor: activeHighlight,
                          backgroundColor: `${activeHighlight}1F`,
                        }
                      : undefined
                  }
                  className={`rounded-md border px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    active
                      ? ""
                      : isLight
                      ? "border-[#E5E2DC] bg-white text-[#57544E]"
                      : "border-white/15 bg-[#121216] text-[#A8A29E]"
                  }`}
                >
                  {layer.title}
                </button>
              );
            })}
          </div>

          <div
            className={`mt-4 rounded-xl border p-5 ${
              isLight ? "border-[#E5E2DC] bg-white" : "border-white/15 bg-[#121216]"
            }`}
            style={{ borderLeftWidth: "3px", borderLeftColor: accentColor }}
          >
            <div className="text-base font-semibold">
              {SALON_LAYERS[mobileSelected].subtitle}
            </div>
            <p className={`mt-1.5 text-sm leading-relaxed ${isLight ? "text-[#57544E]" : "text-[#A8A29E]"}`}>
              {SALON_LAYERS[mobileSelected].detail}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
