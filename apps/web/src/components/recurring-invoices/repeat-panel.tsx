"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Field, TextInput, TextSelect } from "@/components/settings/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createRecurringInvoice } from "@/lib/actions/recurring";
import { FREQUENCY_LABEL, nextOccurrence, type Frequency } from "@/lib/jobs/schedule";

const MODES = [
  { id: "draft", label: "Dejarla como borrador para revisarla" },
  { id: "issue", label: "Emitirla" },
  { id: "send", label: "Emitirla y enviarla por email al cliente" },
] as const;

/** Makes this invoice again every month, quarter or year. */
export function RepeatPanel({
  invoiceId,
  invoiceDate,
  today,
  demo,
  available,
}: {
  invoiceId: string;
  invoiceDate: string;
  today: string;
  demo: boolean;
  /** The plan includes recurring invoices. */
  available: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const suggested = (f: Frequency) => {
    let date = nextOccurrence(invoiceDate, f, Number(invoiceDate.slice(8, 10)));
    while (date < today) date = nextOccurrence(date, f, Number(invoiceDate.slice(8, 10)));
    return date;
  };
  const [firstDate, setFirstDate] = useState(() => suggested("monthly"));
  const [endDate, setEndDate] = useState("");
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("draft");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  async function save() {
    if (pending) return;
    setPending(true);
    setError(null);
    setFieldErrors({});
    const result = await createRecurringInvoice({ invoiceId, frequency, firstDate, endDate: endDate || null, mode });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fieldErrors ?? {});
      return;
    }
    setDone(true);
    setOpen(false);
    router.refresh();
  }

  return (
    <Card className="flex flex-col gap-3 p-[18px]">
      <h2 className="text-base font-semibold">Repetir esta factura</h2>
      {!available ? (
        <span className="text-[13px] text-muted">
          Con el plan Pro, Trimestra la crea sola cada mes, trimestre o año.
        </span>
      ) : done ? (
        <span role="status" className="text-[13px] text-ink">
          Hecho. La verás en{" "}
          <Link href="/app/facturas/recurrentes" className="font-semibold text-link">
            Facturas recurrentes
          </Link>
          .
        </span>
      ) : !open ? (
        <>
          <span className="text-[13px] text-muted">Trimestra la crea sola cada mes, trimestre o año, con el mismo cliente e importes.</span>
          <DemoGuardButton
            demo={demo}
            variant="secondary"
            className="self-start"
            title="No se repetirá"
            message="En la demo no se guardan cambios. Crea tu cuenta para programar facturas recurrentes."
            onAction={() => setOpen(true)}
          >
            Programar
          </DemoGuardButton>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <Field label="Cada cuánto">
            <TextSelect
              value={frequency}
              onChange={(event) => {
                const next = event.target.value as Frequency;
                setFrequency(next);
                setFirstDate(suggested(next));
              }}
            >
              {(Object.keys(FREQUENCY_LABEL) as Frequency[]).map((f) => (
                <option key={f} value={f}>
                  {FREQUENCY_LABEL[f]}
                </option>
              ))}
            </TextSelect>
          </Field>
          <Field label="Primera factura" error={fieldErrors.firstDate}>
            <TextInput type="date" min={today} value={firstDate} onChange={(event) => setFirstDate(event.target.value)} invalid={Boolean(fieldErrors.firstDate)} />
          </Field>
          <Field label="Hasta (opcional)" error={fieldErrors.endDate}>
            <TextInput type="date" min={firstDate} value={endDate} onChange={(event) => setEndDate(event.target.value)} invalid={Boolean(fieldErrors.endDate)} />
          </Field>
          <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
            <legend className="mb-1.5 text-[13px] font-medium">Cuando toque</legend>
            {MODES.map((option) => (
              <label key={option.id} className="flex items-center gap-2 text-sm">
                <input type="radio" name="mode" checked={mode === option.id} onChange={() => setMode(option.id)} />
                {option.label}
              </label>
            ))}
            {fieldErrors.mode ? <span className="text-sm text-danger">{fieldErrors.mode}</span> : null}
          </fieldset>
          {error ? (
            <p role="alert" className="m-0 text-sm text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button onClick={save} disabled={pending}>
              {pending ? "Guardando…" : "Guardar"}
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
