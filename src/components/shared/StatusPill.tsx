import { APPOINTMENT_STATUS_LABELS } from "@/lib/formatting";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  CONFIRMED: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  REJECTED: "bg-rose-500/15 text-rose-300 border-rose-400/30",
  COMPLETED: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  CANCELLED: "bg-white/10 text-[#A8A29E] border-white/15",
  NO_SHOW: "bg-orange-500/15 text-orange-300 border-orange-400/30",
};

export function StatusPill({ status }: { status: string }) {
  const label = APPOINTMENT_STATUS_LABELS[status] ?? status;
  const style =
    STATUS_STYLES[status] ?? "bg-white/10 text-[#A8A29E] border-white/15";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13px] font-medium leading-5 ${style}`}
    >
      {label}
    </span>
  );
}
