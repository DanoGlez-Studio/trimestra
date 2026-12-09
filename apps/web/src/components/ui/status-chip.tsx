import { INVOICE_STATUS_LABEL, type InvoiceStatus, QUOTE_STATUS_LABEL, type QuoteStatus } from "@trimestra/core";

export type ChipTone = "neutral" | "info" | "warn" | "ok" | "danger";

const TONES: Record<ChipTone, string> = {
  neutral: "bg-[var(--chip-neutral-bg)] text-[var(--chip-neutral-fg)]",
  info: "bg-[var(--chip-info-bg)] text-[var(--chip-info-fg)]",
  warn: "bg-[var(--chip-warn-bg)] text-[var(--chip-warn-fg)]",
  ok: "bg-[var(--chip-ok-bg)] text-[var(--chip-ok-fg)]",
  danger: "bg-[var(--chip-danger-bg)] text-[var(--chip-danger-fg)]",
};

export function Chip({
  tone = "neutral",
  strike = false,
  children,
}: {
  tone?: ChipTone;
  strike?: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded px-2 py-[3px] text-xs font-semibold ${TONES[tone]} ${
        strike ? "line-through" : ""
      }`}
    >
      {children}
    </span>
  );
}

const INVOICE_TONE: Record<InvoiceStatus, ChipTone> = {
  draft: "neutral",
  issued: "info",
  partially_paid: "warn",
  paid: "ok",
  overdue: "danger",
  void: "neutral",
};

export function InvoiceStatusChip({ status }: { status: InvoiceStatus }) {
  return (
    <Chip tone={INVOICE_TONE[status]} strike={status === "void"}>
      {INVOICE_STATUS_LABEL[status]}
    </Chip>
  );
}

const QUOTE_TONE: Record<QuoteStatus, ChipTone> = {
  draft: "neutral",
  sent: "info",
  accepted: "ok",
  rejected: "danger",
  expired: "neutral",
};

export function QuoteStatusChip({ status }: { status: QuoteStatus }) {
  return <Chip tone={QUOTE_TONE[status]}>{QUOTE_STATUS_LABEL[status]}</Chip>;
}
