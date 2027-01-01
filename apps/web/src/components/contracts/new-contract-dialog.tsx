"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button, ButtonLink, buttonClass } from "@/components/ui/button";
import { createContract } from "@/lib/actions/contracts";
import type { ContractTemplate } from "@/lib/contracts/templates";
import type { Client } from "@/lib/data";
import { FIELD, FIELD_ERROR, LABEL } from "./form-classes";

const DEMO_NEW_CONTRACT_TITLE = "El contrato no se guardará";
const DEMO_NEW_CONTRACT_MESSAGE =
  "En la demo no se guardan cambios. Crea tu cuenta para redactar contratos y enviarlos a firmar.";

/** Dialog to create a new draft contract from a template and a client. */
export function NewContractDialog({
  open,
  onClose,
  templates,
  clients,
  today,
}: {
  open: boolean;
  onClose: () => void;
  templates: readonly ContractTemplate[];
  clients: readonly Client[];
  today: string;
}) {
  const baseId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={`${baseId}-title`}
      className="m-auto w-[480px] max-w-[calc(100vw-32px)] rounded border border-border bg-surface p-6 text-ink shadow-[0_24px_60px_rgba(11,18,32,0.18)] backdrop:bg-[rgba(5,7,13,0.45)]"
    >
      {open ? (
        <NewContractForm
          baseId={baseId}
          templates={templates}
          clients={clients}
          today={today}
          onClose={onClose}
        />
      ) : null}
    </dialog>
  );
}

function NewContractForm({
  baseId,
  templates,
  clients,
  today,
  onClose,
}: {
  baseId: string;
  templates: readonly ContractTemplate[];
  clients: readonly Client[];
  today: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [date, setDate] = useState(today);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const ownTemplates = templates.filter((template) => !template.builtIn);
  const builtInTemplates = templates.filter((template) => template.builtIn);

  async function submit() {
    if (pending) return;
    setPending(true);
    setError(null);
    setFieldErrors({});

    const result = await createContract({ templateId, clientId, date });
    if (!result.ok) {
      setPending(false);
      setError(result.error);
      if (result.fieldErrors) setFieldErrors(result.fieldErrors);
      return;
    }

    onClose();
    router.push(`/app/contratos?id=${encodeURIComponent(result.data.id)}`);
    setPending(false);
  }

  if (clients.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <strong id={`${baseId}-title`} className="font-display text-[22px]">
          Nuevo contrato
        </strong>
        <p className="m-0 text-sm text-muted">Primero necesitas un cliente.</p>
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="button" className={buttonClass("secondary")} onClick={onClose}>
            Cancelar
          </button>
          <ButtonLink href="/app/clientes" variant="primary" onClick={onClose}>
            Ir a clientes
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      noValidate
    >
      <strong id={`${baseId}-title`} className="font-display text-[22px]">
        Nuevo contrato
      </strong>

      {error ? (
        <p role="alert" className="m-0 rounded border border-[#f5c2c2] bg-[#fde7e7] px-3 py-2.5 text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}

      <div className={LABEL}>
        <label htmlFor={`${baseId}-template`}>Plantilla</label>
        <select
          id={`${baseId}-template`}
          value={templateId}
          onChange={(event) => setTemplateId(event.target.value)}
          aria-invalid={Boolean(fieldErrors.templateId)}
          aria-describedby={fieldErrors.templateId ? `${baseId}-template-error` : undefined}
          className={`${FIELD} ${fieldErrors.templateId ? FIELD_ERROR : ""}`}
        >
          {ownTemplates.length > 0 ? (
            <optgroup label="Tus plantillas">
              {ownTemplates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </optgroup>
          ) : null}
          <optgroup label="De Trimestra">
            {builtInTemplates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
              </option>
            ))}
          </optgroup>
        </select>
        {fieldErrors.templateId ? (
          <span id={`${baseId}-template-error`} role="alert" className="text-[12px] font-normal text-danger">
            {fieldErrors.templateId}
          </span>
        ) : null}
      </div>

      <div className={LABEL}>
        <label htmlFor={`${baseId}-client`}>Cliente</label>
        <select
          id={`${baseId}-client`}
          value={clientId}
          onChange={(event) => setClientId(event.target.value)}
          aria-invalid={Boolean(fieldErrors.clientId)}
          aria-describedby={fieldErrors.clientId ? `${baseId}-client-error` : undefined}
          className={`${FIELD} ${fieldErrors.clientId ? FIELD_ERROR : ""}`}
        >
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
        {fieldErrors.clientId ? (
          <span id={`${baseId}-client-error`} role="alert" className="text-[12px] font-normal text-danger">
            {fieldErrors.clientId}
          </span>
        ) : null}
      </div>

      <div className={LABEL}>
        <label htmlFor={`${baseId}-date`}>Fecha</label>
        <input
          id={`${baseId}-date`}
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          aria-invalid={Boolean(fieldErrors.date)}
          aria-describedby={fieldErrors.date ? `${baseId}-date-error` : undefined}
          className={`${FIELD} ${fieldErrors.date ? FIELD_ERROR : ""}`}
        />
        {fieldErrors.date ? (
          <span id={`${baseId}-date-error`} role="alert" className="text-[12px] font-normal text-danger">
            {fieldErrors.date}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <button type="button" className={buttonClass("secondary")} onClick={onClose} disabled={pending}>
          Cancelar
        </button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Creando…" : "Crear contrato"}
        </Button>
      </div>
    </form>
  );
}

/** Opens the new-contract dialog, or shows the demo notice when in the demo. */
export function NewContractButton({
  demo,
  templates,
  clients,
  today,
}: {
  demo: boolean;
  templates: readonly ContractTemplate[];
  clients: readonly Client[];
  today: string;
}) {
  const [open, setOpen] = useState(false);

  if (demo) {
    return (
      <DemoGuardButton
        demo
        variant="primary"
        title={DEMO_NEW_CONTRACT_TITLE}
        message={DEMO_NEW_CONTRACT_MESSAGE}
      >
        Nuevo contrato
      </DemoGuardButton>
    );
  }

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Nuevo contrato
      </Button>
      <NewContractDialog
        open={open}
        onClose={() => setOpen(false)}
        templates={templates}
        clients={clients}
        today={today}
      />
    </>
  );
}
