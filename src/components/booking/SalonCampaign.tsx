"use client";

import { useEffect, useRef } from "react";

interface SalonCampaignProps {
  slug: string;
  category: string;
  description: string;
  accentColor: string;
  secondaryColor?: string;
  campaignTitle?: string | null;
}

export function SalonCampaign({
  slug,
  category,
  description,
  accentColor,
  secondaryColor = "#D8B27A",
  campaignTitle,
}: SalonCampaignProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);

  const isBeauty =
    slug === "salon-aura" ||
    category.toLowerCase().includes("belleza") ||
    category.toLowerCase().includes("spa");

  let lineOne = isBeauty ? "REALZA" : "CUIDA";
  let lineTwo = isBeauty ? "TU RITMO" : "TU TIEMPO";

  if (campaignTitle && campaignTitle.trim()) {
    const words = campaignTitle.trim().toUpperCase().split(/\s+/);
    if (words.length >= 2) {
      const mid = Math.ceil(words.length / 2);
      lineOne = words.slice(0, mid).join(" ");
      lineTwo = words.slice(mid).join(" ");
    } else {
      lineOne = words[0];
      lineTwo = "";
    }
  }

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let rafId = 0;
    let currentY = 0;
    let currentScale = 1.06;

    function loop() {
      if (sectionRef.current && mediaRef.current) {
        const rect = sectionRef.current.getBoundingClientRect();
        const vh = window.innerHeight || 900;
        const progress = Math.max(-1, Math.min(1, (vh - rect.top) / (vh + rect.height)));
        const targetY = (progress - 0.5) * -42;
        const targetScale = 1.08 - Math.abs(progress - 0.5) * 0.06;

        currentY += (targetY - currentY) * 0.1;
        currentScale += (targetScale - currentScale) * 0.1;

        mediaRef.current.style.transform = `translate3d(0, ${currentY.toFixed(
          2
        )}px, 0) scale(${currentScale.toFixed(4)})`;
      }
      rafId = window.requestAnimationFrame(loop);
    }

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <section
      id="campana"
      ref={sectionRef}
      className="relative flex min-h-[82dvh] items-center overflow-hidden border-t border-white/10 bg-[#0D0D0E] text-[#F6F4F0]"
    >
      <div
        ref={mediaRef}
        className="pointer-events-none absolute inset-0 will-change-transform"
      >
        <img
          src={
            slug === "salon-aura"
              ? "/images/aura-campaign.png"
              : "/images/styleskill-showcase.png"
          }
          alt={category}
          className="h-full w-full object-cover object-center opacity-90"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/75 to-transparent"
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-20 sm:px-8">
        <div className="max-w-xl">
          <div className="relative inline-block">
            <h2 className="font-display text-[clamp(3.2rem,8.5vw,6rem)] font-bold leading-[0.88] tracking-[-0.03em] text-[#F6F4F0]">
              <span className="block">{lineOne}</span>
              {lineTwo ? <span className="block">{lineTwo}</span> : null}
            </h2>
            <span
              aria-hidden="true"
              style={{ backgroundColor: accentColor }}
              className="pointer-events-none absolute inset-x-[-4%] top-[48%] h-[2px] -rotate-[6deg] opacity-90"
            />
          </div>

          <span
            aria-hidden="true"
            style={{ backgroundColor: secondaryColor }}
            className="mt-5 block h-[3px] w-16"
          />

          <p className="mt-6 max-w-md text-base leading-relaxed text-[#D4CFC9]">
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}
