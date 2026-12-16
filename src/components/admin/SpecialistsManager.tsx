"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

interface SpecialistRow {
  id: string;
  name: string;
  specialty: string;
  isActive: boolean;
  _count?: { appointments: number };
}

export function SpecialistsManager() {
  const [specialists, setSpecialists] = useState<SpecialistRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/specialists");
      if (res.ok) {
        const j = await res.json();
        setSpecialists(j.specialists || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/specialists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, specialty, isActive: true }),
      });
      if (res.ok) {
        setName("");
        setSpecialty("");
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(item: SpecialistRow) {
    await fetch(`/api/admin/specialists/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    await load();
  }

  async function handleDelete(item: SpecialistRow) {
    await fetch(`/api/admin/specialists/${item.id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
          Equipo y especialistas
        </h1>
        <p className="mt-1 text-[15px] text-[#A8A29E]">
          Cada especialista activa permite atender citas paralelas en una misma hora.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#121216] p-5 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label className="block text-sm font-medium text-[#E5E0D8]">Nombre</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Laura Mendoza"
            className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] placeholder:text-[#78716C] outline-none focus:border-[#D8B27A]"
          />
        </div>
        <div className="flex-1">
          <label className="block text-sm font-medium text-[#E5E0D8]">Especialidad</label>
          <input
            type="text"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            placeholder="Ej. Manicure y pedicure"
            className="mt-1 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] placeholder:text-[#78716C] outline-none focus:border-[#D8B27A]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D8B27A] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:opacity-90 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Agregar
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-[#A8A29E]">Cargando equipo...</p>
      ) : (
        <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#121216]">
          {specialists.map((sp) => (
            <div
              key={sp.id}
              className="flex flex-wrap items-center justify-between gap-4 p-5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold text-[#F6F4F0]">{sp.name}</span>
                  {!sp.isActive ? (
                    <span className="text-sm text-rose-300">(Inactiva)</span>
                  ) : null}
                </div>
                <p className="text-sm text-[#A8A29E]">
                  {sp.specialty || "Atención general"} · {sp._count?.appointments ?? 0} citas registradas
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleActive(sp)}
                  className="rounded-md border border-white/15 px-3.5 py-1.5 text-sm font-medium text-[#F6F4F0] hover:border-[#D8B27A]"
                >
                  {sp.isActive ? "Desactivar" : "Activar"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(sp)}
                  aria-label={`Eliminar ${sp.name}`}
                  className="rounded-md border border-rose-400/35 p-2 text-rose-300 hover:bg-rose-500/15"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
