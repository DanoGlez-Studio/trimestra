"use client";

import { formatDate, formatEUR, parseEUR } from "@trimestra/core";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Card } from "@/components/ui/card";
import { registerPayment } from "@/lib/actions/invoices";
import type { InvoiceView } from "@/lib/data";

const PAYMENT_METHODS = [
  "Transferencia",
  "Tarjeta (enlace de pago)",
  "Bizum",
  "PayPal",
  "Efectivo",
] as const;

const FIELD =
  "rounded border border-border-strong bg-surface px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action";
const FIELD_ERROR = "border-danger focus:border-danger";
const LABEL = "flex flex-col gap-1.5 text-[13px] font-medium text-ink";

/** Payments list with paid/pending totals and a “Registrar cobro” form for issued invoices. */
export function PaymentsPanel({
  invoice,
  demo,
  today,
  canRegister,
}: {
  invoice: InvoiceView;
  demo: boolean;
  today: string;
  canRegister: boolean;
}) {
  const { paid, due, totals, payments } = invoice;
  const progress = totals.total > 0 ? Math.min(100, (paid / totals.total) * 100) : 0;
  const sorted = [...payments].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <Card className="flex flex-col gap-3 p-[18px]">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">Cobros</h2>
        <span className="text-sm">
          <strong>{formatEUR(paid)}</strong> de {formatEUR(totals.total)}
        </span>
      </div>

      <div
        className="h-2 overflow-hidden rounded bg-surface-muted"
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progreso de cobro"
      >
        <div className="h-full bg-brand" style={{ width: `${progress}%` }} />
      </div>

      {sorted.length === 0 ? (
        <p className="border-t border-border pt-2.5 text-sm text-muted">Todavía no hay cobros registrados.</p>
      ) : (
        sorted.map((payment, index) => (
          <div
            key={payment.id}
            className="flex items-center justify-between gap-3 border-t border-border py-2.5 text-sm"
          >
            <span className="flex min-w-0 flex-col">
              <strong>Recibo {index + 1}</strong>
              <span className="text-[13px] text-muted">
                {formatDate(payment.date)} · {payment.method.toLowerCase()}
              </span>
            </span>
            <span className="shrink-0">{formatEUR(payment.amount)}</span>
          </div>
        ))
      )}

      {due > 0 && (
        <div className="flex items-center justify-between border-t border-dashed border-border-strong py-2.5 text-sm text-muted">
          <span>Pendiente</span>
          <span className="font-semibold text-[var(--chip-warn-fg)]">{formatEUR(due)}</span>
        </div>
      )}

      {canRegister && due > 0 && (
        <RegisterPaymentForm
          key={`${invoice.id}-${due}-${paid}`}
          invoiceId={invoice.id}
          due={due}
          today={today}
          demo={demo}
        />
      )}
    </Card>
  );
}

function RegisterPaymentForm({
  invoiceId,
  due,
  today,
  demo,
}: {
  invoiceId: string;
  due: number;
  today: string;
  demo: boolean;
}) {
  const baseId = useId();
  const router = useRouter();
  const [date, setDate] = useState(today);
  const [amountInput, setAmountInput] = useState(() => formatEUR(due, { symbol: false }));
  const [method, setMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submitPayment() {
    if (pending) return;
    setError(null);
    setNotice(null);

    const localErrors: Record<string, string> = {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      localErrors.date = "La fecha es obligatoria.";
    }
    const amount = parseEUR(amountInput);
    if (amount === null || amount <= 0) {
      localErrors.amount = "Introduce un importe válido.";
    }
    if (!method.trim()) {
      localErrors.method = "Elige una forma de cobro.";
    }
    setFieldErrors(localErrors);
    if (Object.keys(localErrors).length > 0) return;

    setPending(true);
    try {
      const result = await registerPayment({
        invoiceId,
        date,
        amount: amount!,
        method,
      });
      if (!result.ok) {
        setError(result.error);
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }
      setNotice("Cobro registrado.");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-3 border-t border-border pt-3"
      onSubmit={(event) => event.preventDefault()}
      noValidate
    >
      <h3 className="text-sm font-semibold text-ink">Registrar cobro</h3>

      <label className={LABEL}>
        Fecha
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-invalid={Boolean(fieldErrors.date)}
          aria-describedby={fieldErrors.date ? `${baseId}-date-error` : undefined}
          className={`${FIELD} ${fieldErrors.date ? FIELD_ERROR : ""}`}
        />
        {fieldErrors.date && (
          <span id={`${baseId}-date-error`} role="alert" className="text-[12px] font-normal text-danger">
            {fieldErrors.date}
          </span>
        )}
      </label>

      <label className={LABEL}>
        Importe
        <span className="flex rounded border border-border-strong bg-surface focus-within:border-action">
          <input
            inputMode="decimal"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            aria-invalid={Boolean(fieldErrors.amount)}
            aria-describedby={fieldErrors.amount ? `${baseId}-amount-error` : undefined}
            className={`min-w-0 flex-1 border-0 bg-transparent px-2.5 py-2.5 text-right text-sm outline-none ${
              fieldErrors.amount ? "text-danger" : "text-ink"
            }`}
          />
          <span className="px-2.5 py-2.5 text-muted">€</span>
        </span>
        {fieldErrors.amount && (
          <span id={`${baseId}-amount-error`} role="alert" className="text-[12px] font-normal text-danger">
            {fieldErrors.amount}
          </span>
        )}
      </label>

      <label className={LABEL}>
        Forma de cobro
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          aria-invalid={Boolean(fieldErrors.method)}
          className={`${FIELD} ${fieldErrors.method ? FIELD_ERROR : ""}`}
        >
          {PAYMENT_METHODS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        {fieldErrors.method && (
          <span role="alert" className="text-[12px] font-normal text-danger">
            {fieldErrors.method}
          </span>
        )}
      </label>

      {error && (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="m-0 text-sm text-success">
          {notice}
        </p>
      )}

      <DemoGuardButton
        demo={demo}
        variant="primary"
        className="w-full"
        title="El cobro no se registrará"
        message="En la demo no se guardan cobros. Crea tu cuenta para registrar pagos y llevar el control al día."
        onAction={() => void submitPayment()}
      >
        {pending ? "Guardando…" : "Registrar cobro"}
      </DemoGuardButton>
    </form>
  );
}
