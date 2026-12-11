"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { saveDocumentTemplates } from "@/lib/actions/templates";
import {
  DOCUMENT_KINDS,
  TEMPLATE_PRESETS,
  type DocumentKind,
  type DocumentTemplate,
  type DocumentTemplates,
} from "@/lib/pdf/template";
import { Field, TextInput, TextSelect } from "./field";
import { SettingsActions } from "./settings-actions";
import { fileToLogo } from "./template-logo";
import { TemplatePreview } from "./template-preview";

const KIND_LABELS: Record<DocumentKind, string> = { invoice: "Facturas", quote: "Presupuestos" };

const LABEL_FIELDS: { key: keyof DocumentTemplate["labels"]; label: string; max: number }[] = [
  { key: "description", label: "Columna de concepto", max: 40 },
  { key: "quantity", label: "Columna de cantidad", max: 20 },
  { key: "price", label: "Columna de precio", max: 20 },
  { key: "total", label: "Columna de total", max: 20 },
  { key: "grandTotal", label: "Total final", max: 40 },
];

/** Options per document. Invoices cannot hide the issuer; quotes have no payment method. */
const SHOW_FIELDS: Record<DocumentKind, { key: keyof DocumentTemplate["show"]; label: string }[]> = {
  invoice: [
    { key: "logo", label: "Logo" },
    { key: "contact", label: "Tu teléfono y tu email" },
    { key: "deadline", label: "Vencimiento" },
    { key: "payment", label: "Forma de pago" },
  ],
  quote: [
    { key: "logo", label: "Logo" },
    { key: "issuerFiscal", label: "Tu NIF y tu dirección" },
    { key: "contact", label: "Tu teléfono y tu email" },
    { key: "deadline", label: "Válido hasta" },
  ],
};

/** Design of the invoice and quote PDFs, with a live preview. */
export function TemplateEditor({
  initial,
  demo,
  locked,
}: {
  initial: DocumentTemplates;
  demo: boolean;
  /** The plan does not include saving the design. It can still be tried. */
  locked: boolean;
}) {
  const router = useRouter();
  const [templates, setTemplates] = useState(initial);
  const [kind, setKind] = useState<DocumentKind>("invoice");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  const template = templates[kind];
  const errorOf = (path: string) => fieldErrors[`${kind}.${path}`];

  function change(next: Partial<DocumentTemplates>) {
    setTemplates((current) => ({ ...current, ...next }));
    setSuccess(null);
  }
  const update = (next: Partial<DocumentTemplate>) => change({ [kind]: { ...template, ...next } });

  async function chooseLogo(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const logo = await fileToLogo(file);
    input.value = ""; // so the same file can be chosen again
    setFieldErrors((errors) => ({
      ...errors,
      logo: logo ? "" : "No hemos podido usar esa imagen. Prueba con un PNG o un JPG.",
    }));
    if (logo) change({ logo });
  }

  async function save() {
    if (pending) return;
    setPending(true);
    setError(null);
    setFieldErrors({});
    setSuccess(null);
    const result = await saveDocumentTemplates(templates);
    setPending(false);
    if (!result.ok) {
      const errors = result.fieldErrors ?? {};
      setError(result.error);
      setFieldErrors(errors);
      const withErrors = DOCUMENT_KINDS.filter((k) => Object.keys(errors).some((path) => path.startsWith(`${k}.`)));
      if (withErrors.length > 0 && !withErrors.includes(kind)) setKind(withErrors[0]);
      return;
    }
    setSuccess("Diseño guardado.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-xl font-semibold text-ink">Diseño de documentos</h2>
        <p className="m-0 text-sm text-muted">
          Elige cómo se ven tus facturas y tus presupuestos. Cada uno tiene su propio diseño.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-7">
          <div role="group" aria-label="Documento que quieres diseñar" className="flex gap-2">
            {DOCUMENT_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={k === kind}
                onClick={() => setKind(k)}
                className={buttonClass(k === kind ? "primary" : "secondary")}
              >
                {KIND_LABELS[k]}
              </button>
            ))}
          </div>

          <Group title="Empieza con una plantilla">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {TEMPLATE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => update(preset.templates[kind])}
                  className="flex cursor-pointer flex-col gap-1 rounded border border-border-strong bg-surface p-3 text-left text-[13px] text-muted hover:border-action"
                >
                  <strong className="text-sm text-ink">{preset.name}</strong>
                  {preset.description}
                </button>
              ))}
            </div>
          </Group>

          <Group title="Logo" hint="Se usa en facturas y presupuestos.">
            <div className="flex flex-wrap items-center gap-3">
              {templates.logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- a data URL: nothing to optimise
                <img src={templates.logo} alt="Tu logo" className="h-[72px] max-w-[180px] bg-white object-contain" />
              ) : null}
              <label className={`${buttonClass("secondary")} cursor-pointer focus-within:border-action`}>
                {templates.logo ? "Cambiar logo" : "Subir logo"}
                <input type="file" accept="image/png,image/jpeg" className="sr-only" onChange={chooseLogo} />
              </label>
              {templates.logo ? (
                <button type="button" className={buttonClass("secondary")} onClick={() => change({ logo: null })}>
                  Quitar
                </button>
              ) : null}
            </div>
            {fieldErrors.logo ? (
              <p role="alert" className="m-0 text-sm text-danger">
                {fieldErrors.logo}
              </p>
            ) : null}
          </Group>

          <Group title="Estilo">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Field label="Distribución">
                <TextSelect
                  value={template.layout}
                  onChange={(e) => update({ layout: e.target.value as DocumentTemplate["layout"] })}
                >
                  <option value="modern">Moderna</option>
                  <option value="classic">Clásica, con recuadros</option>
                </TextSelect>
              </Field>
              <Field label="Letra">
                <TextSelect
                  value={template.font}
                  onChange={(e) => update({ font: e.target.value as DocumentTemplate["font"] })}
                >
                  <option value="sans">Sencilla</option>
                  <option value="serif">Elegante</option>
                  <option value="mono">Máquina de escribir</option>
                </TextSelect>
              </Field>
              <Field label="Color" error={errorOf("accent")}>
                <input
                  type="color"
                  value={template.accent}
                  onChange={(e) => update({ accent: e.target.value })}
                  className="h-[42px] w-full cursor-pointer rounded border border-border-strong bg-surface p-1"
                />
              </Field>
              <Field label="Cantidades">
                <TextSelect
                  value={template.quantityFormat}
                  onChange={(e) => update({ quantityFormat: e.target.value as DocumentTemplate["quantityFormat"] })}
                >
                  <option value="number">Número (3,5)</option>
                  <option value="hours">Horas (3:30)</option>
                </TextSelect>
              </Field>
            </div>
          </Group>

          <Group title="Textos">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Field label="Título" error={errorOf("title")}>
                <TextInput
                  value={template.title}
                  maxLength={40}
                  invalid={Boolean(errorOf("title"))}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </Field>
              {LABEL_FIELDS.map(({ key, label, max }) => (
                <Field key={key} label={label} error={errorOf(`labels.${key}`)}>
                  <TextInput
                    value={template.labels[key]}
                    maxLength={max}
                    invalid={Boolean(errorOf(`labels.${key}`))}
                    onChange={(e) => update({ labels: { ...template.labels, [key]: e.target.value } })}
                  />
                </Field>
              ))}
              <Field label="Nota bajo el total" className="sm:col-span-2" error={errorOf("totalNote")}>
                <TextInput
                  value={template.totalNote}
                  maxLength={120}
                  placeholder="Por ejemplo: No incluye IGIC"
                  invalid={Boolean(errorOf("totalNote"))}
                  onChange={(e) => update({ totalNote: e.target.value })}
                />
              </Field>
              <Field label="Texto al final" className="sm:col-span-2" error={errorOf("footer")}>
                <textarea
                  value={template.footer}
                  maxLength={500}
                  rows={3}
                  onChange={(e) => update({ footer: e.target.value })}
                  className="rounded border border-border-strong bg-surface px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action"
                />
              </Field>
            </div>
          </Group>

          <Group
            title="Qué se muestra"
            hint={
              kind === "invoice" ? "Tu NIF y tu dirección salen siempre en las facturas: son obligatorios." : undefined
            }
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SHOW_FIELDS[kind].map(({ key, label }) => (
                <label key={key} className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={template.show[key]}
                    onChange={(e) => update({ show: { ...template.show, [key]: e.target.checked } })}
                    className="size-4 accent-[var(--color-action)]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </Group>
        </div>

        <div className="min-w-0 self-start xl:sticky xl:top-6">
          <TemplatePreview kind={kind} template={template} logo={templates.logo} />
        </div>
      </div>

      {error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}
      {locked ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-border-strong p-4">
          <p className="m-0 text-sm text-ink">
            Puedes probar todos los diseños. Para usarlos en tus documentos necesitas el plan Pro.
          </p>
          <Link href="/app/suscripcion" className={buttonClass("primary")}>
            Ver mi plan
          </Link>
        </div>
      ) : (
        <SettingsActions demo={demo} pending={pending} onAction={save} success={success} />
      )}
    </div>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h3 className="m-0 text-[15px] font-semibold text-ink">{title}</h3>
        {hint ? <p className="m-0 text-[13px] text-muted">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}
