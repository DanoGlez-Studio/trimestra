"use client";

import {
  REGIONS,
  IRPF_RATES,
  computeInvoiceTotals,
  findDocumentRate,
  findRate,
  formatEUR,
  isRateOfRegion,
  type InvoiceLine,
} from "@trimestra/core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createInvoice, updateDraftInvoice, issueInvoice } from "@/lib/actions/invoices";
import type { Client, Profile } from "@/lib/data";
import { InvoicePreview } from "./invoice-preview";
import {
  countValidationErrors,
  mapFieldErrors,
  toInvoiceInput,
  toInvoiceLines,
  validateInvoiceForm,
  type DraftLine,
  type InvoiceValidationErrors,
} from "./validation";

const PAYMENT_METHODS = [
  "Transferencia",
  "Tarjeta (enlace de pago)",
  "Bizum",
  "PayPal",
  "Efectivo",
] as const;

const DEMO_TITLE = "Esta factura no se guardará";
const DEMO_MESSAGE =
  "En la demo los cambios no se persisten. Crea tu cuenta para emitir y guardar facturas de verdad.";

const FIELD =
  "rounded border border-border-strong bg-surface px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action";
const FIELD_ERROR = "border-danger focus:border-danger";
const LABEL = "flex flex-col gap-1.5 text-[13px] font-medium text-ink";

/** Stable, deterministic line keys (crypto.randomUUID would block prerendering). */
let lineSeq = 0;

function createLine(partial?: Partial<DraftLine>): DraftLine {
  return {
    id: `line-${++lineSeq}`,
    description: "",
    quantityInput: "1",
    unitPriceInput: "",
    ...partial,
  };
}

function emptyErrors(): InvoiceValidationErrors {
  return { lineErrors: {} };
}

function draftLinesFromInvoice(lines: readonly InvoiceLine[]): DraftLine[] {
  if (lines.length === 0) return [createLine()];
  return lines.map((line) =>
    createLine({
      description: line.description,
      quantityInput: String(line.quantity).replace(".", ","),
      unitPriceInput: formatEUR(line.unitPrice, { symbol: false }),
    }),
  );
}

export interface InvoiceFormDefaults {
  clientId?: string;
  date: string;
  dueDate: string;
  lines?: readonly InvoiceLine[];
  taxRateId?: string;
  irpfPercent?: number;
  paymentMethod?: string;
  notes?: string;
}

export interface InvoiceFormProps {
  profile: Profile;
  clients: Client[];
  /** Preview only; the real number is assigned when issuing. */
  previewNumber: string;
  defaults: InvoiceFormDefaults;
  demo: boolean;
  /** When set, saves with updateDraftInvoice instead of createInvoice. */
  invoiceId?: string;
}

/** Create/edit invoice form with live totals, inline validation and A4 preview. */
export function InvoiceForm({
  profile,
  clients,
  previewNumber,
  defaults,
  demo,
  invoiceId,
}: InvoiceFormProps) {
  const region = REGIONS[profile.region];
  const baseId = useId();
  const router = useRouter();

  const paymentOptions = (() => {
    const methods: string[] = [...PAYMENT_METHODS];
    if (defaults.paymentMethod && !methods.includes(defaults.paymentMethod)) {
      methods.unshift(defaults.paymentMethod);
    }
    return methods;
  })();

  const [clientId, setClientId] = useState(defaults.clientId ?? "");
  const [date, setDate] = useState(defaults.date);
  const [dueDate, setDueDate] = useState(defaults.dueDate);
  const [lines, setLines] = useState<DraftLine[]>(() => draftLinesFromInvoice(defaults.lines ?? []));
  const [taxRateId, setTaxRateId] = useState(
    defaults.taxRateId && isRateOfRegion(profile.region, defaults.taxRateId) ? defaults.taxRateId : region.defaultRateId,
  );
  /** Set when the draft was made with the tax of another region, so it has to be chosen again. */
  const previousRate =
    defaults.taxRateId && !isRateOfRegion(profile.region, defaults.taxRateId) ? findDocumentRate(defaults.taxRateId) : null;
  const [irpfPercent, setIrpfPercent] = useState(defaults.irpfPercent ?? 0);
  const [paymentMethod, setPaymentMethod] = useState(
    defaults.paymentMethod && paymentOptions.includes(defaults.paymentMethod)
      ? defaults.paymentMethod
      : (defaults.paymentMethod ?? PAYMENT_METHODS[0]),
  );
  const [notes, setNotes] = useState(defaults.notes ?? "");
  const [errors, setErrors] = useState<InvoiceValidationErrors>(emptyErrors);
  const [showErrors, setShowErrors] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState<"draft" | "issue" | null>(null);

  const selectedClient = clients.find((c) => c.id === clientId);
  const taxRate = region.rates.find((rate) => rate.id === taxRateId) ?? findRate(profile.region, region.defaultRateId);
  const invoiceLines = toInvoiceLines(lines);
  const totals = computeInvoiceTotals({
    lines: invoiceLines,
    taxPercent: taxRate.percent,
    irpfPercent,
  });

  const visibleErrors = showErrors ? errors : emptyErrors();
  const errorCount = showErrors ? countValidationErrors(errors) : 0;

  function runValidation(): boolean {
    const next = validateInvoiceForm({ clientId, date, dueDate, lines });
    setErrors(next);
    setShowErrors(true);
    setFormError(null);
    return countValidationErrors(next) === 0;
  }

  function updateLine(id: string, patch: Partial<DraftLine>) {
    setLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  }

  function removeLine(id: string) {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((line) => line.id !== id)));
  }

  async function save(mode: "draft" | "issue") {
    if (pending) return;
    const input = toInvoiceInput({
      clientId,
      date,
      dueDate,
      lines,
      taxRateId,
      irpfPercent,
      paymentMethod,
      notes,
    });
    if (!input) {
      runValidation();
      return;
    }

    setPending(mode);
    setFormError(null);

    try {
      if (invoiceId) {
        const updated = await updateDraftInvoice(invoiceId, input);
        if (!updated.ok) {
          setFormError(updated.error);
          if (updated.fieldErrors) {
            setErrors(mapFieldErrors(updated.fieldErrors, lines));
            setShowErrors(true);
          }
          return;
        }
        if (mode === "issue") {
          const issued = await issueInvoice(invoiceId);
          if (!issued.ok) {
            setFormError(issued.error);
            return;
          }
        }
        router.push(`/app/facturas/${invoiceId}`);
        router.refresh();
        return;
      }

      const created = await createInvoice(input, { issue: mode === "issue" });
      if (!created.ok) {
        setFormError(created.error);
        if (created.fieldErrors) {
          setErrors(mapFieldErrors(created.fieldErrors, lines));
          setShowErrors(true);
        }
        return;
      }
      router.push(`/app/facturas/${created.data.id}`);
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/app/facturas" className="text-sm text-muted no-underline hover:text-ink">
          ← Facturas
        </Link>
        <span className="hidden text-[13px] text-muted sm:inline">
          Número provisional · se asigna al emitir
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          <ValidatedDemoGuard
            demo={demo}
            variant="secondary"
            title={DEMO_TITLE}
            message={DEMO_MESSAGE}
            onValidate={() => !pending && runValidation()}
            onAction={() => void save("draft")}
          >
            {pending === "draft" ? "Guardando…" : "Guardar borrador"}
          </ValidatedDemoGuard>
          <ValidatedDemoGuard
            demo={demo}
            variant="primary"
            title={DEMO_TITLE}
            message={DEMO_MESSAGE}
            onValidate={() => !pending && runValidation()}
            onAction={() => void save("issue")}
          >
            {pending === "issue" ? "Emitiendo…" : "Emitir factura"}
          </ValidatedDemoGuard>
        </div>
      </div>

      {(errorCount > 0 || formError) && (
        <div
          role="alert"
          className="flex flex-col gap-1 rounded border border-border border-l-[3px] border-l-danger bg-surface px-4 py-3.5 text-sm"
        >
          {formError ? (
            <strong className="text-danger">{formError}</strong>
          ) : (
            <strong className="text-danger">
              Revisa {errorCount} {errorCount === 1 ? "campo" : "campos"}
            </strong>
          )}
          {errorCount > 0 && (
            <span className="text-muted">
              El formulario marca cada error en su campo y no borra lo ya escrito.
            </span>
          )}
        </div>
      )}

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <form
          className="flex min-w-0 flex-1 flex-col gap-[18px]"
          onSubmit={(event) => event.preventDefault()}
          noValidate
        >
          <Card className="grid grid-cols-1 gap-3.5 p-[18px] sm:grid-cols-3">
            <label className={`${LABEL} sm:col-span-3`}>
              Cliente
              <span className="flex gap-2">
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  aria-invalid={Boolean(visibleErrors.clientId)}
                  aria-describedby={visibleErrors.clientId ? `${baseId}-client-error` : undefined}
                  className={`${FIELD} min-w-0 flex-1 ${visibleErrors.clientId ? FIELD_ERROR : ""}`}
                >
                  <option value="">Selecciona un cliente</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name} · {client.nif}
                    </option>
                  ))}
                </select>
                <DemoGuardButton
                  demo={demo}
                  variant="secondary"
                  className="shrink-0 px-3"
                  title="Este cliente no se guardará"
                  message="En la demo no se crean clientes. Crea tu cuenta para gestionar tu agenda de verdad."
                >
                  Nuevo cliente
                </DemoGuardButton>
              </span>
              {visibleErrors.clientId && (
                <FieldError id={`${baseId}-client-error`}>{visibleErrors.clientId}</FieldError>
              )}
            </label>

            <label className={LABEL}>
              Serie y número
              <input
                value={previewNumber}
                readOnly
                aria-describedby={`${baseId}-number-hint`}
                className={`${FIELD} font-mono text-muted`}
              />
              <span id={`${baseId}-number-hint`} className="text-[12px] font-normal text-muted">
                Se asigna al emitir
              </span>
            </label>

            <label className={LABEL}>
              Fecha
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-invalid={Boolean(visibleErrors.date)}
                className={`${FIELD} ${visibleErrors.date ? FIELD_ERROR : ""}`}
              />
              {visibleErrors.date && <FieldError>{visibleErrors.date}</FieldError>}
            </label>

            <label className={LABEL}>
              Vencimiento
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                aria-invalid={Boolean(visibleErrors.dueDate)}
                className={`${FIELD} ${visibleErrors.dueDate ? FIELD_ERROR : ""}`}
              />
              {visibleErrors.dueDate && <FieldError>{visibleErrors.dueDate}</FieldError>}
            </label>
          </Card>

          <Card className="@container flex flex-col gap-2.5 p-[18px]">
            <h2 className="text-[15px] font-semibold text-ink">Conceptos</h2>

            <div className="hidden grid-cols-[minmax(0,1fr)_70px_110px_110px_32px] gap-2 text-[12px] tracking-wide text-muted uppercase @xl:grid">
              <span>Descripción</span>
              <span className="text-right">Cant.</span>
              <span className="text-right">Precio</span>
              <span className="text-right">Total</span>
              <span />
            </div>

            {visibleErrors.linesEmpty && <FieldError>{visibleErrors.linesEmpty}</FieldError>}

            <ul className="flex flex-col gap-2">
              {lines.map((line, index) => {
                const lineErr = visibleErrors.lineErrors[line.id];
                const lineTotal = totals.lineTotals[index] ?? 0;
                return (
                  <li key={line.id} className="flex flex-col gap-1">
                    <div className="grid grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)_32px] items-start gap-2 @xl:grid-cols-[minmax(0,1fr)_70px_110px_110px_32px]">
                      <div className="col-span-full flex min-w-0 flex-col gap-1 @xl:col-span-1">
                        <input
                          aria-label="Descripción"
                          placeholder="Descripción"
                          value={line.description}
                          onChange={(e) => updateLine(line.id, { description: e.target.value })}
                          aria-invalid={Boolean(lineErr?.description)}
                          className={`${FIELD} min-w-0 ${lineErr?.description ? FIELD_ERROR : ""}`}
                        />
                        {lineErr?.description && <FieldError>{lineErr.description}</FieldError>}
                      </div>
                      <div className="flex flex-col gap-1">
                        <input
                          aria-label="Cantidad"
                          inputMode="decimal"
                          value={line.quantityInput}
                          onChange={(e) => updateLine(line.id, { quantityInput: e.target.value })}
                          aria-invalid={Boolean(lineErr?.quantity)}
                          className={`${FIELD} text-right ${lineErr?.quantity ? FIELD_ERROR : ""}`}
                        />
                        {lineErr?.quantity && <FieldError>{lineErr.quantity}</FieldError>}
                      </div>
                      <div className="flex flex-col gap-1">
                        <input
                          aria-label="Precio"
                          inputMode="decimal"
                          placeholder="0,00"
                          value={line.unitPriceInput}
                          onChange={(e) => updateLine(line.id, { unitPriceInput: e.target.value })}
                          aria-invalid={Boolean(lineErr?.unitPrice)}
                          className={`${FIELD} text-right ${lineErr?.unitPrice ? FIELD_ERROR : ""}`}
                        />
                        {lineErr?.unitPrice && <FieldError>{lineErr.unitPrice}</FieldError>}
                      </div>
                      <div className="flex h-[42px] items-center justify-end text-sm font-semibold text-ink">
                        {formatEUR(lineTotal)}
                      </div>
                      <button
                        type="button"
                        aria-label="Quitar línea"
                        disabled={lines.length <= 1 || Boolean(pending)}
                        onClick={() => removeLine(line.id)}
                        className="flex h-[42px] items-center justify-center text-lg text-muted disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        ×
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <Button
              type="button"
              variant="secondary"
              className="min-h-10 self-start border-dashed"
              disabled={Boolean(pending)}
              onClick={() => setLines((prev) => [...prev, createLine()])}
            >
              Añadir línea
            </Button>
          </Card>

          <Card className="flex flex-col gap-3.5 p-[18px]">
            <h2 className="text-[15px] font-semibold text-ink">Impuestos</h2>

            <label className={LABEL}>
              Tipo impositivo ({region.tax})
              <select
                value={taxRateId}
                onChange={(e) => setTaxRateId(e.target.value)}
                aria-invalid={Boolean(visibleErrors.taxRateId)}
                className={`${FIELD} ${visibleErrors.taxRateId ? FIELD_ERROR : ""}`}
              >
                {region.rates.map((rate) => (
                  <option key={rate.id} value={rate.id}>
                    {rate.label}
                  </option>
                ))}
              </select>
              {visibleErrors.taxRateId && <FieldError>{visibleErrors.taxRateId}</FieldError>}
            </label>

            {previousRate && (
              <p role="status" className="rounded bg-surface-muted px-3 py-2 text-[13px] text-ink">
                Este borrador llevaba {previousRate.label}. Tu región fiscal usa {region.tax}: revisa el tipo antes de
                emitir.
              </p>
            )}

            {taxRate.exemptionNote && (
              <p className="rounded bg-surface-muted px-3 py-2 text-[13px] text-muted italic">
                {taxRate.exemptionNote}
              </p>
            )}

            <label className={LABEL}>
              Retención IRPF
              <select
                value={irpfPercent}
                onChange={(e) => setIrpfPercent(Number(e.target.value))}
                aria-invalid={Boolean(visibleErrors.irpfPercent)}
                className={`${FIELD} ${visibleErrors.irpfPercent ? FIELD_ERROR : ""}`}
              >
                {IRPF_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate === 0 ? "Sin retención" : `${rate} %`}
                  </option>
                ))}
              </select>
              {visibleErrors.irpfPercent ? (
                <FieldError>{visibleErrors.irpfPercent}</FieldError>
              ) : (
                <span className="text-[13px] font-normal text-muted">
                  Aplicable a clientes empresa o profesionales
                </span>
              )}
            </label>
          </Card>

          <Card className="grid grid-cols-1 gap-3.5 p-[18px] sm:grid-cols-2">
            <label className={LABEL}>
              Forma de pago
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                aria-invalid={Boolean(visibleErrors.paymentMethod)}
                className={`${FIELD} ${visibleErrors.paymentMethod ? FIELD_ERROR : ""}`}
              >
                {paymentOptions.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
              {visibleErrors.paymentMethod && <FieldError>{visibleErrors.paymentMethod}</FieldError>}
            </label>

            <label className={`${LABEL} sm:col-span-2`}>
              Notas para el cliente
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                aria-invalid={Boolean(visibleErrors.notes)}
                className={`${FIELD} resize-y ${visibleErrors.notes ? FIELD_ERROR : ""}`}
              />
              {visibleErrors.notes && <FieldError>{visibleErrors.notes}</FieldError>}
            </label>
          </Card>
        </form>

        <div className="min-w-0 w-full lg:w-[min(100%,460px)] lg:shrink-0">
          <InvoicePreview
            profile={profile}
            client={selectedClient}
            number={previewNumber}
            date={date}
            dueDate={dueDate}
            lines={invoiceLines}
            totals={totals}
            taxLabel={taxRate.label}
            irpfPercent={irpfPercent}
            exemptionNote={taxRate.exemptionNote ?? ""}
            paymentMethod={paymentMethod}
            notes={notes}
          />
        </div>
      </div>
    </div>
  );
}

function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <span id={id} role="alert" className="text-[12px] font-normal text-danger">
      {children}
    </span>
  );
}

/** Runs validation in capture phase so DemoGuardButton only opens when the form is valid. */
function ValidatedDemoGuard({
  demo,
  title,
  message,
  variant,
  children,
  onValidate,
  onAction,
}: {
  demo: boolean;
  title: string;
  message: string;
  variant: "primary" | "secondary";
  children: ReactNode;
  onValidate: () => boolean;
  onAction?: () => void;
}) {
  return (
    <span
      className="inline-flex"
      onClickCapture={(event) => {
        if (!onValidate()) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <DemoGuardButton demo={demo} title={title} message={message} variant={variant} onAction={onAction}>
        {children}
      </DemoGuardButton>
    </span>
  );
}
