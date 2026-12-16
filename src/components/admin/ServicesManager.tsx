"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { formatDuration, formatShortPrice } from "@/lib/formatting";

interface ServiceItem {
  id: string;
  name: string;
  category: string;
  description: string;
  durationMinutes: number;
  price: number;
  isActive: boolean;
  isFeatured: boolean;
}

export function ServicesManager() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState("$");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Cabello");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("45");
  const [price, setPrice] = useState("45000");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [svcRes, setRes] = await Promise.all([
        fetch("/api/admin/services", { cache: "no-store" }),
        fetch("/api/admin/settings", { cache: "no-store" }),
      ]);
      if (svcRes.ok) {
        const j = await svcRes.json();
        setServices(j.services || []);
      }
      if (setRes.ok) {
        const s = await setRes.json();
        setCurrencySymbol(s.business?.currencySymbol || "$");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openNew() {
    setEditing(null);
    setName("");
    setCategory("Cabello");
    setDescription("");
    setDurationMinutes("45");
    setPrice("45000");
    setIsActive(true);
    setIsFeatured(false);
    setError(null);
    setShowForm(true);
  }

  function openEdit(item: ServiceItem) {
    setEditing(item);
    setName(item.name);
    setCategory(item.category);
    setDescription(item.description);
    setDurationMinutes(String(item.durationMinutes));
    setPrice(String(item.price));
    setIsActive(item.isActive);
    setIsFeatured(Boolean(item.isFeatured));
    setError(null);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name,
        category,
        description,
        durationMinutes: Number(durationMinutes),
        price: Number(price),
        isActive,
        isFeatured,
      };
      const url = editing ? `/api/admin/services/${editing.id}` : "/api/admin/services";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo guardar el servicio.");
        setSaving(false);
        return;
      }
      setShowForm(false);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(item: ServiceItem) {
    await fetch(`/api/admin/services/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    await load();
  }

  async function handleDelete(item: ServiceItem) {
    await fetch(`/api/admin/services/${item.id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
            Servicios y precios
          </h1>
          <p className="mt-1 text-[15px] text-[#A8A29E]">
            Administra los tratamientos, duraciones, recomendados y tarifas visibles en tu carta QR.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-md bg-[#D8B27A] px-5 py-2.5 text-sm font-semibold text-[#09090B] transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Agregar servicio
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-[#A8A29E]">Cargando servicios...</p>
      ) : services.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#121216] p-8 text-center text-[15px] text-[#A8A29E]">
          Aún no tienes servicios registrados.
        </div>
      ) : (
        <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#121216]">
          {services.map((svc) => (
            <div
              key={svc.id}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-base font-semibold text-[#F6F4F0]">
                    {svc.name}
                  </span>
                  <span className="text-sm text-[#A8A29E]">{svc.category}</span>
                  {svc.isFeatured ? (
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-[#D8B27A]">
                      <Star className="h-3.5 w-3.5 fill-[#D8B27A]" />
                      Recomendado
                    </span>
                  ) : null}
                  {!svc.isActive ? (
                    <span className="text-sm text-rose-300">(Pausado)</span>
                  ) : null}
                </div>
                {svc.description ? (
                  <p className="text-sm text-[#A8A29E]">{svc.description}</p>
                ) : null}
                <div className="text-sm font-medium text-[#D8B27A] tabular-nums">
                  {formatDuration(svc.durationMinutes)} ·{" "}
                  {formatShortPrice(svc.price, currencySymbol)}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleActive(svc)}
                  className="rounded-md border border-white/15 px-3.5 py-1.5 text-sm font-medium text-[#F6F4F0] hover:border-[#D8B27A]"
                >
                  {svc.isActive ? "Pausar" : "Activar"}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(svc)}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 px-3.5 py-1.5 text-sm font-medium text-[#F6F4F0] hover:border-[#D8B27A]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(svc)}
                  aria-label={`Eliminar ${svc.name}`}
                  className="rounded-md border border-rose-400/35 p-2 text-rose-300 hover:bg-rose-500/15"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#121216] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#F6F4F0]">
                {editing ? "Editar servicio" : "Nuevo servicio"}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Cerrar"
                className="rounded-lg p-1 text-[#A8A29E] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#E5E0D8]">Nombre</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Corte y brushing"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] placeholder:text-[#78716C] outline-none focus:border-[#D8B27A]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#E5E0D8]">Categoría</label>
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Ej. Cabello, Color, Uñas, Rostro"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] placeholder:text-[#78716C] outline-none focus:border-[#D8B27A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#E5E0D8]">
                    Duración (min)
                  </label>
                  <input
                    type="number"
                    min={15}
                    step={15}
                    required
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] tabular-nums outline-none focus:border-[#D8B27A]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#E5E0D8]">Precio</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] tabular-nums outline-none focus:border-[#D8B27A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#E5E0D8]">
                  Descripción breve
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] outline-none focus:border-[#D8B27A]"
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm text-[#F6F4F0]">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#D8B27A]"
                  />
                  <span>Destacar en Recomendados del salón</span>
                </label>
                <label className="flex items-center gap-2 text-sm text-[#F6F4F0]">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#D8B27A]"
                  />
                  <span>Visible para reservas en línea</span>
                </label>
              </div>

              {error ? <p className="text-sm text-rose-300">{error}</p> : null}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-[#A8A29E] hover:text-[#F6F4F0]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-[#D8B27A] px-5 py-2 text-sm font-semibold text-[#09090B] disabled:opacity-50"
                >
                  {saving ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
