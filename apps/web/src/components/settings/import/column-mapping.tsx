"use client";

import { useState } from "react";
import type { ImportKind } from "@/lib/import/drafts";
import { guessMapping, missingFields, TABLE_FIELDS, type Mapping, type Table } from "@/lib/import/table-sheet";
import { Field, TextSelect } from "../field";

export const KIND_LABELS: Record<ImportKind, string> = {
  invoices: "Facturas",
  quotes: "Presupuestos",
  expenses: "Gastos",
  clients: "Clientes",
};

/** What a list contains and which column is each thing, already filled in when the headers are known. */
export function ColumnMapping({ table, onChange }: { table: Table; onChange: (table: Table) => void }) {
  const missing = missingFields(table);
  const [open, setOpen] = useState(missing.length > 0);

  function assign(field: string, value: string) {
    const mapping: Record<string, number> = { ...table.mapping };
    if (value === "") delete mapping[field];
    else mapping[field] = Number(value);
    onChange({ ...table, mapping: mapping satisfies Mapping });
  }

  return (
    <section className="flex flex-col gap-3 rounded border border-border p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="m-0 text-base font-semibold text-ink">{table.sheet.name}</h3>
        <Field label="Qué contiene">
          <TextSelect
            value={table.kind}
            onChange={(event) => {
              const kind = event.target.value as ImportKind;
              const mapping = guessMapping(table.headers, kind);
              onChange({ ...table, kind, mapping });
              if (missingFields({ kind, mapping }).length > 0) setOpen(true);
            }}
          >
            {Object.entries(KIND_LABELS).map(([kind, label]) => (
              <option key={kind} value={kind}>
                {label}
              </option>
            ))}
          </TextSelect>
        </Field>
      </div>
      {missing.length > 0 ? (
        <p role="status" className="m-0 text-sm text-danger">
          Falta indicar: {missing.join(", ")}.
        </p>
      ) : null}
      <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary className="cursor-pointer py-1 text-sm font-medium text-link">Qué es cada columna</summary>
        <div className="grid grid-cols-1 gap-3 pt-3 sm:grid-cols-2 lg:grid-cols-3">
          {TABLE_FIELDS[table.kind].map((field) => (
            <Field key={field.id} label={field.required ? `${field.label} *` : field.label}>
              <TextSelect value={table.mapping[field.id] ?? ""} onChange={(event) => assign(field.id, event.target.value)}>
                <option value="">No está en el archivo</option>
                {table.headers.map((header, col) => (
                  <option key={col} value={col}>
                    {header || `Columna ${col + 1}`}
                  </option>
                ))}
              </TextSelect>
            </Field>
          ))}
        </div>
      </details>
    </section>
  );
}
