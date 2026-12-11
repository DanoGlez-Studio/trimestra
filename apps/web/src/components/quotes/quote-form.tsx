"use client";

import {
  REGIONS,
  IRPF_RATES,
  computeInvoiceTotals,
  findRate,
  formatEUR,
  parseEUR,
} from "@trimestra/core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createQuote } from "@/lib/actions/records";
import type { QuoteInput } from "@/lib/actions/schemas";
import type { Client, Profile } from "@/lib/data";

const FIELD =
  "rounded border border-border-strong bg-surface px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action";
const FIELD_ERROR = "border-danger focus:border-danger";
const LABEL = "flex flex-col gap-1.5 text-[13px] font-medium text-ink";

const DEMO_TITLE = "Este presupuesto no se guardará";
const DEMO_MESSAGE =
  "En la demo los cambios no se persisten. Crea tu cuenta para emitir y guardar presupuestos de verdad.";

interface DraftLine {
  id: string;
  description: string;
  quantityInput: string;
  unitPriceInput: string;
}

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

function parseQuantity(input: string): number | null {
  const cleaned = input.trim().replace(",", ".");
  if (!cleaned || !/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

function lineFieldError(
  fieldErrors: Record<string, string>,
  index: number,
  field: "description" | "quantity" | "unitPrice",
): string | undefined {
  return fieldErrors[`lines.${index}.${field}`];
}

/** New-quote form with live totals; saves via createQuote. */
export function QuoteForm({
  profile,
  clients,
  initialDate,
  initialValidUntil,
  demo,
}: {
  profile: Profile;
  clients: Client[];
  initialDate: string;
  initialValidUntil: string;
  demo: boolean;
}) {
  const region = REGIONS[profile.region];
  const baseId = useId();
  const router = useRouter();

  const [clientId, setClientId] = useState("");
  const [date, setDate] = useState(initialDate);
  const [validUntil, setValidUntil] = useState(initialValidUntil);
  const [lines, setLines] = useState<DraftLine[]>(() => [createLine()]);
  const [taxRateId, setTaxRateId] = useState(region.defaultRateId);
  const [irpfPercent, setIrpfPercent] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const taxRate = region.rates.find((rate) => rate.id === taxRateId) ?? findRate(profile.region, region.defaultRateId);

  const numericLines = lines.map((line) => {
    const qty = parseQuantity(line.quantityInput);
    const price = parseEUR(line.unitPriceInput);
    return {
      description: line.description.trim(),
      quantity: qty !== null && qty > 0 ? qty : 0,
      unitPrice: price !== null && price >= 0 ? price : 0,
    };
  });

  const totals = computeInvoiceTotals({
    lines: numericLines,
    taxPercent: taxRate.percent,
    irpfPercent,
  });

  function updateLine(id: string, patch: Partial<DraftLine>) {
    setLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  }

  function removeLine(id: string) {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((line) => line.id !== id)));
  }

  async function save() {
    if (pending) return;
    setPending(true);
    setError(null);
    setSuccess(null);
    setFieldErrors({});

    const builtLines: QuoteInput["lines"] = [];
    for (const line of lines) {
      const qty = parseQuantity(line.quantityInput);
      const price = parseEUR(line.unitPriceInput);
      builtLines.push({
        description: line.description.trim(),
        quantity: qty ?? 0,
        unitPrice: price ?? 0,
      });
    }

    const input: QuoteInput = {
      clientId,
      date,
      validUntil,
      lines: builtLines,
      taxRateId,
      irpfPercent,
    };

    const result = await createQuote(input);
    if (!result.ok) {
      setPending(false);
      setError(result.error);
      if (result.fieldErrors) setFieldErrors(result.fieldErrors);
      return;
    }

    setSuccess(`Presupuesto ${result.data.number} guardado.`);
    router.push("/app/presupuestos");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/app/presupuestos" className="text-sm text-muted no-underline hover:text-ink">
          ← Presupuestos
        </Link>
        <div className="ml-auto flex flex-wrap gap-2">
          <DemoGuardButton
            demo={demo}
            variant="primary"
            title={DEMO_TITLE}
            message={DEMO_MESSAGE}
            onAction={() => {
              void save();
            }}
          >
            {pending ? "Guardando…" : "Guardar presupuesto"}
          </DemoGuardButton>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex gap-2.5 rounded border border-border border-l-[3px] border-l-danger bg-surface px-4 py-3.5 text-sm"
        >
          <strong className="text-danger">{error}</strong>
        </div>
      ) : null}
      {success ? (
        <p role="status" className="m-0 text-sm text-success">
          {success}
        </p>
      ) : null}

      <form
        className="flex min-w-0 flex-1 flex-col gap-[18px]"
        onSubmit={(event) => event.preventDefault()}
        noValidate
      >
        <Card className="grid grid-cols-1 gap-3.5 p-[18px] sm:grid-cols-3">
          <label className={`${LABEL} sm:col-span-3`}>
            Cliente
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              aria-invalid={Boolean(fieldErrors.clientId)}
              aria-describedby={fieldErrors.clientId ? `${baseId}-client-error` : undefined}
              className={`${FIELD} ${fieldErrors.clientId ? FIELD_ERROR : ""}`}
            >
              <option value="">Selecciona un cliente</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name} · {client.nif}
                </option>
              ))}
            </select>
            {fieldErrors.clientId ? (
              <FieldError id={`${baseId}-client-error`}>{fieldErrors.clientId}</FieldError>
            ) : null}
          </label>

          <label className={LABEL}>
            Fecha
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-invalid={Boolean(fieldErrors.date)}
              className={`${FIELD} ${fieldErrors.date ? FIELD_ERROR : ""}`}
            />
            {fieldErrors.date ? <FieldError>{fieldErrors.date}</FieldError> : null}
          </label>

          <label className={LABEL}>
            Válido hasta
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              aria-invalid={Boolean(fieldErrors.validUntil)}
              className={`${FIELD} ${fieldErrors.validUntil ? FIELD_ERROR : ""}`}
            />
            {fieldErrors.validUntil ? <FieldError>{fieldErrors.validUntil}</FieldError> : null}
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

          {fieldErrors.lines ? <FieldError>{fieldErrors.lines}</FieldError> : null}

          <ul className="flex flex-col gap-2">
            {lines.map((line, index) => {
              const descErr = lineFieldError(fieldErrors, index, "description");
              const qtyErr = lineFieldError(fieldErrors, index, "quantity");
              const priceErr = lineFieldError(fieldErrors, index, "unitPrice");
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
                        aria-invalid={Boolean(descErr)}
                        className={`${FIELD} min-w-0 ${descErr ? FIELD_ERROR : ""}`}
                      />
                      {descErr ? <FieldError>{descErr}</FieldError> : null}
                    </div>
                    <div className="flex flex-col gap-1">
                      <input
                        aria-label="Cantidad"
                        inputMode="decimal"
                        value={line.quantityInput}
                        onChange={(e) => updateLine(line.id, { quantityInput: e.target.value })}
                        aria-invalid={Boolean(qtyErr)}
                        className={`${FIELD} text-right ${qtyErr ? FIELD_ERROR : ""}`}
                      />
                      {qtyErr ? <FieldError>{qtyErr}</FieldError> : null}
                    </div>
                    <div className="flex flex-col gap-1">
                      <input
                        aria-label="Precio"
                        inputMode="decimal"
                        placeholder="0,00"
                        value={line.unitPriceInput}
                        onChange={(e) => updateLine(line.id, { unitPriceInput: e.target.value })}
                        aria-invalid={Boolean(priceErr)}
                        className={`${FIELD} text-right ${priceErr ? FIELD_ERROR : ""}`}
                      />
                      {priceErr ? <FieldError>{priceErr}</FieldError> : null}
                    </div>
                    <div className="flex h-[42px] items-center justify-end text-sm font-semibold text-ink">
                      {formatEUR(lineTotal)}
                    </div>
                    <button
                      type="button"
                      aria-label="Quitar línea"
                      disabled={lines.length <= 1}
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
            onClick={() => setLines((prev) => [...prev, createLine()])}
          >
            Añadir línea
          </Button>
        </Card>

        <Card className="flex flex-col gap-3.5 p-[18px] sm:flex-row sm:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-3.5">
            <h2 className="text-[15px] font-semibold text-ink">Impuestos</h2>

            <label className={LABEL}>
              Tipo impositivo ({region.tax})
              <select
                value={taxRateId}
                onChange={(e) => setTaxRateId(e.target.value)}
                aria-invalid={Boolean(fieldErrors.taxRateId)}
                className={`${FIELD} ${fieldErrors.taxRateId ? FIELD_ERROR : ""}`}
              >
                {region.rates.map((rate) => (
                  <option key={rate.id} value={rate.id}>
                    {rate.label}
                  </option>
                ))}
              </select>
              {fieldErrors.taxRateId ? <FieldError>{fieldErrors.taxRateId}</FieldError> : null}
            </label>

            {taxRate.exemptionNote ? (
              <p className="rounded bg-surface-muted px-3 py-2 text-[13px] text-muted italic">
                {taxRate.exemptionNote}
              </p>
            ) : null}

            <label className={LABEL}>
              Retención IRPF
              <select
                value={irpfPercent}
                onChange={(e) => setIrpfPercent(Number(e.target.value))}
                aria-invalid={Boolean(fieldErrors.irpfPercent)}
                className={`${FIELD} ${fieldErrors.irpfPercent ? FIELD_ERROR : ""}`}
              >
                {IRPF_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate === 0 ? "Sin retención" : `${rate} %`}
                  </option>
                ))}
              </select>
              {fieldErrors.irpfPercent ? <FieldError>{fieldErrors.irpfPercent}</FieldError> : null}
            </label>
          </div>

          <aside className="w-full shrink-0 rounded bg-surface-muted p-4 sm:w-[240px]">
            <dl className="m-0 flex flex-col gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Base</dt>
                <dd className="m-0 font-medium text-ink">{formatEUR(totals.base)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{taxRate.label}</dt>
                <dd className="m-0 font-medium text-ink">{formatEUR(totals.tax)}</dd>
              </div>
              {irpfPercent > 0 ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">IRPF {irpfPercent}%</dt>
                  <dd className="m-0 font-medium text-ink">−{formatEUR(totals.irpf)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-3 border-t border-border pt-2">
                <dt className="font-semibold text-ink">Total</dt>
                <dd className="m-0 text-base font-bold text-ink">{formatEUR(totals.total)}</dd>
              </div>
            </dl>
          </aside>
        </Card>
      </form>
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
