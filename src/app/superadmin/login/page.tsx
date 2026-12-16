"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Crown, Shield } from "lucide-react";

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function doLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/superadmin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "No se pudo iniciar sesión.");
        setLoading(false);
        return;
      }
      router.push("/superadmin");
      router.refresh();
    } catch {
      setError("Error de conexión al iniciar sesión.");
      setLoading(false);
    }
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
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-[#A8A29E] transition-colors hover:text-[#F6F4F0]"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al inicio
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-md px-5 py-14">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D8B27A]/30 bg-[#D8B27A]/10 px-3 py-1 text-xs font-semibold text-[#D8B27A]">
          <Crown className="h-3.5 w-3.5" />
          Consola del Propietario SaaS
        </div>

        <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.02em] text-[#F6F4F0] sm:text-4xl">
          Control maestro StyleSkill
        </h1>
        <p className="mt-2 text-[15px] text-[#A8A29E]">
          Crea y configura nuevos salones, otorga accesos gratis de por vida, gestiona pruebas de 14 días y aprueba mensualidades.
        </p>

        <form
          onSubmit={doLogin}
          className="mt-7 space-y-4 rounded-xl border border-white/10 bg-[#121216] p-6"
        >
          <div>
            <label htmlFor="sa-email" className="block text-sm font-medium text-[#F6F4F0]">
              Correo del propietario
            </label>
            <input
              id="sa-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dueno@styleskill.com"
              className="mt-1.5 w-full rounded-md border border-white/10 bg-[#18181E] px-3.5 py-2.5 text-[15px] text-[#F6F4F0] outline-none transition-colors focus:border-[#D8B27A]"
            />
          </div>

          <div>
            <label htmlFor="sa-pass" className="block text-sm font-medium text-[#F6F4F0]">
              Contraseña maestra
            </label>
            <input
              id="sa-pass"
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
            <Shield className="h-4 w-4" />
            {loading ? "Entrando..." : "Entrar a Super-Admin"}
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-white/10 bg-[#121216] p-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-medium text-[#F6F4F0]">Credenciales por defecto (demo local)</div>
              <div className="text-xs text-[#A8A29E]">
                dueno@styleskill.com / styleskill2026
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEmail("dueno@styleskill.com");
                setPassword("styleskill2026");
              }}
              className="rounded-md border border-white/15 bg-[#18181E] px-3 py-1.5 text-xs font-medium text-[#F6F4F0] hover:border-[#D8B27A]"
            >
              Rellenar
            </button>
          </div>
          <p className="mt-2 text-xs text-[#78716C]">
            En producción en Vercel, define tus claves reales en `SUPERADMIN_EMAIL` y `SUPERADMIN_PASSWORD`.
          </p>
        </div>
      </main>
    </div>
  );
}
