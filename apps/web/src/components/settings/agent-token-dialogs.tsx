"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button } from "@/components/ui/button";
import { createAgentToken, revokeAgentToken } from "@/lib/actions/agent-tokens";
import { AGENT_TOKEN_DAYS, type AgentTokenInput } from "@/lib/actions/schemas";
import { CopyField } from "./copy-field";
import { Field, TextInput, TextSelect } from "./field";

const DAYS_LABEL: Record<(typeof AGENT_TOKEN_DAYS)[number], string> = { 30: "30 días", 90: "90 días", 365: "1 año" };

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={id}
      className="m-auto w-[480px] max-w-[calc(100vw-32px)] rounded border border-border bg-surface p-6 text-ink shadow-[0_24px_60px_rgba(11,18,32,0.18)] backdrop:bg-[rgba(5,7,13,0.45)]"
    >
      <div className="flex flex-col gap-4">
        <strong id={id} className="font-display text-[22px]">
          {title}
        </strong>
        {children}
      </div>
    </dialog>
  );
}

function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="m-0 rounded border border-danger/30 bg-[#fde7e7] px-3 py-2.5 text-sm text-danger">
      {children}
    </p>
  );
}

export function CreateTokenButton({ demo, url, canWrite }: { demo: boolean; url: string; canWrite: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <DemoGuardButton
        demo={demo}
        variant="primary"
        title="La clave no se creará"
        message="En la demo no se conectan agentes de IA. Crea tu cuenta para conectar el tuyo con tus datos."
        onAction={() => setOpen(true)}
      >
        Crear clave
      </DemoGuardButton>
      {open ? <CreateTokenDialog url={url} canWrite={canWrite} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function CreateTokenDialog({ url, canWrite, onClose }: { url: string; canWrite: boolean; onClose: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState<AgentTokenInput>({ name: "", scope: "read", days: 90 });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [token, setToken] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setFieldErrors({});
    const result = await createAgentToken(form);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fieldErrors ?? {});
      return;
    }
    setToken(result.data.token);
    router.refresh();
  }

  if (token) {
    return (
      <Dialog title="Copia tu clave ahora" onClose={onClose}>
        <p className="m-0 text-sm leading-relaxed text-muted">
          No volveremos a mostrarla. Trátala como una contraseña: quien la tenga puede ver tus datos. Si la pierdes,
          elimínala y crea otra.
        </p>
        <div className="flex flex-col gap-2">
          <CopyField label="Clave" value={token} />
          <CopyField label="Dirección de conexión" value={url} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/agentes" target="_blank" className="text-sm font-medium text-link">
            Cómo conectarlo, paso a paso
          </Link>
          <Button onClick={onClose}>Ya la he guardado</Button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog title="Nueva clave" onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)} noValidate>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Field label="Nombre" error={fieldErrors.name}>
          <TextInput
            value={form.name}
            invalid={Boolean(fieldErrors.name)}
            maxLength={80}
            placeholder="Claude en el portátil"
            autoComplete="off"
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
        </Field>
        <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
          <legend className="mb-2 p-0 text-[13px] font-medium">Qué puede hacer</legend>
          <ScopeOption
            checked={form.scope === "read"}
            onSelect={() => setForm({ ...form, scope: "read" })}
            title="Solo lectura"
            description="Consulta facturas, presupuestos, clientes, gastos e impuestos."
          />
          {canWrite ? (
            <ScopeOption
              checked={form.scope === "write"}
              onSelect={() => setForm({ ...form, scope: "write" })}
              title="Lectura y escritura"
              description="Además guarda clientes, gastos, presupuestos y borradores de factura."
            />
          ) : null}
        </fieldset>
        <Field label="Caduca en" error={fieldErrors.days}>
          <TextSelect
            value={form.days}
            onChange={(event) => setForm({ ...form, days: Number(event.target.value) as AgentTokenInput["days"] })}
          >
            {AGENT_TOKEN_DAYS.map((days) => (
              <option key={days} value={days}>
                {DAYS_LABEL[days]}
              </option>
            ))}
          </TextSelect>
        </Field>
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Creando…" : "Crear clave"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function ScopeOption({
  checked,
  onSelect,
  title,
  description,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  description: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm">
      <input type="radio" name="scope" className="mt-1" checked={checked} onChange={onSelect} />
      <span className="flex flex-col">
        <span className="font-medium text-ink">{title}</span>
        <span className="text-[13px] text-muted">{description}</span>
      </span>
    </label>
  );
}

export function RevokeTokenButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function revoke() {
    if (pending) return;
    setPending(true);
    setError(null);
    const result = await revokeAgentToken(id);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)} aria-label={`Eliminar la clave ${name}`}>
        Eliminar
      </Button>
      {open ? (
        <Dialog title="Eliminar la clave" onClose={() => setOpen(false)}>
          {error ? <ErrorNote>{error}</ErrorNote> : null}
          <p className="m-0 break-words text-sm leading-relaxed text-muted">
            El asistente que usa «{name}» dejará de ver tus datos al momento. No se puede deshacer, pero puedes crear
            otra clave.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void revoke()} disabled={pending}>
              {pending ? "Eliminando…" : "Eliminar clave"}
            </Button>
          </div>
        </Dialog>
      ) : null}
    </>
  );
}
