import { Chip, type ChipTone } from "@/components/ui/status-chip";

const STATUS: Record<string, { label: string; tone: ChipTone }> = {
  trialing: { label: "En prueba", tone: "info" },
  active: { label: "Activa", tone: "ok" },
  past_due: { label: "Pago fallido", tone: "danger" },
  unpaid: { label: "Impagada", tone: "danger" },
  canceled: { label: "Cancelada", tone: "neutral" },
  incomplete: { label: "Sin completar", tone: "warn" },
  incomplete_expired: { label: "Sin completar", tone: "neutral" },
  paused: { label: "En pausa", tone: "warn" },
};

/** Stripe status in words. */
export function SubscriptionStatusChip({ status }: { status: string }) {
  const { label, tone } = STATUS[status] ?? { label: status, tone: "neutral" as const };
  return <Chip tone={tone}>{label}</Chip>;
}
