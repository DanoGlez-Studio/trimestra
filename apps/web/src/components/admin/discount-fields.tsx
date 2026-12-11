"use client";

import { parseEUR } from "@trimestra/core";
import type { DiscountInput } from "@/lib/actions/schemas";
import { InputField, SelectField } from "./fields";

export interface DiscountForm {
  kind: DiscountInput["kind"];
  value: string;
  duration: DiscountInput["duration"];
  months: string;
}

export const EMPTY_DISCOUNT: DiscountForm = { kind: "percent", value: "", duration: "once", months: "3" };

/** Whole number typed by the person; null when empty, NaN when it is something else. */
export function parseCount(text: string): number | null {
  const clean = text.trim();
  if (!clean) return null;
  return /^\d+$/.test(clean) ? Number(clean) : Number.NaN;
}

/** Wrong values are sent as they are: the server answers with the message of each field. */
export function toDiscountInput({ kind, value, duration, months }: DiscountForm): DiscountInput {
  return {
    kind,
    value: (kind === "amount" ? parseEUR(value) : parseCount(value.replace("%", ""))) ?? Number.NaN,
    duration,
    months: duration === "repeating" ? parseCount(months) : null,
  };
}

/** How much and for how long. Shared by the discount of one person and the codes. */
export function DiscountFields({
  form,
  errors,
  onChange,
}: {
  form: DiscountForm;
  errors: Record<string, string>;
  onChange: (changes: Partial<DiscountForm>) => void;
}) {
  return (
    <div className="grid grid-cols-2 items-start gap-3.5 max-sm:grid-cols-1">
      <SelectField
        label="Tipo"
        value={form.kind}
        onChange={(e) => onChange({ kind: e.target.value as DiscountForm["kind"], value: "" })}
      >
        <option value="percent">Porcentaje</option>
        <option value="amount">Importe fijo</option>
      </SelectField>
      <InputField
        label={form.kind === "percent" ? "Descuento (%)" : "Descuento (€)"}
        inputMode="decimal"
        placeholder={form.kind === "percent" ? "20" : "3,00"}
        value={form.value}
        error={errors.value}
        onChange={(e) => onChange({ value: e.target.value })}
      />
      <SelectField
        label="Duración"
        value={form.duration}
        hint={
          form.duration === "once"
            ? "Se aplica al primer cobro que no sea gratis."
            : form.duration === "repeating"
              ? "Los meses cuentan desde que se aplica, también durante la prueba."
              : undefined
        }
        onChange={(e) => onChange({ duration: e.target.value as DiscountForm["duration"] })}
      >
        <option value="once">Un solo cobro</option>
        <option value="repeating">Varios meses</option>
        <option value="forever">Siempre</option>
      </SelectField>
      {form.duration === "repeating" && (
        <InputField
          label="Meses"
          inputMode="numeric"
          value={form.months}
          error={errors.months}
          onChange={(e) => onChange({ months: e.target.value })}
        />
      )}
    </div>
  );
}
