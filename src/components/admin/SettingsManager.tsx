"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, KeyRound, Palette, Smartphone, Trash2 } from "lucide-react";
import { QrBrandCard } from "./QrBrandCard";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface BusinessSettings {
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
  secondaryColor: string;
  themePreset: "DARK_LUXURY" | "LIGHT_EDITORIAL";
  heroDisplayWord: string | null;
  campaignTitle: string | null;
  logoUrl: string | null;
  heroImageUrl: string | null;
  licenseCode: string;
  publicToken: string;
  requirePublicToken: boolean;
  slotIntervalMinutes: number;
  bookingNoticeMinutes: number;
  maxAdvanceDays: number;
  autoConfirm: boolean;
}

const IMAGE_PRESETS = [
  { label: "Estudio oscuro", url: "/images/styleskill-salon-hero.png" },
  { label: "Salón luminoso", url: "/images/salon-hero.png" },
  { label: "Cabello editorial", url: "/images/aura-campaign.png" },
];

const COLOR_PALETTES = [
  { label: "Aura Rubí", accent: "#B83B6E", secondary: "#D8B27A" },
  { label: "Esmeralda Pro", accent: "#2D8A68", secondary: "#D8B27A" },
  { label: "Cobre Imperial", accent: "#B86B43", secondary: "#E2C28F" },
  { label: "Zafiro Noche", accent: "#2E5B88", secondary: "#C8A96E" },
];

export function SettingsManager() {
  const router = useRouter();
  const [form, setForm] = useState<BusinessSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingCreds, setSavingCreds] = useState(false);
  const [credsSaved, setCredsSaved] = useState(false);
  const [credsError, setCredsError] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installedNotice, setInstalledNotice] = useState(false);

  useEffect(() => {
    function onBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.business) {
          setForm({
            ...d.business,
            secondaryColor: d.business.secondaryColor || "#D8B27A",
            themePreset:
              d.business.themePreset === "LIGHT_EDITORIAL"
                ? "LIGHT_EDITORIAL"
                : "DARK_LUXURY",
          });
        }
        if (d.adminUser) {
          setAdminEmail(d.adminUser.email || "");
          setAdminPhone(d.adminUser.phone || "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function saveBusiness(nextForm: BusinessSettings) {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo guardar la configuración.");
        return;
      }
      setForm(data.business);
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    await saveBusiness(form);
  }

  function compressAndSetImage(
    file: File,
    maxW: number,
    onDone: (dataUrl: string) => void
  ) {
    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        onDone(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = String(evt.target?.result || "");
    };
    reader.readAsDataURL(file);
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    compressAndSetImage(file, 720, (compressed) => {
      setForm((prev) => (prev ? { ...prev, heroImageUrl: compressed } : prev));
    });
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    compressAndSetImage(file, 256, (compressed) => {
      setForm((prev) => (prev ? { ...prev, logoUrl: compressed } : prev));
    });
  }

  async function handleSaveCredentials(e: React.FormEvent) {
    e.preventDefault();
    setSavingCreds(true);
    setCredsError(null);
    setCredsSaved(false);
    try {
      const res = await fetch("/api/admin/settings/credentials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: adminEmail,
          phone: adminPhone,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCredsError(data.error || "No se pudieron actualizar las credenciales.");
        return;
      }
      setAdminEmail(data.adminUser.email);
      setAdminPhone(data.adminUser.phone || "");
      setNewPassword("");
      setCredsSaved(true);
      setTimeout(() => setCredsSaved(false), 3000);
    } finally {
      setSavingCreds(false);
    }
  }

  if (loading || !form) {
    return <p className="text-sm text-[#A8A29E]">Cargando configuración...</p>;
  }

  const isLightPreview = form.themePreset === "LIGHT_EDITORIAL";
  const previewWord =
    (form.heroDisplayWord || "").trim().toUpperCase() ||
    form.name.split(/\s+/)[0]?.toUpperCase() ||
    "SALÓN";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
          Personalización de tu salón y QR
        </h1>
        <p className="mt-1 text-[15px] text-[#A8A29E]">
          Cada salón tiene identidad independiente: personaliza tu nombre, enlace público, logotipo, estilo visual, colores y código QR sin afectar a ningún otro negocio.
        </p>
      </div>

      {/* Formulario de Personalizacion de Marca Independiente */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-white/10 bg-[#121216] p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Palette className="h-5 w-5 text-[#D8B27A]" />
            <h2 className="font-display text-xl font-bold text-[#F6F4F0]">
              Identidad independiente del salón
            </h2>
          </div>
          <span className="text-xs text-[#A8A29E]">
            Enlace público: <span className="text-[#D8B27A]">/b/{form.slug}</span>
          </span>
        </div>

        {/* Vista previa en vivo del estilo del salon */}
        <div
          className={`relative overflow-hidden rounded-2xl border p-5 sm:p-6 ${
            isLightPreview
              ? "border-[#E5E2DC] bg-[#F7F5F2] text-[#171614]"
              : "border-white/15 bg-[#09090B] text-[#F6F4F0]"
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 right-0 h-44 w-44 rounded-full opacity-30 blur-3xl"
            style={{
              background: `radial-gradient(circle, ${form.accentColor} 0%, ${form.secondaryColor} 60%, transparent 80%)`,
            }}
          />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt={form.name}
                  className="h-12 w-12 rounded-xl border border-white/15 object-cover"
                />
              ) : (
                <div
                  style={{ backgroundColor: form.accentColor }}
                  className="flex h-12 w-12 items-center justify-center rounded-xl font-display text-lg font-bold text-white"
                >
                  {form.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <div className="font-display text-2xl font-bold leading-none">
                  {form.name}
                </div>
                <div
                  className={`mt-1 text-xs ${
                    isLightPreview ? "text-[#57544E]" : "text-[#A8A29E]"
                  }`}
                >
                  Palabra gigante en portada:{" "}
                  <span style={{ color: form.secondaryColor }} className="font-bold">
                    {previewWord}
                  </span>{" "}
                  · Tema: {isLightPreview ? "Marfil luminoso" : "Oscuro editorial"}
                </div>
              </div>
            </div>

            <span
              style={{ backgroundColor: form.accentColor }}
              className="rounded-md px-4 py-2 text-xs font-semibold text-white"
            >
              Reservar cita
            </span>
          </div>
        </div>

        {/* Logotipo + Tema */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#09090B] p-4">
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Logotipo del salón (opcional)
            </label>
            <div className="mt-2.5 flex items-center gap-3">
              {form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt="Logo"
                  className="h-14 w-14 rounded-xl border border-white/15 object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-dashed border-white/20 text-xs text-[#78716C]">
                  Sin logo
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-[#18181E] px-3.5 py-2 text-xs font-medium text-[#F6F4F0] hover:border-[#D8B27A]">
                  <Camera className="h-3.5 w-3.5 text-[#D8B27A]" />
                  Subir logo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {form.logoUrl ? (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, logoUrl: null })}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-400/35 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Quitar
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#09090B] p-4">
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Estilo visual de tu Carta QR
            </label>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setForm({ ...form, themePreset: "DARK_LUXURY" })}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                  form.themePreset === "DARK_LUXURY"
                    ? "border-[#D8B27A] bg-[#18181E] text-[#F6F4F0]"
                    : "border-white/10 bg-[#121216] text-[#A8A29E]"
                }`}
              >
                Oscuro editorial
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, themePreset: "LIGHT_EDITORIAL" })}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                  form.themePreset === "LIGHT_EDITORIAL"
                    ? "border-[#D8B27A] bg-[#F7F5F2] text-[#171614]"
                    : "border-white/10 bg-[#121216] text-[#A8A29E]"
                }`}
              >
                Marfil luminoso
              </button>
            </div>
          </div>
        </div>

        {/* Paletas rapidas y pickers */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-medium text-[#E5E0D8]">
              Paletas de color sugeridas
            </label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PALETTES.map((pal) => (
                <button
                  key={pal.label}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      accentColor: pal.accent,
                      secondaryColor: pal.secondary,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#09090B] px-2.5 py-1 text-xs text-[#F6F4F0] hover:border-[#D8B27A]"
                >
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: pal.accent }}
                  />
                  <span>{pal.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Imagen de portada */}
        <div className="space-y-3">
          <label className="block text-sm font-medium text-[#E5E0D8]">
            Imagen principal o estilo del salón
          </label>
          <div className="relative h-44 overflow-hidden rounded-xl border border-white/15 bg-[#09090B]">
            {form.heroImageUrl ? (
              <img
                src={form.heroImageUrl}
                alt={form.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[#A8A29E]">
                Sin imagen seleccionada
              </div>
            )}
            <label className="absolute right-3 bottom-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-[#09090B]/90 px-4 py-2 text-xs font-medium text-[#F6F4F0] backdrop-blur-sm hover:border-[#D8B27A]">
              <Camera className="h-3.5 w-3.5 text-[#D8B27A]" />
              Subir foto
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {IMAGE_PRESETS.map((preset) => {
              const active = form.heroImageUrl === preset.url;
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setForm({ ...form, heroImageUrl: preset.url })}
                  className={`overflow-hidden rounded-xl border text-left transition-colors ${
                    active ? "border-[#D8B27A]" : "border-white/15 opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="h-16 w-full object-cover"
                  />
                  <span className="block truncate bg-[#0D0D11] px-2 py-1.5 text-xs font-medium text-[#F6F4F0]">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Nombre del salón o negocio
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Enlace personalizado (/b/tu-salon)
            </label>
            <input
              type="text"
              required
              value={form.slug}
              onChange={(e) =>
                setForm({
                  ...form,
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                })
              }
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-[15px] text-[#D8B27A] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Palabra monumental en portada (ej. LUNA)
            </label>
            <input
              type="text"
              maxLength={24}
              value={form.heroDisplayWord || ""}
              onChange={(e) => setForm({ ...form, heroDisplayWord: e.target.value })}
              placeholder="Ej. AURA"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-[15px] uppercase text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">Rubro</label>
            <input
              type="text"
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Título de campaña editorial (opcional, ej. REALZA TU ESTILO)
            </label>
            <input
              type="text"
              maxLength={140}
              value={form.campaignTitle || ""}
              onChange={(e) => setForm({ ...form, campaignTitle: e.target.value })}
              placeholder="Dejar vacío para usar título automático según el rubro"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] placeholder:text-[#78716C] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Frase de bienvenida
            </label>
            <input
              type="text"
              required
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Descripción
            </label>
            <textarea
              rows={2}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">Teléfono</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Número WhatsApp (con código de país, ej. 573001234567)
            </label>
            <input
              type="text"
              required
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] tabular-nums outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[#E5E0D8]">Dirección</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Color principal del salón
            </label>
            <div className="mt-1.5 flex items-center gap-2.5">
              <input
                type="color"
                value={form.accentColor}
                onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                className="h-10 w-12 cursor-pointer rounded-lg border border-white/15 bg-[#09090B] p-1"
              />
              <input
                type="text"
                value={form.accentColor}
                onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] tabular-nums outline-none focus:border-[#D8B27A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Color secundario / detalles
            </label>
            <div className="mt-1.5 flex items-center gap-2.5">
              <input
                type="color"
                value={form.secondaryColor}
                onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                className="h-10 w-12 cursor-pointer rounded-lg border border-white/15 bg-[#09090B] p-1"
              />
              <input
                type="text"
                value={form.secondaryColor}
                onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] tabular-nums outline-none focus:border-[#D8B27A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">Moneda</label>
            <input
              type="text"
              required
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>
        </div>

        <div className="border-t border-white/10 pt-6">
          <h3 className="text-base font-semibold text-[#F6F4F0]">Reglas de reservas</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-[#E5E0D8]">
                Intervalo entre turnos (min)
              </label>
              <select
                value={form.slotIntervalMinutes}
                onChange={(e) =>
                  setForm({ ...form, slotIntervalMinutes: Number(e.target.value) })
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
              >
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#E5E0D8]">
                Anticipación mínima (min)
              </label>
              <input
                type="number"
                min={0}
                step={15}
                value={form.bookingNoticeMinutes}
                onChange={(e) =>
                  setForm({ ...form, bookingNoticeMinutes: Number(e.target.value) })
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] tabular-nums outline-none focus:border-[#D8B27A]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#E5E0D8]">
                Días máximos hacia adelante
              </label>
              <input
                type="number"
                min={1}
                max={180}
                value={form.maxAdvanceDays}
                onChange={(e) =>
                  setForm({ ...form, maxAdvanceDays: Number(e.target.value) })
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] tabular-nums outline-none focus:border-[#D8B27A]"
              />
            </div>
          </div>

          <label className="mt-4 flex items-center gap-2.5 text-[15px] text-[#E5E0D8]">
            <input
              type="checkbox"
              checked={form.autoConfirm}
              onChange={(e) => setForm({ ...form, autoConfirm: e.target.checked })}
              className="accent-[#D8B27A]"
            />
            <span>
              Confirmar citas automáticamente (si está desmarcado, tú apruebas o rechazas cada solicitud)
            </span>
          </label>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-3">
          {saved ? (
            <span className="text-sm font-medium text-emerald-300">
              Cambios guardados correctamente.
            </span>
          ) : null}
          <button
            type="submit"
            disabled={saving}
            style={{ backgroundColor: form.accentColor }}
            className="inline-flex items-center gap-2 rounded-md px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            {saving ? "Guardando..." : "Guardar marca y reglas"}
          </button>
        </div>
      </form>

      <QrBrandCard
        slug={form.slug}
        businessName={form.name}
        category={form.category}
        accentColor={form.accentColor}
        secondaryColor={form.secondaryColor}
        logoUrl={form.logoUrl}
        licenseCode={form.licenseCode}
        publicToken={form.publicToken}
        requirePublicToken={form.requirePublicToken}
        onTokenRotated={(newToken) =>
          setForm((prev) => (prev ? { ...prev, publicToken: newToken } : prev))
        }
        onToggleRequireToken={async (val) => {
          const updated = { ...form, requirePublicToken: val };
          setForm(updated);
          await saveBusiness(updated);
        }}
      />

      {/* Instalación de App Privada en el celular */}
      <div className="rounded-2xl border border-white/10 bg-[#121216] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl border border-white/10 bg-[#09090B] p-2.5 text-[#D8B27A]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#F6F4F0]">
                Instalar App Privada en tu celular
              </h2>
              <p className="mt-1 text-sm text-[#A8A29E]">
                Abre tu panel administrativo directamente desde el icono de inicio en Android o iPhone (sin mezclar con la carta QR de clientas).
              </p>
              <p className="mt-2 text-xs text-[#78716C]">
                En Android (Chrome): menú ⋮ → Instalar aplicación. En iPhone (Safari): Compartir → Agregar a inicio.
              </p>
            </div>
          </div>

          {installPrompt ? (
            <button
              type="button"
              onClick={async () => {
                await installPrompt.prompt();
                const res = await installPrompt.userChoice;
                if (res.outcome === "accepted") {
                  setInstalledNotice(true);
                  setInstallPrompt(null);
                }
              }}
              style={{ backgroundColor: form.accentColor }}
              className="rounded-md px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Instalar en este dispositivo
            </button>
          ) : installedNotice ? (
            <span className="text-sm font-medium text-emerald-300">
              App instalada en el dispositivo.
            </span>
          ) : null}
        </div>
      </div>

      {/* Credenciales seguras de dueña */}
      <form
        onSubmit={handleSaveCredentials}
        className="space-y-5 rounded-2xl border border-white/10 bg-[#121216] p-6 sm:p-8"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-[#F6F4F0]">
            Credenciales de administración
          </h2>
          <p className="text-sm text-[#A8A29E]">
            Puedes iniciar sesión tanto con tu correo electrónico como con tu número de celular.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">Correo</label>
            <input
              type="email"
              required
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">Celular</label>
            <input
              type="tel"
              required
              value={adminPhone}
              onChange={(e) => setAdminPhone(e.target.value)}
              placeholder="3001234567"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F6F4F0] tabular-nums outline-none focus:border-[#D8B27A]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Nueva contraseña (opcional)
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Dejar vacío para conservar"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F6F4F0] placeholder:text-[#78716C] outline-none focus:border-[#D8B27A]"
            />
          </div>
        </div>

        {credsError ? (
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
            {credsError}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-3">
          {credsSaved ? (
            <span className="text-sm font-medium text-emerald-300">
              Credenciales actualizadas.
            </span>
          ) : null}
          <button
            type="submit"
            disabled={savingCreds}
            className="inline-flex items-center gap-2 rounded-md bg-[#D8B27A] px-6 py-3 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4" />
            {savingCreds ? "Actualizando..." : "Actualizar credenciales"}
          </button>
        </div>
      </form>
    </div>
  );
}
