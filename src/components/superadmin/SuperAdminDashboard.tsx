"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CreditCard,
  Crown,
  ExternalLink,
  LogOut,
  MessageCircle,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  RefreshCw,
  Settings,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { BUSINESS_TEMPLATES } from "@/lib/templates";
import { formatDateMedium } from "@/lib/formatting";
import type { EvaluatedSubscription } from "@/lib/subscription";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface SuperBusinessRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  accentColor: string;
  secondaryColor: string;
  themePreset: string;
  heroDisplayWord: string | null;
  licenseCode: string;
  isActive: boolean;
  isLifetimeFree: boolean;
  monthlyPrice: number;
  billingCurrency: string;
  subscription: EvaluatedSubscription;
  admins: Array<{
    id: string;
    name: string;
    email: string;
    phone: string | null;
  }>;
  _count: {
    services: number;
    appointments: number;
    specialists: number;
  };
}

interface SalonRequestRow {
  id: string;
  salonName: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  category: string;
  cityAddress: string;
  notes: string;
  status: string;
  createdBusinessId: string | null;
  createdAt: string;
}

interface PaymentRow {
  id: string;
  amount: number;
  currency: string;
  months: number;
  provider: string;
  status: string;
  reference: string;
  payerNote: string | null;
  createdAt: string;
  business: {
    id: string;
    name: string;
    slug: string;
  };
}

interface PlatformSettingsData {
  platformName: string;
  ownerWhatsapp: string;
  defaultMonthlyPrice: number;
  defaultCurrency: string;
  trialDays: number;
  nequiNumber: string;
  daviplataNumber: string;
  bankDetails: string;
  paymentInstructions: string;
}

interface OverviewPayload {
  kpis: {
    totalSalons: number;
    lifetimeSalons: number;
    trialSalons: number;
    activePaidSalons: number;
    blockedSalons: number;
    pendingRequests: number;
    pendingPayments: number;
    totalCollected: number;
  };
  businesses: SuperBusinessRow[];
  salonRequests: SalonRequestRow[];
  payments: PaymentRow[];
  platformSettings: PlatformSettingsData;
  gatewayCapabilities: {
    wompiEnabled: boolean;
    stripeEnabled: boolean;
    wompiEnv: string;
  };
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 45);
}

export function SuperAdminDashboard({ ownerEmail }: { ownerEmail: string }) {
  const router = useRouter();
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"SALONS" | "REQUESTS" | "PAYMENTS" | "BILLING">("SALONS");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create Salon Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createRequestId, setCreateRequestId] = useState<string | undefined>(undefined);
  const [cName, setCName] = useState("");
  const [cSlug, setCSlug] = useState("");
  const [cCategory, setCCategory] = useState(BUSINESS_TEMPLATES[0].label);
  const [cTagline, setCTagline] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cWhatsapp, setCWhatsapp] = useState("");
  const [cAddress, setCAddress] = useState("");
  const [cAccent, setCAccent] = useState("#B83B6E");
  const [cSecondary, setCSecondary] = useState("#D8B27A");
  const [cTheme, setCTheme] = useState<"DARK_LUXURY" | "LIGHT_EDITORIAL">("DARK_LUXURY");
  const [cHeroWord, setCHeroWord] = useState("");
  const [cAdminName, setCAdminName] = useState("");
  const [cAdminEmail, setCAdminEmail] = useState("");
  const [cAdminPhone, setCAdminPhone] = useState("");
  const [cAdminPassword, setCAdminPassword] = useState("salon2026");
  const [cPlanMode, setCPlanMode] = useState<"TRIAL_14" | "ACTIVE_30" | "LIFETIME_FREE">("TRIAL_14");
  const [cMonthlyPrice, setCMonthlyPrice] = useState("49000");
  const [creating, setCreating] = useState(false);

  // Edit Salon Modal
  const [editTarget, setEditTarget] = useState<SuperBusinessRow | null>(null);
  const [eName, setEName] = useState("");
  const [eSlug, setESlug] = useState("");
  const [eAccent, setEAccent] = useState("#B83B6E");
  const [eSecondary, setESecondary] = useState("#D8B27A");
  const [eTheme, setETheme] = useState<"DARK_LUXURY" | "LIGHT_EDITORIAL">("DARK_LUXURY");
  const [eHeroWord, setEHeroWord] = useState("");
  const [eMonthlyPrice, setEMonthlyPrice] = useState("49000");
  const [eLifetime, setELifetime] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // Billing platform form
  const [billingForm, setBillingForm] = useState<PlatformSettingsData | null>(null);
  const [savingBilling, setSavingBilling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/superadmin/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/superadmin/login");
        return;
      }
      if (res.ok) {
        const json: OverviewPayload = await res.json();
        setData(json);
        setBillingForm(json.platformSettings);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  function openNewSalonModal(prefillReq?: SalonRequestRow) {
    setError(null);
    if (prefillReq) {
      setCreateRequestId(prefillReq.id);
      setCName(prefillReq.salonName);
      setCSlug(slugify(prefillReq.salonName));
      setCCategory(prefillReq.category || BUSINESS_TEMPLATES[0].label);
      setCPhone(prefillReq.ownerPhone);
      setCWhatsapp(prefillReq.ownerPhone);
      setCAddress(prefillReq.cityAddress || "Por definir");
      setCAdminName(prefillReq.ownerName);
      setCAdminEmail(prefillReq.ownerEmail);
      setCAdminPhone(prefillReq.ownerPhone);
      setCAdminPassword("salon2026");
      setCPlanMode("TRIAL_14");
      setCHeroWord(prefillReq.salonName.split(/\s+/)[0]?.toUpperCase() || "");
    } else {
      setCreateRequestId(undefined);
      setCName("");
      setCSlug("");
      setCCategory(BUSINESS_TEMPLATES[0].label);
      setCTagline("");
      setCPhone("");
      setCWhatsapp("");
      setCAddress("");
      setCAccent("#B83B6E");
      setCSecondary("#D8B27A");
      setCTheme("DARK_LUXURY");
      setCHeroWord("");
      setCAdminName("");
      setCAdminEmail("");
      setCAdminPhone("");
      setCAdminPassword("salon2026");
      setCPlanMode("TRIAL_14");
    }
    setCMonthlyPrice(String(data?.platformSettings.defaultMonthlyPrice ?? 49000));
    setShowCreateModal(true);
  }

  function openEditModal(biz: SuperBusinessRow) {
    setEditTarget(biz);
    setEName(biz.name);
    setESlug(biz.slug);
    setEAccent(biz.accentColor);
    setESecondary(biz.secondaryColor || "#D8B27A");
    setETheme(
      biz.themePreset === "LIGHT_EDITORIAL" ? "LIGHT_EDITORIAL" : "DARK_LUXURY"
    );
    setEHeroWord(biz.heroDisplayWord || "");
    setEMonthlyPrice(String(biz.monthlyPrice));
    setELifetime(biz.isLifetimeFree);
  }

  async function handleCreateSalon(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/superadmin/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cName,
          slug: cSlug,
          category: cCategory,
          tagline: cTagline,
          phone: cPhone,
          whatsappNumber: cWhatsapp || cPhone,
          address: cAddress,
          accentColor: cAccent,
          secondaryColor: cSecondary,
          themePreset: cTheme,
          heroDisplayWord: cHeroWord,
          adminName: cAdminName,
          adminEmail: cAdminEmail,
          adminPhone: cAdminPhone || cPhone,
          adminPassword: cAdminPassword,
          planMode: cPlanMode,
          monthlyPrice: Number(cMonthlyPrice),
          requestId: createRequestId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "No se pudo crear el salón.");
        return;
      }
      setShowCreateModal(false);
      setNotice(`Salón ${json.business.name} configurado y activo.`);
      await load();
    } finally {
      setCreating(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    setError(null);
    try {
      const res = await fetch(`/api/superadmin/businesses/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: eName,
          slug: eSlug,
          accentColor: eAccent,
          secondaryColor: eSecondary,
          themePreset: eTheme,
          heroDisplayWord: eHeroWord || null,
          monthlyPrice: Number(eMonthlyPrice),
          isLifetimeFree: eLifetime,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "No se pudieron guardar los cambios.");
        return;
      }
      setEditTarget(null);
      setNotice(`Cambios guardados en ${json.business.name}.`);
      await load();
    } finally {
      setSavingEdit(false);
    }
  }

  async function quickBusinessAction(
    biz: SuperBusinessRow,
    payload: Record<string, unknown>,
    successMsg: string
  ) {
    setError(null);
    const res = await fetch(`/api/superadmin/businesses/${biz.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "No se pudo actualizar la licencia.");
      return;
    }
    setNotice(successMsg);
    await load();
  }

  async function deleteBusiness(biz: SuperBusinessRow) {
    setError(null);
    const res = await fetch(`/api/superadmin/businesses/${biz.id}`, {
      method: "DELETE",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "No se pudo eliminar el salón.");
      return;
    }
    setNotice(`Salón ${biz.name} eliminado.`);
    await load();
  }

  async function updateRequestStatus(id: string, status: "APPROVED" | "REJECTED") {
    await fetch(`/api/superadmin/requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  async function handlePaymentAction(id: string, action: "APPROVE" | "REJECT") {
    setError(null);
    const res = await fetch(`/api/superadmin/payments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error || "Error actualizando el pago.");
      return;
    }
    setNotice(
      action === "APPROVE"
        ? "Pago aprobado y licencia extendida automáticamente."
        : "Pago rechazado."
    );
    await load();
  }

  async function savePlatformSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!billingForm) return;
    setSavingBilling(true);
    setError(null);
    try {
      const res = await fetch("/api/superadmin/platform-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(billingForm),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j.error || "No se pudo guardar la configuración global.");
        return;
      }
      setNotice("Configuración global de cobros guardada.");
      await load();
    } finally {
      setSavingBilling(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/superadmin/auth/logout", { method: "POST" });
    router.push("/superadmin/login");
    router.refresh();
  }

  if (loading || !data) {
    return (
      <div className="min-h-dvh bg-[#09090B] p-8 text-sm text-[#A8A29E]">
        Cargando consola Super-Admin...
      </div>
    );
  }

  const { kpis, businesses, salonRequests, payments, gatewayCapabilities } = data;

  return (
    <div className="min-h-dvh bg-[#09090B] text-[#F6F4F0]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0C0C0F]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="font-display text-2xl font-bold tracking-[-0.03em] text-[#F6F4F0]"
            >
              Style<span className="text-[#D8B27A]">Skill</span>
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D8B27A]/35 bg-[#D8B27A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#D8B27A]">
              <Crown className="h-3 w-3" />
              Propietario
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-[#A8A29E] sm:inline">{ownerEmail}</span>
            <button
              type="button"
              onClick={() => openNewSalonModal()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#D8B27A] px-4 py-2 text-sm font-semibold text-[#09090B] hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Configurar nuevo salón
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#121216] px-3.5 py-2 text-sm text-[#A8A29E] hover:text-[#F6F4F0]"
            >
              <LogOut className="h-4 w-4" />
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-7 px-5 py-8 sm:px-8">
        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
            <div className="text-xs text-[#A8A29E]">Salones registrados</div>
            <div className="mt-1.5 text-3xl font-bold text-[#F6F4F0] tabular-nums">
              {kpis.totalSalons}
            </div>
            <div className="mt-1 text-xs text-emerald-300">
              {kpis.lifetimeSalons} vitalicio · {kpis.trialSalons} en prueba 14d
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
            <div className="text-xs text-[#A8A29E]">Activos pagos / Bloqueados</div>
            <div className="mt-1.5 text-3xl font-bold text-[#F6F4F0] tabular-nums">
              {kpis.activePaidSalons} /{" "}
              <span className="text-rose-300">{kpis.blockedSalons}</span>
            </div>
            <div className="mt-1 text-xs text-[#A8A29E]">Control en tiempo real</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
            <div className="text-xs text-[#A8A29E]">Solicitudes y pagos pendientes</div>
            <div className="mt-1.5 text-3xl font-bold text-[#D8B27A] tabular-nums">
              {kpis.pendingRequests + kpis.pendingPayments}
            </div>
            <div className="mt-1 text-xs text-[#A8A29E]">
              {kpis.pendingRequests} salones · {kpis.pendingPayments} comprobantes
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
            <div className="text-xs text-[#A8A29E]">Ingresos aprobados</div>
            <div className="mt-1.5 text-3xl font-bold text-emerald-300 tabular-nums">
              ${kpis.totalCollected.toLocaleString("es-CO")}
            </div>
            <div className="mt-1 text-xs text-[#A8A29E]">Total acumulado SaaS</div>
          </div>
        </div>

        {notice ? (
          <div className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {error ? (
          <div className="flex items-center justify-between rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Navegacion por pestañas */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          {[
            { id: "SALONS", label: `Salones y licencias (${businesses.length})`, icon: Store },
            {
              id: "REQUESTS",
              label: `Solicitudes de acceso (${kpis.pendingRequests})`,
              icon: Plus,
            },
            {
              id: "PAYMENTS",
              label: `Pagos y renovaciones (${kpis.pendingPayments})`,
              icon: CreditCard,
            },
            { id: "BILLING", label: "Configuración de cobros", icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "border-[#D8B27A] bg-[#D8B27A] text-[#09090B]"
                    : "border-white/10 bg-[#121216] text-[#A8A29E] hover:text-[#F6F4F0]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: SALONES Y LICENCIAS */}
        {tab === "SALONS" && (
          <div className="space-y-4">
            {businesses.map((biz) => {
              const sub = biz.subscription;
              const admin = biz.admins[0];
              const statusClass = sub.isLifetimeFree
                ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                : !sub.isAccessAllowed
                ? "border-rose-400/35 bg-rose-500/15 text-rose-200"
                : sub.effectiveStatus === "TRIAL"
                ? "border-[#D8B27A]/40 bg-[#D8B27A]/15 text-[#D8B27A]"
                : "border-emerald-400/35 bg-emerald-500/15 text-emerald-200";

              return (
                <div
                  key={biz.id}
                  className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className="h-3 w-3 rounded-sm"
                          style={{ backgroundColor: biz.accentColor }}
                        />
                        <h2 className="font-display text-xl font-bold text-[#F6F4F0]">
                          {biz.name}
                        </h2>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusClass}`}
                        >
                          {sub.isLifetimeFree ? <Crown className="h-3 w-3" /> : null}
                          {sub.label}
                        </span>
                        <span className="text-xs text-[#78716C] tabular-nums">
                          {biz.licenseCode}
                        </span>
                      </div>

                      <div className="text-sm text-[#A8A29E]">
                        Enlace público:{" "}
                        <Link
                          href={`/b/${biz.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 font-medium text-[#D8B27A] hover:underline"
                        >
                          /b/{biz.slug}
                          <ExternalLink className="h-3 w-3" />
                        </Link>{" "}
                        · Tema:{" "}
                        {biz.themePreset === "LIGHT_EDITORIAL"
                          ? "Marfil luminoso"
                          : "Oscuro editorial"}{" "}
                        · Tarifa:{" "}
                        <span className="font-semibold text-[#F6F4F0] tabular-nums">
                          {sub.isLifetimeFree
                            ? "$0 / mes (Madre)"
                            : `$${biz.monthlyPrice.toLocaleString("es-CO")} ${biz.billingCurrency}/mes`}
                        </span>
                      </div>

                      {admin ? (
                        <div className="text-xs text-[#78716C]">
                          Admin: {admin.name} ({admin.email}
                          {admin.phone ? ` · ${admin.phone}` : ""}) ·{" "}
                          {biz._count.services} servicios · {biz._count.appointments} citas
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!sub.isLifetimeFree ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              quickBusinessAction(
                                biz,
                                { extendMonths: 1 },
                                `+30 días activados para ${biz.name}.`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                          >
                            <Check className="h-3.5 w-3.5" />
                            +30 días
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              quickBusinessAction(
                                biz,
                                { resetTrial: true },
                                `Prueba de 14 días reiniciada para ${biz.name}.`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F6F4F0] hover:border-[#D8B27A]"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Dar 14d
                          </button>
                          {sub.effectiveStatus === "SUSPENDED" ? (
                            <button
                              type="button"
                              onClick={() =>
                                quickBusinessAction(
                                  biz,
                                  { subscriptionStatus: "ACTIVE", isActive: true },
                                  `${biz.name} reactivado.`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-emerald-400/35 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/15"
                            >
                              <PlayCircle className="h-3.5 w-3.5" />
                              Reactivar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                quickBusinessAction(
                                  biz,
                                  { subscriptionStatus: "SUSPENDED" },
                                  `${biz.name} suspendido temporalmente.`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/15"
                            >
                              <PauseCircle className="h-3.5 w-3.5" />
                              Suspender
                            </button>
                          )}
                        </>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => openEditModal(biz)}
                        className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#18181E] px-3 py-1.5 text-xs font-medium text-[#F6F4F0] hover:border-[#D8B27A]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar / Plan
                      </button>

                      {!biz.isLifetimeFree ? (
                        <button
                          type="button"
                          onClick={() => deleteBusiness(biz)}
                          aria-label={`Eliminar ${biz.name}`}
                          className="rounded-md border border-rose-400/35 p-1.5 text-rose-300 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: SOLICITUDES DE ACCESO */}
        {tab === "REQUESTS" && (
          <div className="space-y-4">
            {salonRequests.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#121216] p-8 text-center text-sm text-[#A8A29E]">
                Aún no hay solicitudes nuevas de salones.
              </div>
            ) : (
              salonRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#121216] p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display text-lg font-bold text-[#F6F4F0]">
                        {req.salonName}
                      </span>
                      <span className="text-xs text-[#D8B27A]">{req.category}</span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          req.status === "APPROVED"
                            ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                            : req.status === "REJECTED"
                            ? "border-rose-400/30 bg-rose-500/15 text-rose-200"
                            : "border-amber-400/30 bg-amber-500/15 text-amber-200"
                        }`}
                      >
                        {req.status === "APPROVED"
                          ? "Configurado"
                          : req.status === "REJECTED"
                          ? "Rechazada"
                          : "Pendiente"}
                      </span>
                    </div>
                    <div className="text-sm text-[#A8A29E]">
                      {req.ownerName} · {req.ownerEmail} · {req.ownerPhone}
                      {req.cityAddress ? ` · ${req.cityAddress}` : ""}
                    </div>
                    {req.notes ? (
                      <p className="text-xs text-[#78716C]">{req.notes}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={buildWhatsAppUrl(
                        req.ownerPhone,
                        `Hola ${req.ownerName}, soy el equipo de StyleSkill. Recibimos tu solicitud para ${req.salonName}.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                    {req.status === "PENDING" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openNewSalonModal(req)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#D8B27A] px-3.5 py-1.5 text-xs font-semibold text-[#09090B]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Configurar este salón
                        </button>
                        <button
                          type="button"
                          onClick={() => updateRequestStatus(req.id, "REJECTED")}
                          className="rounded-md border border-rose-400/35 px-3 py-1.5 text-xs text-rose-300"
                        >
                          Rechazar
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: PAGOS Y RENOVACIONES */}
        {tab === "PAYMENTS" && (
          <div className="space-y-4">
            {payments.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#121216] p-8 text-center text-sm text-[#A8A29E]">
                Aún no hay pagos reportados.
              </div>
            ) : (
              payments.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#121216] p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-semibold text-[#F6F4F0]">
                        {p.business.name}
                      </span>
                      <span className="text-sm font-bold text-[#D8B27A] tabular-nums">
                        ${p.amount.toLocaleString("es-CO")} {p.currency} ({p.months}{" "}
                        {p.months === 1 ? "mes" : "meses"})
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          p.status === "PAID"
                            ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                            : p.status === "REJECTED"
                            ? "border-rose-400/30 bg-rose-500/15 text-rose-200"
                            : "border-amber-400/30 bg-amber-500/15 text-amber-200"
                        }`}
                      >
                        {p.status === "PAID"
                          ? "Aprobado"
                          : p.status === "REJECTED"
                          ? "Rechazado"
                          : "Pendiente"}
                      </span>
                    </div>
                    <div className="text-xs text-[#A8A29E] tabular-nums">
                      Ref: {p.reference} · Método: {p.provider} · Fecha:{" "}
                      {formatDateMedium(p.createdAt.slice(0, 10))}
                    </div>
                    {p.payerNote ? (
                      <div className="text-xs text-[#E5E0D8]">Nota: {p.payerNote}</div>
                    ) : null}
                  </div>

                  {p.status === "PENDING" ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePaymentAction(p.id, "APPROVE")}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Aprobar y activar
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePaymentAction(p.id, "REJECT")}
                        className="rounded-md border border-rose-400/35 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/15"
                      >
                        Rechazar
                      </button>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: CONFIGURACION GLOBAL DE COBROS */}
        {tab === "BILLING" && billingForm && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={savePlatformSettings}
              className="space-y-4 rounded-2xl border border-white/10 bg-[#121216] p-6 lg:col-span-8"
            >
              <h2 className="font-display text-xl font-bold text-[#F6F4F0]">
                Parámetros comerciales de StyleSkill
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-[#E5E0D8]">
                    WhatsApp de ventas / soporte
                  </label>
                  <input
                    type="text"
                    required
                    value={billingForm.ownerWhatsapp}
                    onChange={(e) =>
                      setBillingForm({ ...billingForm, ownerWhatsapp: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#E5E0D8]">
                    Mensualidad estándar
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={billingForm.defaultMonthlyPrice}
                    onChange={(e) =>
                      setBillingForm({
                        ...billingForm,
                        defaultMonthlyPrice: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2 text-sm text-[#F6F4F0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#E5E0D8]">
                    Moneda
                  </label>
                  <input
                    type="text"
                    required
                    value={billingForm.defaultCurrency}
                    onChange={(e) =>
                      setBillingForm({ ...billingForm, defaultCurrency: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#E5E0D8]">
                    Días de prueba gratis
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={90}
                    value={billingForm.trialDays}
                    onChange={(e) =>
                      setBillingForm({ ...billingForm, trialDays: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2 text-sm text-[#F6F4F0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#E5E0D8]">
                    Número Nequi
                  </label>
                  <input
                    type="text"
                    value={billingForm.nequiNumber}
                    onChange={(e) =>
                      setBillingForm({ ...billingForm, nequiNumber: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#E5E0D8]">
                    Número Daviplata
                  </label>
                  <input
                    type="text"
                    value={billingForm.daviplataNumber}
                    onChange={(e) =>
                      setBillingForm({ ...billingForm, daviplataNumber: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#E5E0D8]">
                    Cuenta bancaria / Bre-B
                  </label>
                  <input
                    type="text"
                    value={billingForm.bankDetails}
                    onChange={(e) =>
                      setBillingForm({ ...billingForm, bankDetails: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#E5E0D8]">
                    Instrucciones de pago mostradas a los salones
                  </label>
                  <textarea
                    rows={2}
                    value={billingForm.paymentInstructions}
                    onChange={(e) =>
                      setBillingForm({
                        ...billingForm,
                        paymentInstructions: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingBilling}
                className="inline-flex items-center gap-2 rounded-md bg-[#D8B27A] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:opacity-90 disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                {savingBilling ? "Guardando..." : "Guardar configuración global"}
              </button>
            </form>

            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#121216] p-6 lg:col-span-4">
              <h3 className="font-display text-lg font-bold text-[#F6F4F0]">
                Pasarelas automáticas
              </h3>
              <div className="space-y-3 text-sm">
                <div className="rounded-xl border border-white/10 bg-[#09090B] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#F6F4F0]">Wompi (Colombia)</span>
                    <span
                      className={`text-xs font-semibold ${
                        gatewayCapabilities.wompiEnabled
                          ? "text-emerald-300"
                          : "text-[#A8A29E]"
                      }`}
                    >
                      {gatewayCapabilities.wompiEnabled ? "Activa" : "Sin llaves"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#78716C]">
                    Configura `WOMPI_PUBLIC_KEY`, `WOMPI_INTEGRITY_SECRET` y `WOMPI_EVENTS_SECRET` en Vercel.
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#09090B] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#F6F4F0]">Stripe (Tarjetas)</span>
                    <span
                      className={`text-xs font-semibold ${
                        gatewayCapabilities.stripeEnabled
                          ? "text-emerald-300"
                          : "text-[#A8A29E]"
                      }`}
                    >
                      {gatewayCapabilities.stripeEnabled ? "Activa" : "Sin llaves"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#78716C]">
                    Configura `STRIPE_SECRET_KEY` y `STRIPE_WEBHOOK_SECRET` en Vercel.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL CREAR Y CONFIGURAR NUEVO SALON */}
      {showCreateModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-2xl rounded-2xl border border-white/15 bg-[#121216] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#F6F4F0]">
                Configurar nuevo salón independiente
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-[#A8A29E] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSalon} className="mt-5 space-y-4">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Nombre del salón *
                  </label>
                  <input
                    type="text"
                    required
                    value={cName}
                    onChange={(e) => {
                      setCName(e.target.value);
                      if (!createRequestId) setCSlug(slugify(e.target.value));
                    }}
                    placeholder="Ej. Estudio Luna"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Enlace público (/b/...) *
                  </label>
                  <input
                    type="text"
                    required
                    value={cSlug}
                    onChange={(e) =>
                      setCSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
                    }
                    placeholder="estudio-luna"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#D8B27A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">Rubro</label>
                  <select
                    value={cCategory}
                    onChange={(e) => setCCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  >
                    {BUSINESS_TEMPLATES.map((tpl) => (
                      <option key={tpl.key} value={tpl.label}>
                        {tpl.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Palabra gigante Hero (ej. LUNA)
                  </label>
                  <input
                    type="text"
                    value={cHeroWord}
                    onChange={(e) => setCHeroWord(e.target.value)}
                    placeholder="LUNA"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm uppercase text-[#F6F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Tema visual independiente
                  </label>
                  <select
                    value={cTheme}
                    onChange={(e) =>
                      setCTheme(
                        e.target.value === "LIGHT_EDITORIAL"
                          ? "LIGHT_EDITORIAL"
                          : "DARK_LUXURY"
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  >
                    <option value="DARK_LUXURY">Oscuro editorial</option>
                    <option value="LIGHT_EDITORIAL">Marfil luminoso</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-[#E5E0D8]">
                      Color principal
                    </label>
                    <input
                      type="color"
                      value={cAccent}
                      onChange={(e) => setCAccent(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#09090B] p-1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#E5E0D8]">
                      Color detalle
                    </label>
                    <input
                      type="color"
                      value={cSecondary}
                      onChange={(e) => setCSecondary(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#09090B] p-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Teléfono *
                  </label>
                  <input
                    type="text"
                    required
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    value={cWhatsapp}
                    onChange={(e) => setCWhatsapp(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Dirección *
                  </label>
                  <input
                    type="text"
                    required
                    value={cAddress}
                    onChange={(e) => setCAddress(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Plan inicial *
                  </label>
                  <select
                    value={cPlanMode}
                    onChange={(e) =>
                      setCPlanMode(e.target.value as typeof cPlanMode)
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  >
                    <option value="TRIAL_14">Prueba gratis 14 días (estándar)</option>
                    <option value="ACTIVE_30">Activo 30 días (ya pagó)</option>
                    <option value="LIFETIME_FREE">Gratis de por vida (especial)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Mensualidad del salón
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={cPlanMode === "LIFETIME_FREE"}
                    value={cPlanMode === "LIFETIME_FREE" ? "0" : cMonthlyPrice}
                    onChange={(e) => setCMonthlyPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Nombre dueña / admin *
                  </label>
                  <input
                    type="text"
                    required
                    value={cAdminName}
                    onChange={(e) => setCAdminName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Correo de acceso admin *
                  </label>
                  <input
                    type="email"
                    required
                    value={cAdminEmail}
                    onChange={(e) => setCAdminEmail(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Celular de acceso admin
                  </label>
                  <input
                    type="text"
                    value={cAdminPhone}
                    onChange={(e) => setCAdminPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Contraseña inicial *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={cAdminPassword}
                    onChange={(e) => setCAdminPassword(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-md border border-white/15 px-4 py-2 text-sm text-[#A8A29E]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-md bg-[#D8B27A] px-5 py-2 text-sm font-semibold text-[#09090B] disabled:opacity-50"
                >
                  {creating ? "Creando salón..." : "Crear y activar salón"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* MODAL EDITAR SALON / PLAN */}
      {editTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#121216] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#F6F4F0]">
                Editar {editTarget.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg p-1 text-[#A8A29E] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">Nombre</label>
                  <input
                    type="text"
                    required
                    value={eName}
                    onChange={(e) => setEName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">Enlace /b/</label>
                  <input
                    type="text"
                    required
                    value={eSlug}
                    onChange={(e) =>
                      setESlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#D8B27A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Palabra monumental Hero
                  </label>
                  <input
                    type="text"
                    value={eHeroWord}
                    onChange={(e) => setEHeroWord(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm uppercase text-[#F6F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">Tema</label>
                  <select
                    value={eTheme}
                    onChange={(e) =>
                      setETheme(
                        e.target.value === "LIGHT_EDITORIAL"
                          ? "LIGHT_EDITORIAL"
                          : "DARK_LUXURY"
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  >
                    <option value="DARK_LUXURY">Oscuro editorial</option>
                    <option value="LIGHT_EDITORIAL">Marfil luminoso</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Color principal
                  </label>
                  <input
                    type="color"
                    value={eAccent}
                    onChange={(e) => setEAccent(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#09090B] p-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E5E0D8]">
                    Mensualidad
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={eMonthlyPrice}
                    onChange={(e) => setEMonthlyPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-[#F6F4F0]">
                <input
                  type="checkbox"
                  checked={eLifetime}
                  onChange={(e) => setELifetime(e.target.checked)}
                  className="accent-[#D8B27A]"
                />
                <span>Licencia gratuita de por vida (no cobra mensualidad ni vence)</span>
              </label>

              <div className="flex justify-end gap-2.5 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-md border border-white/15 px-4 py-2 text-sm text-[#A8A29E]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-md bg-[#D8B27A] px-5 py-2 text-sm font-semibold text-[#09090B] disabled:opacity-50"
                >
                  {savingEdit ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
