"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { importRecords } from "@/lib/actions/import";
import type { Drafts, ImportContext } from "@/lib/import/drafts";
import { ImportFileError, readSheets } from "@/lib/import/read-file";
import { recognize, type Recognized } from "@/lib/import/recognize";
import { reviewDrafts, toImportInput, type ExistingRecords, type Review } from "@/lib/import/review";
import { MAX_RECORDS, type ImportSummary } from "@/lib/import/schema";
import { readTable, type Table } from "@/lib/import/table-sheet";
import { Field, TextSelect } from "../field";
import { ColumnMapping } from "./column-mapping";
import { FileDrop } from "./file-drop";
import { CLIENTS_ID, ClientReviewSection, DocumentReviewSection, ExpenseReviewSection } from "./review-sections";

interface ImportWizardProps {
  context: ImportContext;
  existing: ExistingRecords;
  clientNames: string[];
  taxRates: { id: string; label: string }[];
  defaultTaxRateId: string;
  demo: boolean;
}

/** What the person changed, by draft key, on top of what was read. */
interface Changes {
  edits: Readonly<Record<string, object>>;
  removed: ReadonlySet<string>;
  selected: Readonly<Record<string, boolean>>;
}

const NO_CHANGES: Changes = { edits: {}, removed: new Set(), selected: {} };

const COUNTS: { kind: keyof ImportSummary; one: string; many: string; href: string; link: string }[] = [
  { kind: "invoices", one: "factura", many: "facturas", href: "/app/facturas", link: "Ver facturas" },
  { kind: "quotes", one: "presupuesto", many: "presupuestos", href: "/app/presupuestos", link: "Ver presupuestos" },
  { kind: "expenses", one: "gasto", many: "gastos", href: "/app/gastos", link: "Ver gastos" },
  { kind: "clients", one: "cliente", many: "clientes", href: "/app/clientes", link: "Ver clientes" },
];

/** `9 facturas, 3 presupuestos y 1 gasto` */
function describe(counts: ImportSummary): string {
  const parts = COUNTS.filter(({ kind }) => counts[kind] > 0).map(({ kind, one, many }) => `${counts[kind]} ${counts[kind] === 1 ? one : many}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} y ${parts.at(-1)}` : (parts[0] ?? "nada");
}

/**
 * Reads a spreadsheet in the browser, shows what it found and saves only what
 * the person leaves selected.
 */
export function ImportWizard({ context, existing, clientNames, taxRates, defaultTaxRateId, demo }: ImportWizardProps) {
  const router = useRouter();
  const [file, setFile] = useState<(Recognized & { name: string }) | null>(null);
  const [changes, setChanges] = useState(NO_CHANGES);
  const [options, setOptions] = useState({ defaultTaxRateId, markAsPaid: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  const found = useMemo<Drafts | null>(() => {
    if (!file) return null;
    const all = [file.drafts, ...file.tables.map((table) => readTable(table, context))];
    return {
      invoices: all.flatMap((drafts) => drafts.invoices),
      quotes: all.flatMap((drafts) => drafts.quotes),
      expenses: all.flatMap((drafts) => drafts.expenses),
      clients: all.flatMap((drafts) => drafts.clients),
      notices: all.flatMap((drafts) => drafts.notices),
    };
  }, [file, context]);

  const drafts = useMemo<Drafts | null>(() => {
    if (!found) return null;
    const apply = <T extends { key: string }>(list: T[]): T[] =>
      list.filter((draft) => !changes.removed.has(draft.key)).map((draft) => ({ ...draft, ...changes.edits[draft.key] }));
    return {
      ...found,
      invoices: apply(found.invoices),
      quotes: apply(found.quotes),
      expenses: apply(found.expenses),
      clients: apply(found.clients),
    };
  }, [found, changes.removed, changes.edits]);

  const reviews = useMemo(() => (drafts ? reviewDrafts(drafts, existing, options) : null), [drafts, existing, options]);

  function reset() {
    setFile(null);
    setChanges(NO_CHANGES);
    setError(null);
    setSummary(null);
  }

  async function open(chosen: File) {
    reset();
    setBusy(true);
    try {
      setFile({ name: chosen.name, ...recognize(await readSheets(chosen), context) });
    } catch (failure) {
      setError(failure instanceof ImportFileError ? failure.message : "No hemos podido leer el archivo.");
    }
    setBusy(false);
  }

  /** Other columns give other rows: what was changed in that sheet no longer applies. */
  function changeTable(index: number, table: Table) {
    setFile((current) => current && { ...current, tables: current.tables.map((t, i) => (i === index ? table : t)) });
    const other = (key: string) => !key.startsWith(`${table.sheet.name}:`);
    setChanges(({ edits, removed, selected }) => ({
      edits: Object.fromEntries(Object.entries(edits).filter(([key]) => other(key))),
      removed: new Set([...removed].filter(other)),
      selected: Object.fromEntries(Object.entries(selected).filter(([key]) => other(key))),
    }));
  }

  const actions = {
    isSelected: (review: Review) => review.errors.length === 0 && (changes.selected[review.key] ?? review.suggested),
    onSelect: (keys: string[], value: boolean) =>
      setChanges((current) => ({
        ...current,
        selected: { ...current.selected, ...Object.fromEntries(keys.map((key) => [key, value])) },
      })),
    onRemove: (key: string) => setChanges((current) => ({ ...current, removed: new Set([...current.removed, key]) })),
  };
  const onEdit = (key: string, change: object) =>
    setChanges((current) => ({ ...current, edits: { ...current.edits, [key]: { ...current.edits[key], ...change } } }));

  const intro = (
    <div className="flex flex-col gap-1">
      <h2 className="m-0 text-xl font-semibold text-ink">Importar tus datos</h2>
      <p className="m-0 text-sm text-muted">
        Trae tus facturas, presupuestos, gastos y clientes desde un Excel o un CSV. Nada se guarda hasta que lo revises.
      </p>
    </div>
  );

  if (summary) {
    return (
      <div className="flex flex-col gap-5">
        {intro}
        <div role="status" className="flex flex-col items-start gap-3 rounded border border-border bg-surface-muted p-5">
          <strong className="text-base text-ink">Datos importados</strong>
          <p className="m-0 text-sm text-ink">Hemos guardado {describe(summary)}.</p>
          <div className="flex flex-wrap gap-2">
            {COUNTS.filter(({ kind }) => summary[kind] > 0).map(({ kind, href, link }) => (
              <ButtonLink key={kind} href={href} variant="secondary">
                {link}
              </ButtonLink>
            ))}
            <Button variant="ghost" onClick={reset}>
              Importar otro archivo
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!file || !drafts || !reviews) {
    return (
      <div className="flex flex-col gap-4">
        {intro}
        <FileDrop reading={busy} onFile={open} />
        {error ? (
          <p role="alert" className="m-0 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <p className="m-0 text-sm text-muted">Si usas Google Sheets, descárgalo como Excel (.xlsx).</p>
      </div>
    );
  }

  const documents = [...drafts.invoices, ...drafts.quotes];
  const rows = documents.length + drafts.expenses.length + drafts.clients.length;
  const keysOf = (list: Review[]) => list.filter(actions.isSelected).map((review) => review.key);
  const chosen = {
    invoices: keysOf(reviews.invoices),
    quotes: keysOf(reviews.quotes),
    expenses: keysOf(reviews.expenses),
    clients: keysOf(reviews.clients),
  };
  const counts: ImportSummary = {
    invoices: chosen.invoices.length,
    quotes: chosen.quotes.length,
    expenses: chosen.expenses.length,
    clients: chosen.clients.length,
  };
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const askTax = documents.some((draft) => draft.taxRateId === null);
  const askPaid = drafts.invoices.some((draft) => !draft.payment && !draft.voided);

  async function save() {
    if (busy || !drafts) return;
    setBusy(true);
    setError(null);
    try {
      const result = await importRecords(toImportInput(drafts, new Set(Object.values(chosen).flat()), options));
      if (result.ok) {
        setSummary(result.data);
        router.refresh();
      } else setError(result.error);
    } catch {
      setError("No hemos podido importar los datos. Recarga la página antes de volver a intentarlo.");
    }
    setBusy(false);
  }

  if (rows === 0 && file.tables.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {intro}
        <EmptyState
          title="No hemos encontrado datos que importar"
          hint={drafts.notices.join(" ") || "Comprueba que es el archivo correcto y que tiene una fila de títulos."}
          actions={<Button onClick={reset}>Elegir otro archivo</Button>}
        />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {intro}
      <p className="m-0 text-sm text-ink">
        Archivo: <strong>{file.name}</strong>
      </p>

      {file.tables.map((table, index) => (
        <ColumnMapping key={table.sheet.name} table={table} onChange={(next) => changeTable(index, next)} />
      ))}

      {drafts.notices.length > 0 ? (
        <section className="rounded border border-border bg-surface-muted p-4 text-sm text-ink">
          <h3 className="m-0 text-sm font-semibold">Ten en cuenta</h3>
          <ul className="m-0 mt-1.5 list-disc space-y-1 pl-[18px]">
            {drafts.notices.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {askTax || askPaid ? (
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          {askTax ? (
            <Field label="Impuesto si el archivo no lo dice">
              <TextSelect
                value={options.defaultTaxRateId}
                onChange={(event) => setOptions((current) => ({ ...current, defaultTaxRateId: event.target.value }))}
              >
                {taxRates.map((rate) => (
                  <option key={rate.id} value={rate.id}>
                    {rate.label}
                  </option>
                ))}
              </TextSelect>
            </Field>
          ) : null}
          {askPaid ? (
            <label className="flex items-center gap-2 py-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={options.markAsPaid}
                onChange={(event) => setOptions((current) => ({ ...current, markAsPaid: event.target.checked }))}
              />
              Marcar como cobradas las facturas que no indican el cobro
            </label>
          ) : null}
        </div>
      ) : null}

      <datalist id={CLIENTS_ID}>
        {clientNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {(["invoices", "quotes"] as const).map((kind) => (
        <DocumentReviewSection
          key={kind}
          kind={kind}
          drafts={drafts[kind]}
          reviews={reviews[kind]}
          markAsPaid={options.markAsPaid}
          onEdit={onEdit}
          {...actions}
        />
      ))}
      <ExpenseReviewSection drafts={drafts.expenses} reviews={reviews.expenses} onEdit={onEdit} {...actions} />
      <ClientReviewSection drafts={drafts.clients} reviews={reviews.clients} {...actions} />

      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <p aria-live="polite" className="m-0 text-sm font-medium text-ink">
          {total > MAX_RECORDS
            ? `Has elegido ${total} registros y el máximo es ${MAX_RECORDS} cada vez. Quita algunos e impórtalos después.`
            : total > 0
              ? `Vas a importar ${describe(counts)}.`
              : "No hay nada seleccionado."}
        </p>
        {counts.invoices > 0 ? (
          <p className="m-0 text-sm text-muted">
            Las facturas se guardan con su número original y como ya emitidas. No se envía nada a tus clientes.
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="m-0 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2.5">
          {demo ? (
            <DemoGuardButton
              demo
              variant="primary"
              title="En la demo no se guardan datos"
              message="Crea tu cuenta para importar tus facturas y gastos."
            >
              Importar {total} {total === 1 ? "registro" : "registros"}
            </DemoGuardButton>
          ) : (
            <Button onClick={save} disabled={busy || total === 0 || total > MAX_RECORDS}>
              {busy ? "Importando…" : `Importar ${total} ${total === 1 ? "registro" : "registros"}`}
            </Button>
          )}
          <Button variant="secondary" onClick={reset} disabled={busy}>
            Elegir otro archivo
          </Button>
        </div>
      </div>
    </div>
  );
}
