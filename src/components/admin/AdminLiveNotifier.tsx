"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, X } from "lucide-react";
import { playNotificationChime } from "@/lib/sound";
import { formatDateMedium, formatTime12h } from "@/lib/formatting";

interface PendingSummary {
  id: string;
  code: string;
  date: string;
  startTime: string;
  client: { name: string };
  services: Array<{ serviceName: string }>;
}

interface ToastNotification {
  id: string;
  title: string;
  body: string;
}

export function AdminLiveNotifier({
  businessName,
  onPendingCountChange,
}: {
  businessName: string;
  onPendingCountChange?: (count: number) => void;
}) {
  const router = useRouter();
  const knownIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const pushToast = useCallback((toast: ToastNotification) => {
    setToasts((prev) => [toast, ...prev].slice(0, 3));
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== toast.id));
    }, 6000);
  }, []);

  const checkPending = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const pendingList: PendingSummary[] = data.pendingAppointments || [];
      onPendingCountChange?.(data.kpis?.pendingCount ?? pendingList.length);

      if (!initializedRef.current) {
        pendingList.forEach((p) => knownIdsRef.current.add(p.id));
        initializedRef.current = true;
        return;
      }

      for (const item of pendingList) {
        if (!knownIdsRef.current.has(item.id)) {
          knownIdsRef.current.add(item.id);
          playNotificationChime();
          const servicesLabel = item.services.map((s) => s.serviceName).join(", ");
          const bodyText = `${servicesLabel} · ${formatDateMedium(item.date)} ${formatTime12h(
            item.startTime
          )}`;

          pushToast({
            id: `${item.id}-${Date.now()}`,
            title: `Nueva cita: ${item.client.name} (${item.code})`,
            body: bodyText,
          });

          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            try {
              new Notification(`${businessName} — Nueva solicitud`, {
                body: `${item.client.name}: ${bodyText}`,
              });
            } catch {
              // Ignorar
            }
          }
        }
      }
    } catch {
      // Ignorar
    }
  }, [businessName, onPendingCountChange, pushToast]);

  useEffect(() => {
    checkPending();
    const intervalId = window.setInterval(checkPending, 12000);

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel("citario_live_sync");
        channel.onmessage = () => {
          checkPending();
        };
      }
    } catch {
      // Ignorar
    }

    return () => {
      window.clearInterval(intervalId);
      channel?.close();
    };
  }, [checkPending]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-white/15 border-l-4 border-l-[#D8B27A] bg-[#18181E] p-3.5 text-[#F6F4F0] shadow-2xl"
          onClick={() => {
            setToasts((prev) => prev.filter((item) => item.id !== t.id));
            router.push("/admin");
          }}
        >
          <div className="flex items-start gap-2.5">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#D8B27A]" />
            <div>
              <p className="text-sm font-semibold text-[#F6F4F0]">{t.title}</p>
              <p className="mt-0.5 text-xs text-[#A8A29E]">{t.body}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Cerrar notificación"
            onClick={(e) => {
              e.stopPropagation();
              setToasts((prev) => prev.filter((item) => item.id !== t.id));
            }}
            className="rounded-md p-1 text-[#A8A29E] hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
