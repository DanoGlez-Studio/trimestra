"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button, buttonClass } from "@/components/ui/button";
import { createClient, updateClient } from "@/lib/actions/records";
import type { ClientInput } from "@/lib/actions/schemas";
import type { Client } from "@/lib/data";

const FIELD =
  "rounded border border-border-strong bg-surface px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action";
const FIELD_ERROR = "border-danger focus:border-danger";
const LABEL = "flex flex-col gap-1.5 text-[13px] font-medium text-ink";

const DEMO_TITLE = "El cliente no se guardará";
const DEMO_MESSAGE =
  "En la demo no se guardan cambios. Crea tu cuenta para dar de alta clientes y trabajar con tus datos.";

type Kind = ClientInput["kind"];

interface FormState {
  name: string;
  kind: Kind;
  nif: string;
  email: string;
  address: string;
}

function emptyForm(): FormState {
  return { name: "", kind: "company", nif: "", email: "", address: "" };
}

function fromClient(client: Client): FormState {
  return {
    name: client.name,
    kind: client.kind,
    nif: client.nif,
    email: client.email,
    address: client.address,
  };
}

/** Create/edit client dialog. Save uses DemoGuardButton; writes call createClient/updateClient. */
export function ClientFormDialog({
  open,
  onClose,
  demo,
  client,
}: {
  open: boolean;
  /** `created` is true when it closes because a new client was saved, which also navigates to it. */
  onClose: (created?: boolean) => void;
  demo: boolean;
  /** When set, the dialog edits this client; otherwise it creates a new one. */
  client?: Client;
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
      onClose={() => onClose()}
      aria-labelledby={`${baseId}-title`}
      className="m-auto w-[480px] max-w-[calc(100vw-32px)] rounded border border-border bg-surface p-6 text-ink shadow-[0_24px_60px_rgba(11,18,32,0.18)] backdrop:bg-[rgba(5,7,13,0.45)]"
    >
      {open ? (
        <ClientFormFields
          key={client?.id ?? "new"}
          baseId={baseId}
          demo={demo}
          client={client}
          onClose={onClose}
        />
      ) : null}
    </dialog>
  );
}

function ClientFormFields({
  baseId,
  demo,
  client,
  onClose,
}: {
  baseId: string;
  demo: boolean;
  client?: Client;
  onClose: (created?: boolean) => void;
}) {
  const router = useRouter();
  const editing = Boolean(client);

  const [form, setForm] = useState<FormState>(() => (client ? fromClient(client) : emptyForm()));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function patch(partial: Partial<FormState>) {
    setForm((prev) => ({ ...prev, ...partial }));
  }

  async function save() {
    if (pending) return;
    setPending(true);
    setError(null);
    setSuccess(null);
    setFieldErrors({});

    const input: ClientInput = {
      name: form.name.trim(),
      kind: form.kind,
      nif: form.nif.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
    };

    const result = editing && client
      ? await updateClient(client.id, input)
      : await createClient(input);

    if (!result.ok) {
      setPending(false);
      setError(result.error);
      if (result.fieldErrors) setFieldErrors(result.fieldErrors);
      return;
    }

    setSuccess(editing ? "Cliente actualizado." : "Cliente creado.");
    router.refresh();
    if (!editing) {
      router.push(`/app/clientes?id=${result.data.id}`);
    }
    onClose(!editing);
    setPending(false);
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
        {editing ? "Editar cliente" : "Nuevo cliente"}
      </strong>

      {error ? (
        <p role="alert" className="m-0 rounded border border-[#f5c2c2] bg-[#fde7e7] px-3 py-2.5 text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="m-0 text-sm text-success">
          {success}
        </p>
      ) : null}

      <div className={LABEL}>
        <label htmlFor={`${baseId}-name`}>Nombre</label>
        <input
          id={`${baseId}-name`}
          value={form.name}
          onChange={(e) => patch({ name: e.target.value })}
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={fieldErrors.name ? `${baseId}-name-error` : undefined}
          className={`${FIELD} ${fieldErrors.name ? FIELD_ERROR : ""}`}
          autoComplete="organization"
        />
        {fieldErrors.name ? (
          <FieldError id={`${baseId}-name-error`}>{fieldErrors.name}</FieldError>
        ) : null}
      </div>

      <fieldset
        className="m-0 flex flex-col gap-1.5 border-0 p-0"
        aria-invalid={fieldErrors.kind ? true : undefined}
        aria-describedby={fieldErrors.kind ? `${baseId}-kind-error` : undefined}
      >
        <legend className="mb-0 text-[13px] font-medium text-ink">Tipo</legend>
        <div className="flex flex-wrap gap-4">
          <label htmlFor={`${baseId}-kind-company`} className="flex cursor-pointer items-center gap-2 text-sm font-normal">
            <input
              id={`${baseId}-kind-company`}
              type="radio"
              name={`${baseId}-kind`}
              checked={form.kind === "company"}
              onChange={() => patch({ kind: "company" })}
            />
            Empresa
          </label>
          <label htmlFor={`${baseId}-kind-individual`} className="flex cursor-pointer items-center gap-2 text-sm font-normal">
            <input
              id={`${baseId}-kind-individual`}
              type="radio"
              name={`${baseId}-kind`}
              checked={form.kind === "individual"}
              onChange={() => patch({ kind: "individual" })}
            />
            Particular
          </label>
        </div>
        {fieldErrors.kind ? (
          <FieldError id={`${baseId}-kind-error`}>{fieldErrors.kind}</FieldError>
        ) : null}
      </fieldset>

      <div className={LABEL}>
        <label htmlFor={`${baseId}-nif`}>NIF</label>
        <input
          id={`${baseId}-nif`}
          value={form.nif}
          onChange={(e) => patch({ nif: e.target.value })}
          aria-invalid={Boolean(fieldErrors.nif)}
          aria-describedby={fieldErrors.nif ? `${baseId}-nif-error` : undefined}
          className={`${FIELD} font-mono ${fieldErrors.nif ? FIELD_ERROR : ""}`}
          autoComplete="off"
        />
        {fieldErrors.nif ? (
          <FieldError id={`${baseId}-nif-error`}>{fieldErrors.nif}</FieldError>
        ) : null}
      </div>

      <div className={LABEL}>
        <label htmlFor={`${baseId}-email`}>Email</label>
        <input
          id={`${baseId}-email`}
          type="email"
          value={form.email}
          onChange={(e) => patch({ email: e.target.value })}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? `${baseId}-email-error` : undefined}
          className={`${FIELD} ${fieldErrors.email ? FIELD_ERROR : ""}`}
          autoComplete="email"
        />
        {fieldErrors.email ? (
          <FieldError id={`${baseId}-email-error`}>{fieldErrors.email}</FieldError>
        ) : null}
      </div>

      <div className={LABEL}>
        <label htmlFor={`${baseId}-address`}>Dirección</label>
        <input
          id={`${baseId}-address`}
          value={form.address}
          onChange={(e) => patch({ address: e.target.value })}
          aria-invalid={Boolean(fieldErrors.address)}
          aria-describedby={fieldErrors.address ? `${baseId}-address-error` : undefined}
          className={`${FIELD} ${fieldErrors.address ? FIELD_ERROR : ""}`}
          autoComplete="street-address"
        />
        {fieldErrors.address ? (
          <FieldError id={`${baseId}-address-error`}>{fieldErrors.address}</FieldError>
        ) : null}
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <button type="button" className={buttonClass("secondary")} onClick={() => onClose()} disabled={pending}>
          Cancelar
        </button>
        <DemoGuardButton
          demo={demo}
          variant="primary"
          title={DEMO_TITLE}
          message={DEMO_MESSAGE}
          onAction={() => {
            void save();
          }}
        >
          {pending ? "Guardando…" : editing ? "Guardar cambios" : "Crear cliente"}
        </DemoGuardButton>
      </div>
    </form>
  );
}

/** Opens the create-client dialog. */
export function NewClientButton({
  demo,
  variant = "primary",
  className = "",
  children = "Nuevo cliente",
}: {
  demo: boolean;
  variant?: "primary" | "secondary";
  className?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} className={className} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <ClientFormDialog open={open} onClose={() => setOpen(false)} demo={demo} />
    </>
  );
}

/** Opens the create-client dialog when the URL asks for it (`?nuevo=1`), as the "Crear" menu does. */
export function NewClientFromUrl({ demo }: { demo: boolean }) {
  return useSearchParams().has("nuevo") ? <OpenNewClientDialog demo={demo} /> : null;
}

function OpenNewClientDialog({ demo }: { demo: boolean }) {
  const router = useRouter();
  const created = useRef(false);
  return (
    <ClientFormDialog
      open
      demo={demo}
      onClose={(wasCreated) => {
        if (wasCreated) created.current = true;
        // Saving already navigates to the new client; going back here would undo it.
        if (!created.current) router.replace("/app/clientes", { scroll: false });
      }}
    />
  );
}

/** Opens the edit-client dialog for the given client. */
export function EditClientButton({ demo, client }: { demo: boolean; client: Client }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Editar
      </Button>
      <ClientFormDialog open={open} onClose={() => setOpen(false)} demo={demo} client={client} />
    </>
  );
}

function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <span id={id} role="alert" className="text-[12px] font-normal text-danger">
      {children}
    </span>
  );
}
