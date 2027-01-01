"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button, buttonClass } from "@/components/ui/button";
import {
  createContractTemplate,
  deleteContractTemplate,
  updateContractTemplate,
} from "@/lib/actions/contracts";
import { fieldsOf, isAutoField } from "@/lib/contracts/fields";
import { BLANK_TEMPLATE_BODY, type ContractTemplate } from "@/lib/contracts/templates";
import { CONTRACT_TEXT_HELP, FIELD, FIELD_ERROR, LABEL } from "./form-classes";

const DEMO_TEMPLATE_TITLE = "La plantilla no se guardará";
const DEMO_TEMPLATE_MESSAGE =
  "En la demo no se guardan cambios. Crea tu cuenta para crear y editar plantillas de contrato.";

export type TemplateDialogMode =
  | { kind: "new"; initial?: { name: string; heading: string; body: string } }
  | { kind: "edit"; template: ContractTemplate };

/** Create or edit a contract template dialog. */
export function TemplateDialog({
  open,
  mode,
  demo,
  onClose,
}: {
  open: boolean;
  mode: TemplateDialogMode;
  demo: boolean;
  onClose: () => void;
}) {
  const baseId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const formKey =
    mode.kind === "edit"
      ? `edit:${mode.template.id}`
      : `new:${mode.initial?.name ?? ""}:${mode.initial?.heading ?? ""}`;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={`${baseId}-title`}
      className="m-auto w-[720px] max-w-[calc(100vw-32px)] rounded border border-border bg-surface p-6 text-ink shadow-[0_24px_60px_rgba(11,18,32,0.18)] backdrop:bg-[rgba(5,7,13,0.45)]"
    >
      {open ? (
        <TemplateForm key={formKey} baseId={baseId} mode={mode} demo={demo} onClose={onClose} />
      ) : null}
    </dialog>
  );
}

function TemplateForm({
  baseId,
  mode,
  demo,
  onClose,
}: {
  baseId: string;
  mode: TemplateDialogMode;
  demo: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const editing = mode.kind === "edit";

  const [name, setName] = useState(() =>
    mode.kind === "edit" ? mode.template.name : (mode.initial?.name ?? ""),
  );
  const [heading, setHeading] = useState(() =>
    mode.kind === "edit" ? mode.template.heading : (mode.initial?.heading ?? "Contrato"),
  );
  const [body, setBody] = useState(() =>
    mode.kind === "edit" ? mode.template.body : (mode.initial?.body ?? BLANK_TEMPLATE_BODY),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"save" | "delete" | null>(null);

  const manualFields = fieldsOf(body).filter((field) => !isAutoField(field.key));

  async function save() {
    if (pending) return;
    setPending("save");
    setError(null);
    setFieldErrors({});

    const input = { name: name.trim(), heading: heading.trim(), body: body.trim() };
    const result =
      mode.kind === "edit"
        ? await updateContractTemplate(mode.template.id, input)
        : await createContractTemplate(input);

    if (!result.ok) {
      setPending(null);
      setError(result.error);
      if (result.fieldErrors) setFieldErrors(result.fieldErrors);
      return;
    }

    onClose();
    router.refresh();
    setPending(null);
  }

  async function remove() {
    if (mode.kind !== "edit" || pending) return;
    if (!window.confirm("¿Eliminar esta plantilla? Los contratos que ya hiciste con ella no cambian.")) {
      return;
    }
    setPending("delete");
    setError(null);
    setFieldErrors({});

    const result = await deleteContractTemplate(mode.template.id);
    if (!result.ok) {
      setPending(null);
      setError(result.error);
      return;
    }

    onClose();
    router.refresh();
    setPending(null);
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
      }}
      noValidate
    >
      <strong id={`${baseId}-title`} className="font-display text-[22px]">
        {editing ? "Editar plantilla" : "Nueva plantilla"}
      </strong>

      {error ? (
        <p role="alert" className="m-0 rounded border border-[#f5c2c2] bg-[#fde7e7] px-3 py-2.5 text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}

      <div className={LABEL}>
        <label htmlFor={`${baseId}-name`}>Nombre</label>
        <input
          id={`${baseId}-name`}
          value={name}
          placeholder="Prestación de servicios"
          onChange={(event) => setName(event.target.value)}
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={fieldErrors.name ? `${baseId}-name-error` : undefined}
          className={`${FIELD} ${fieldErrors.name ? FIELD_ERROR : ""}`}
        />
        {fieldErrors.name ? (
          <span id={`${baseId}-name-error`} role="alert" className="text-[12px] font-normal text-danger">
            {fieldErrors.name}
          </span>
        ) : null}
      </div>

      <div className={LABEL}>
        <label htmlFor={`${baseId}-heading`}>Título del documento</label>
        <input
          id={`${baseId}-heading`}
          value={heading}
          onChange={(event) => setHeading(event.target.value)}
          aria-invalid={Boolean(fieldErrors.heading)}
          aria-describedby={fieldErrors.heading ? `${baseId}-heading-error` : undefined}
          className={`${FIELD} ${fieldErrors.heading ? FIELD_ERROR : ""}`}
        />
        {fieldErrors.heading ? (
          <span id={`${baseId}-heading-error`} role="alert" className="text-[12px] font-normal text-danger">
            {fieldErrors.heading}
          </span>
        ) : null}
      </div>

      <div className={LABEL}>
        <label htmlFor={`${baseId}-body`}>Texto</label>
        <textarea
          id={`${baseId}-body`}
          rows={16}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          aria-invalid={Boolean(fieldErrors.body)}
          aria-describedby={
            fieldErrors.body ? `${baseId}-body-help ${baseId}-body-error` : `${baseId}-body-help`
          }
          className={`${FIELD} font-mono text-[13px] leading-relaxed ${fieldErrors.body ? FIELD_ERROR : ""}`}
        />
        {fieldErrors.body ? (
          <span id={`${baseId}-body-error`} role="alert" className="text-[12px] font-normal text-danger">
            {fieldErrors.body}
          </span>
        ) : null}
        <p id={`${baseId}-body-help`} className="m-0 text-xs font-normal leading-relaxed text-muted">
          {CONTRACT_TEXT_HELP}
        </p>
        <p className="m-0 text-xs font-normal text-muted">
          {manualFields.length > 0
            ? `Tendrás que rellenar: ${manualFields.map((field) => field.label).join(", ")}`
            : "Todos los campos se rellenan solos."}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {editing && !demo ? (
          <Button
            variant="danger"
            className="mr-auto"
            disabled={pending !== null}
            onClick={() => void remove()}
          >
            {pending === "delete" ? "Eliminando…" : "Eliminar"}
          </Button>
        ) : null}
        <button type="button" className={buttonClass("secondary")} onClick={onClose} disabled={pending !== null}>
          Cancelar
        </button>
        {demo ? (
          <DemoGuardButton
            demo
            variant="primary"
            title={DEMO_TEMPLATE_TITLE}
            message={DEMO_TEMPLATE_MESSAGE}
          >
            Guardar plantilla
          </DemoGuardButton>
        ) : (
          <Button variant="primary" disabled={pending !== null} onClick={() => void save()}>
            {pending === "save" ? "Guardando…" : "Guardar plantilla"}
          </Button>
        )}
      </div>
    </form>
  );
}
