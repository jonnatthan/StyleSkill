"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CalendarDays,
  Clock,
  CreditCard,
  Crown,
  ExternalLink,
  LayoutDashboard,
  Lock,
  Scissors,
  Settings,
  ShieldAlert,
  UserCheck,
  Users,
} from "lucide-react";
import { AdminLiveNotifier } from "./AdminLiveNotifier";
import type { EvaluatedSubscription } from "@/lib/subscription";

interface AdminShellProps {
  business: {
    name: string;
    slug: string;
    category: string;
    accentColor: string;
    secondaryColor?: string;
    logoUrl?: string | null;
  };
  adminName: string;
  subscription: EvaluatedSubscription;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Inicio", icon: LayoutDashboard },
  { href: "/admin/citas", label: "Citas", icon: CalendarDays },
  { href: "/admin/servicios", label: "Servicios", icon: Scissors },
  { href: "/admin/especialistas", label: "Equipo", icon: UserCheck },
  { href: "/admin/horarios", label: "Horarios", icon: Clock },
  { href: "/admin/clientes", label: "Clientas", icon: Users },
  { href: "/admin/configuracion", label: "Mi Salón y QR", icon: Settings },
  { href: "/admin/suscripcion", label: "Suscripción", icon: CreditCard },
];

export function AdminShell({
  business,
  adminName,
  subscription,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [pendingCount, setPendingCount] = useState(0);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const showPaywall = !subscription.isAccessAllowed && pathname !== "/admin/suscripcion";

  const badgeTone = subscription.isLifetimeFree
    ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
    : !subscription.isAccessAllowed
    ? "border-rose-400/30 bg-rose-500/15 text-rose-200"
    : subscription.effectiveStatus === "TRIAL"
    ? "border-[#D8B27A]/40 bg-[#D8B27A]/15 text-[#D8B27A]"
    : "border-emerald-400/30 bg-emerald-500/15 text-emerald-200";

  return (
    <div className="min-h-dvh bg-[#09090B] text-[#F6F4F0] md:flex">
      <AdminLiveNotifier
        businessName={business.name}
        onPendingCountChange={setPendingCount}
      />

      {/* Sidebar escritorio y tablet */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-white/10 bg-[#0C0C0F] p-5 md:flex lg:w-64">
        <div>
          <div className="flex items-start justify-between gap-2 px-1">
            <div className="flex min-w-0 items-center gap-2.5">
              {business.logoUrl ? (
                <img
                  src={business.logoUrl}
                  alt={business.name}
                  className="h-9 w-9 shrink-0 rounded-lg border border-white/15 object-cover"
                />
              ) : null}
              <div className="min-w-0">
                <Link
                  href="/admin"
                  className="block truncate font-display text-xl font-bold tracking-[-0.02em] text-[#F6F4F0]"
                >
                  {business.name}
                </Link>
                <p className="mt-0.5 truncate text-xs text-[#A8A29E]">{adminName}</p>
              </div>
            </div>
            <Link
              href="/admin"
              title="Solicitudes pendientes"
              className="relative shrink-0 rounded-lg border border-white/10 bg-[#18181E] p-2 text-[#F6F4F0] hover:border-[#D8B27A]"
            >
              <Bell className="h-4 w-4" />
              {pendingCount > 0 ? (
                <span
                  style={{ backgroundColor: business.accentColor }}
                  className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold text-white tabular-nums"
                >
                  {pendingCount}
                </span>
              ) : null}
            </Link>
          </div>

          <Link
            href="/admin/suscripcion"
            className={`mt-4 flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold ${badgeTone}`}
          >
            <span className="flex items-center gap-1.5">
              {subscription.isLifetimeFree ? (
                <Crown className="h-3.5 w-3.5" />
              ) : (
                <CreditCard className="h-3.5 w-3.5" />
              )}
              <span>{subscription.label}</span>
            </span>
          </Link>

          <nav className="mt-5 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={
                    active
                      ? { backgroundColor: business.accentColor, color: "#FFFFFF" }
                      : undefined
                  }
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors ${
                    active
                      ? ""
                      : "text-[#A8A29E] hover:bg-white/5 hover:text-[#F6F4F0]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.href === "/admin" && pendingCount > 0 && !active ? (
                    <span className="text-xs font-semibold text-[#D8B27A] tabular-nums">
                      {pendingCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-white/10 pt-4">
          <Link
            href={`/b/${business.slug}`}
            target="_blank"
            className="flex items-center justify-between rounded-xl border border-white/10 bg-[#121216] px-3 py-2 text-sm font-medium text-[#F6F4F0] transition-colors hover:border-[#D8B27A]"
          >
            <span>Carta QR pública</span>
            <ExternalLink className="h-4 w-4 text-[#D8B27A]" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#A8A29E] transition-colors hover:bg-white/5 hover:text-[#F6F4F0]"
          >
            <Lock className="h-4 w-4" />
            <span>Bloquear sesión</span>
          </button>
        </div>
      </aside>

      {/* Cabecera movil */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden pb-20 md:pb-0">
        <header className="flex items-center justify-between border-b border-white/10 bg-[#0C0C0F] px-4 py-3 md:hidden">
          <Link
            href="/admin"
            className="flex min-w-0 items-center gap-2 font-display text-xl font-bold tracking-[-0.02em] text-[#F6F4F0]"
          >
            {business.logoUrl ? (
              <img
                src={business.logoUrl}
                alt={business.name}
                className="h-7 w-7 shrink-0 rounded-md border border-white/15 object-cover"
              />
            ) : null}
            <span className="truncate">{business.name}</span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/admin"
              aria-label="Solicitudes pendientes"
              className="relative rounded-lg border border-white/10 bg-[#18181E] p-1.5 text-[#F6F4F0]"
            >
              <Bell className="h-4 w-4" />
              {pendingCount > 0 ? (
                <span
                  style={{ backgroundColor: business.accentColor }}
                  className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white tabular-nums"
                >
                  {pendingCount}
                </span>
              ) : null}
            </Link>
            <Link
              href={`/b/${business.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#121216] px-2.5 py-1 text-xs font-medium text-[#F6F4F0]"
            >
              <span>Carta QR</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Bloquear sesión"
              className="rounded-lg p-1.5 text-[#A8A29E] hover:bg-white/5"
            >
              <Lock className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {showPaywall ? (
            <div className="mx-auto max-w-2xl rounded-2xl border border-rose-400/30 bg-[#121216] p-7 sm:p-10">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h1 className="mt-5 font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0]">
                {subscription.effectiveStatus === "SUSPENDED"
                  ? "Licencia pausada temporalmente"
                  : "Tu prueba de 14 días o mensualidad venció"}
              </h1>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#A8A29E]">
                Para seguir aceptando reservas desde tu Carta QR y gestionar la agenda de{" "}
                <span className="font-semibold text-[#F6F4F0]">{business.name}</span>, activa tu mensualidad. Tus servicios, clientas e historial siguen guardados intactos.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/admin/suscripcion"
                  className="inline-flex items-center gap-2 rounded-md bg-[#D8B27A] px-6 py-3 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90"
                >
                  <CreditCard className="h-4 w-4" />
                  Ir a renovar suscripción
                </Link>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Navegacion inferior movil (5 botones limpios sin desbordamiento) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/10 bg-[#0C0C0F]/95 px-1 py-1.5 backdrop-blur-md md:hidden">
        {[
          { href: "/admin", label: "Inicio", icon: LayoutDashboard },
          { href: "/admin/citas", label: "Citas", icon: CalendarDays },
          { href: "/admin/servicios", label: "Servicios", icon: Scissors },
          { href: "/admin/configuracion", label: "Mi Salón", icon: Settings },
          { href: "/admin/suscripcion", label: "Plan", icon: CreditCard },
        ].map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-[11px] font-medium ${
                active ? "text-[#D8B27A]" : "text-[#A8A29E]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.label}</span>
              {item.href === "/admin" && pendingCount > 0 ? (
                <span
                  style={{ backgroundColor: business.accentColor }}
                  className="absolute top-0.5 right-3 h-2 w-2 rounded-full"
                />
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
