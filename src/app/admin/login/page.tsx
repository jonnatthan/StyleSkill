"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function doLogin(targetIdentifier: string, targetPassword: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: targetIdentifier, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo iniciar sesión.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Error de conexión al iniciar sesión.");
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    doLogin(identifier, password);
  }

  return (
    <div className="min-h-dvh bg-[#09090B] text-[#F6F4F0]">
      <header className="border-b border-white/10 bg-[#09090B]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Link
            href="/"
            className="font-display text-2xl font-bold tracking-[-0.03em] text-[#F6F4F0]"
          >
            Style<span className="text-[#D8B27A]">Skill</span>
          </Link>
          <Link
            href="/b/salon-aura"
            className="inline-flex items-center gap-1.5 text-sm text-[#A8A29E] transition-colors hover:text-[#F6F4F0]"
          >
            <ArrowLeft className="h-4 w-4" />
            Ver Salón Aura
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-md px-5 py-14">
        <h1 className="font-display text-4xl font-bold tracking-[-0.02em] text-[#F6F4F0]">
          App privada del salón
        </h1>
        <p className="mt-2 text-[15px] text-[#A8A29E]">
          Ingresa con tu correo o celular para aceptar citas, ver el calendario y gestionar tu Carta QR.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-7 space-y-4 rounded-xl border border-white/10 bg-[#121216] p-6"
        >
          <div>
            <label htmlFor="identifier" className="block text-sm font-medium text-[#F6F4F0]">
              Correo o celular de administración
            </label>
            <input
              id="identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin@salonaura.com o 3001234567"
              className="mt-1.5 w-full rounded-md border border-white/10 bg-[#18181E] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-[#F6F4F0]">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tu contraseña"
              className="mt-1.5 w-full rounded-md border border-white/10 bg-[#18181E] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
            />
          </div>

          {error ? (
            <div className="rounded-md border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#D8B27A] px-6 py-3 text-[15px] font-semibold text-[#09090B] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {loading ? "Entrando..." : "Desbloquear panel"}
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-white/10 bg-[#121216] p-5 text-sm">
          <p className="font-medium text-[#F6F4F0]">Accesos rápidos de prueba:</p>
          <div className="mt-3 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-medium text-[#F6F4F0]">Salón Aura (Gratis de por vida)</div>
                <div className="text-[#A8A29E]">admin@salonaura.com · 3001234567 / salon2026</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIdentifier("admin@salonaura.com");
                  setPassword("salon2026");
                }}
                className="rounded-md border border-white/15 bg-[#18181E] px-3 py-1.5 text-sm font-medium text-[#F6F4F0] transition-colors hover:border-[#D8B27A]"
              >
                Usar
              </button>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-2.5">
              <div>
                <div className="font-medium text-[#F6F4F0]">Barbería Norte (Prueba 14 días)</div>
                <div className="text-[#A8A29E]">admin@barberianorte.com · 3129876543 / barber2026</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIdentifier("admin@barberianorte.com");
                  setPassword("barber2026");
                }}
                className="rounded-md border border-white/15 bg-[#18181E] px-3 py-1.5 text-sm font-medium text-[#F6F4F0] transition-colors hover:border-[#D8B27A]"
              >
                Usar
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/superadmin/login"
            className="text-xs text-[#78716C] transition-colors hover:text-[#D8B27A]"
          >
            Acceso Propietario StyleSkill
          </Link>
        </div>
      </main>
    </div>
  );
}
