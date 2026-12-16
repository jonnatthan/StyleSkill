"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, MessageCircle, Search } from "lucide-react";
import { StatusPill } from "@/components/shared/StatusPill";
import { formatDateMedium, formatShortPrice } from "@/lib/formatting";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface ClientRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  notes: string | null;
  totalVisits: number;
  totalSpent: number;
  lastVisitDate: string | null;
  recentAppointments: Array<{
    id: string;
    code: string;
    date: string;
    startTime: string;
    status: string;
    totalPrice: number;
    services: Array<{ serviceName: string }>;
  }>;
}

export function ClientsManager() {
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState("$");
  const [businessName, setBusinessName] = useState("el salón");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
      const [cliRes, setRes] = await Promise.all([
        fetch(`/api/admin/clients${params}`),
        fetch("/api/admin/settings"),
      ]);
      if (cliRes.ok) {
        const j = await cliRes.json();
        setClients(j.clients || []);
      }
      if (setRes.ok) {
        const s = await setRes.json();
        setCurrencySymbol(s.business?.currencySymbol || "$");
        setBusinessName(s.business?.name || "el salón");
      }
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveNotes(clientId: string) {
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/admin/clients/${clientId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notesDraft }),
      });
      if (res.ok) {
        setEditingNotesId(null);
        await load();
      }
    } finally {
      setSavingNotes(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
            Clientas e historial
          </h1>
          <p className="mt-1 text-[15px] text-[#A8A29E]">
            Consulta las visitas, fórmulas de color o preferencias de cada clienta.
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre o celular..."
            className="w-64 rounded-xl border border-white/15 bg-[#121216] py-2 pr-3 pl-9 text-sm text-[#F6F4F0] placeholder:text-[#78716C] outline-none focus:border-[#D8B27A]"
          />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-[#A8A29E]">Cargando clientas...</p>
      ) : clients.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#121216] p-8 text-center text-[15px] text-[#A8A29E]">
          No hay clientas registradas con ese criterio.
        </div>
      ) : (
        <div className="space-y-4">
          {clients.map((client) => {
            const isEditing = editingNotesId === client.id;
            const waUrl = buildWhatsAppUrl(
              client.phone,
              `Hola ${client.name}, te saludamos de ${businessName}.`
            );

            return (
              <div
                key={client.id}
                className="rounded-2xl border border-white/10 bg-[#121216] p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-[#F6F4F0]">{client.name}</h2>
                    <div className="mt-0.5 text-sm text-[#A8A29E] tabular-nums">
                      {client.phone} · {client.totalVisits}{" "}
                      {client.totalVisits === 1 ? "cita" : "citas"} · Total{" "}
                      <span className="font-medium text-[#D8B27A]">
                        {formatShortPrice(client.totalSpent, currencySymbol)}
                      </span>
                    </div>
                  </div>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/30 bg-emerald-500/15 px-4 py-1.5 text-sm font-medium text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Escribir por WhatsApp
                  </a>
                </div>

                {/* Notas internas de estilista */}
                <div className="mt-4 border-t border-white/10 pt-4">
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <label className="block text-sm font-medium text-[#E5E0D8]">
                        Notas y preferencias internas
                      </label>
                      <textarea
                        rows={2}
                        value={notesDraft}
                        onChange={(e) => setNotesDraft(e.target.value)}
                        placeholder="Ej. Fórmula de tinte 7.1 + 20 vol, alergia al formol..."
                        className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F6F4F0] placeholder:text-[#78716C] outline-none focus:border-[#D8B27A]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={savingNotes}
                          onClick={() => saveNotes(client.id)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#D8B27A] px-4 py-1.5 text-sm font-semibold text-[#09090B]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Guardar nota
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNotesId(null)}
                          className="rounded-md border border-white/15 px-4 py-1.5 text-sm text-[#A8A29E] hover:text-[#F6F4F0]"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                      <div className="text-[#A8A29E]">
                        <span className="font-medium text-[#F6F4F0]">Notas internas: </span>
                        {client.notes || "Sin notas guardadas"}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNotesId(client.id);
                          setNotesDraft(client.notes || "");
                        }}
                        className="text-sm font-medium text-[#D8B27A] underline underline-offset-2 hover:text-[#F6F4F0]"
                      >
                        Editar nota
                      </button>
                    </div>
                  )}
                </div>

                {client.recentAppointments.length > 0 ? (
                  <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                    {client.recentAppointments.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-sm"
                      >
                        <div className="text-[#A8A29E]">
                          <span className="font-medium text-[#F6F4F0] tabular-nums">
                            {a.code}
                          </span>{" "}
                          · <span className="capitalize">{formatDateMedium(a.date)}</span> ·{" "}
                          {a.services.map((s) => s.serviceName).join(", ")}
                        </div>
                        <StatusPill status={a.status} />
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
