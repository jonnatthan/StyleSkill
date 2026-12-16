"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface SalonNavbarProps {
  businessName: string;
  logoUrl?: string | null;
  accentColor: string;
  themePreset?: string;
  onOpenMyAppointments?: () => void;
}

export function SalonNavbar({
  businessName,
  logoUrl,
  accentColor,
  themePreset = "DARK_LUXURY",
  onOpenMyAppointments,
}: SalonNavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const isLight = themePreset === "LIGHT_EDITORIAL";

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 32);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const headerClass = isLight
    ? scrolled
      ? "border-[#E5E2DC] bg-[#F7F5F2]/94 text-[#171614] backdrop-blur-md"
      : "border-transparent bg-[#F7F5F2]/80 text-[#171614] backdrop-blur-sm"
    : scrolled
    ? "border-white/10 bg-[#09090B]/92 text-[#F6F4F0] backdrop-blur-md"
    : "border-transparent bg-[#09090B]/60 text-[#F6F4F0] backdrop-blur-sm";

  const linkClass = isLight
    ? "text-[#57544E] transition-colors hover:text-[#171614]"
    : "text-[#A8A29E] transition-colors hover:text-[#F6F4F0]";

  return (
    <header className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300 ${headerClass}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
        <a
          href="#inicio"
          className="flex min-w-0 items-center gap-2.5 font-display text-xl font-bold tracking-[-0.02em] sm:text-2xl"
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={businessName}
              className={`h-8 w-8 shrink-0 rounded-md object-cover border ${
                isLight ? "border-[#E5E2DC]" : "border-white/15"
              }`}
            />
          ) : null}
          <span className="truncate">{businessName}</span>
        </a>

        <nav className="flex shrink-0 items-center gap-4 text-sm sm:gap-7 sm:text-[15px]">
          <a href="#campana" className={`hidden md:inline ${linkClass}`}>
            Experiencia
          </a>
          <a href="#ritual" className={`hidden md:inline ${linkClass}`}>
            Ritual
          </a>
          {onOpenMyAppointments ? (
            <button
              type="button"
              onClick={onOpenMyAppointments}
              className={`whitespace-nowrap ${linkClass}`}
            >
              Mis citas
            </button>
          ) : (
            <Link href="/seguir" className={`whitespace-nowrap ${linkClass}`}>
              Mis citas
            </Link>
          )}
          <a
            href="#reservar"
            style={{ backgroundColor: accentColor, color: "#FFFFFF" }}
            className="whitespace-nowrap rounded-md px-4 py-1.5 text-sm font-medium transition-opacity hover:opacity-90"
          >
            Reservar
          </a>
        </nav>
      </div>
    </header>
  );
}
