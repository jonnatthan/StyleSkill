"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, MessageCircle, RefreshCw, ShieldCheck } from "lucide-react";

interface QrBrandCardProps {
  slug: string;
  businessName: string;
  category: string;
  accentColor: string;
  secondaryColor?: string;
  logoUrl?: string | null;
  licenseCode: string;
  publicToken: string;
  requirePublicToken: boolean;
  onTokenRotated: (newToken: string) => void;
  onToggleRequireToken: (value: boolean) => void;
}

export function QrBrandCard({
  slug,
  businessName,
  category,
  accentColor,
  secondaryColor = "#D8B27A",
  logoUrl,
  licenseCode,
  publicToken,
  requirePublicToken,
  onTokenRotated,
  onToggleRequireToken,
}: QrBrandCardProps) {
  const [origin, setOrigin] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [rotating, setRotating] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const shareUrl = origin
    ? `${origin}/b/${slug}?token=${encodeURIComponent(publicToken)}`
    : `/b/${slug}?token=${encodeURIComponent(publicToken)}`;

  useEffect(() => {
    if (!origin) return;
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 420,
      margin: 2,
      color: {
        dark: "#171614",
        light: "#FAF8F5",
      },
      errorCorrectionLevel: "H",
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Ignorar errores en desmontaje
      });
    return () => {
      active = false;
    };
  }, [shareUrl, origin]);

  function copyLink() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  async function downloadPrintablePng() {
    const qrCanvas = document.createElement("canvas");
    await QRCode.toCanvas(qrCanvas, shareUrl, {
      width: 480,
      margin: 2,
      color: { dark: "#171614", light: "#FAF8F5" },
      errorCorrectionLevel: "H",
    });

    const poster = document.createElement("canvas");
    poster.width = 960;
    poster.height = 1200;
    const ctx = poster.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#09090B";
    ctx.fillRect(0, 0, 960, 1200);

    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, 872, 1112);

    ctx.fillStyle = accentColor;
    ctx.fillRect(44, 44, 872, 14);

    if (logoUrl) {
      try {
        const logoImg = new Image();
        logoImg.crossOrigin = "anonymous";
        await new Promise<void>((resolve, reject) => {
          logoImg.onload = () => resolve();
          logoImg.onerror = () => reject();
          logoImg.src = logoUrl;
        });
        ctx.drawImage(logoImg, 436, 78, 88, 88);
      } catch {
        // Si falla el logo, continuar con el nombre del salon
      }
    }

    ctx.fillStyle = "#F6F4F0";
    ctx.font = "bold 56px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(businessName.toUpperCase(), 480, logoUrl ? 218 : 172);

    ctx.fillStyle = "#A8A29E";
    ctx.font = "600 22px sans-serif";
    ctx.fillText(category.toUpperCase(), 480, logoUrl ? 258 : 224);

    ctx.fillStyle = "#FAF8F5";
    ctx.fillRect(210, 295, 540, 540);
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(210, 295, 540, 540);

    ctx.drawImage(qrCanvas, 240, 325, 480, 480);

    ctx.fillStyle = secondaryColor;
    ctx.font = "bold 32px sans-serif";
    ctx.fillText("ESCANEA EL CÓDIGO QR", 480, 925);

    ctx.fillStyle = "#F6F4F0";
    ctx.font = "28px sans-serif";
    ctx.fillText("Consulta nuestros servicios y precios", 480, 985);
    ctx.fillText("y agenda tu cita en línea al instante", 480, 1028);

    ctx.fillStyle = "#78716C";
    ctx.font = "600 18px sans-serif";
    ctx.fillText("STYLESKILL", 480, 1112);

    const link = document.createElement("a");
    link.download = `QR-${slug}.png`;
    link.href = poster.toDataURL("image/png");
    link.click();
  }

  async function handleRotateToken() {
    setRotating(true);
    try {
      const res = await fetch("/api/admin/settings/rotate-token", {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.publicToken) {
          onTokenRotated(data.publicToken);
        }
      }
    } finally {
      setRotating(false);
    }
  }

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Hola, te compartimos la Carta Digital de ${businessName}. Consulta nuestros servicios y agenda tu cita aquí:\n${shareUrl}`
  )}`;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#121216] p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F6F4F0]">
            Carta QR y enlace público
          </h2>
          <p className="text-sm text-[#A8A29E]">
            Descarga el póster QR para imprimir en el salón o compártelo por WhatsApp e Instagram.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#09090B] px-3 py-1 text-xs font-medium text-[#F6F4F0] tabular-nums">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          Licencia {licenseCode}
        </span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0D0D11] p-5 lg:col-span-5">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={businessName}
              className="mb-2 h-11 w-11 rounded-xl border border-white/15 object-cover"
            />
          ) : null}
          <div className="text-center font-display text-2xl font-bold text-[#F6F4F0]">
            {businessName}
          </div>
          <div
            style={{ borderColor: `${secondaryColor}66` }}
            className="mt-3 w-full max-w-[230px] rounded-lg border bg-[#FAF8F5] p-3"
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Código QR de ${businessName}`}
                className="mx-auto block aspect-square h-auto w-full"
              />
            ) : (
              <div className="aspect-square w-full bg-[#EAE6E0]" />
            )}
          </div>
          <span className="mt-3 text-center text-xs text-[#A8A29E]">
            Escanea para agendar cita
          </span>
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div>
            <label className="block text-sm font-medium text-[#E5E0D8]">
              Enlace activo con token QR
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#F6F4F0] outline-none"
              />
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#D8B27A] px-4 py-2 text-sm font-semibold text-[#09090B]"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={downloadPrintablePng}
              style={{ backgroundColor: accentColor }}
              className="inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              <Download className="h-4 w-4" />
              Descargar QR imprimible (PNG)
            </button>

            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              Enviar por WhatsApp
            </a>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0D0D11] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-[#F6F4F0]">
                  Token público:{" "}
                  <span className="text-[#D8B27A] tabular-nums">{publicToken}</span>
                </div>
                <p className="text-xs text-[#A8A29E]">
                  Si deseas invalidar enlaces antiguos, genera un nuevo token QR al instante.
                </p>
              </div>
              <button
                type="button"
                disabled={rotating}
                onClick={handleRotateToken}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#121216] px-3.5 py-1.5 text-sm font-medium text-[#F6F4F0] hover:border-[#D8B27A] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${rotating ? "animate-spin" : ""}`} />
                {rotating ? "Rotando..." : "Rotar QR"}
              </button>
            </div>

            <label className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3 text-sm text-[#E5E0D8]">
              <input
                type="checkbox"
                checked={requirePublicToken}
                onChange={(e) => onToggleRequireToken(e.target.checked)}
                className="accent-[#D8B27A]"
              />
              <span>
                Exigir token QR vigente para abrir la carta (bloquea enlaces sin token o antiguos)
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
