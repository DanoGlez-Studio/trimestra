"use client";

import { formatDate } from "@trimestra/core";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  deleteContract,
  sendContractEmail,
  setContractStatus,
  updateContract,
} from "@/lib/actions/contracts";
import {
  clientValues,
  DATE_FIELD_KEY,
  dateValue,
  fieldsOf,
  isAutoField,
  profileValues,
  signersOf,
  valuesFor,
  type ContractField,
  type ContractStatus,
  type ContractValues,
} from "@/lib/contracts/fields";
import type { Client, Profile } from "@/lib/data";
import type { Contract } from "@/lib/data/contracts";
import { ContractDocument } from "./contract-document";
import { ContractStatusChip } from "./contract-status-chip";
import { CONTRACT_TEXT_HELP, FIELD, FIELD_ERROR, LABEL } from "./form-classes";
import { SignedDialog } from "./signed-dialog";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function capitalizeFirst(text: string): string {
  return text ? text[0].toLocaleUpperCase("es") + text.slice(1) : text;
}

function trimValues(values: ContractValues): ContractValues {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]));
}

/** Contract editor, live document preview and lifecycle actions. */
export function ContractWorkspace({
  contract,
  clients,
  profile,
  demo,
  readOnly,
}: {
  contract: Contract;
  clients: readonly Client[];
  profile: Profile;
  demo: boolean;
  readOnly: boolean;
}) {
  const router = useRouter();

  /** Reset via `key={contract.id}` on the parent when the selected contract changes. */
  const [clientId, setClientId] = useState(contract.clientId);
  const [date, setDate] = useState(contract.date);
  const [heading, setHeading] = useState(contract.heading);
  const [body, setBody] = useState(contract.body);
  const [values, setValues] = useState<ContractValues>(contract.values);
  const [editingText, setEditingText] = useState(false);
  const [signedOpen, setSignedOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const client = clients.find((item) => item.id === clientId) ?? clients[0];
  const locked = contract.status === "signed" || readOnly;
  /** The date has its own control above, which also writes it out in words. */
  const fields = fieldsOf(body).filter((field) => field.key !== DATE_FIELD_KEY);
  const manualFields = fields.filter((field) => !isAutoField(field.key));
  const autoFields = fields.filter((field) => isAutoField(field.key));
  /** Open from the start only when something the profile or the client should give is missing. */
  const [autoOpen] = useState(() => autoFields.some((field) => !contract.values[field.key]?.trim()));

  const dirty =
    clientId !== contract.clientId ||
    date !== contract.date ||
    heading !== contract.heading ||
    body !== contract.body ||
    JSON.stringify(valuesFor(body, values)) !==
      JSON.stringify(valuesFor(contract.body, contract.values));

  /** What cannot be edited shows what is saved, never a change left halfway. */
  const shown = locked ? contract : { heading, body, values };

  const pdfHref = `/app/contratos/${encodeURIComponent(contract.id)}/pdf?download=1`;
  const signedHref = `/app/contratos/${encodeURIComponent(contract.id)}/firmado`;

  function handleClientChange(nextClientId: string) {
    setClientId(nextClientId);
    const nextClient = clients.find((item) => item.id === nextClientId);
    if (nextClient) {
      setValues((prev) => ({ ...prev, ...clientValues(nextClient) }));
    }
  }

  function handleDateChange(nextDate: string) {
    setDate(nextDate);
    if (ISO_DATE.test(nextDate)) {
      setValues((prev) => ({ ...prev, ...dateValue(nextDate) }));
    }
  }

  function handleBodyChange(nextBody: string) {
    setBody(nextBody);
    const automatic: ContractValues = {
      ...(ISO_DATE.test(date) ? profileValues(profile, date) : {}),
      ...(client ? clientValues(client) : {}),
    };
    setValues((prev) => valuesFor(nextBody, prev, automatic));
  }

  async function run(name: string, action: () => Promise<void>) {
    if (pending) return;
    setPending(name);
    setError(null);
    setNotice(null);
    setFieldErrors({});
    try {
      await action();
    } finally {
      setPending(null);
    }
  }

  function openSigned() {
    setError(null);
    setNotice(null);
    setSignedOpen(true);
  }

  function handleSave() {
    void run("save", async () => {
      const nextHeading = heading.trim();
      const nextBody = body.trim();
      const nextValues = trimValues(valuesFor(nextBody, values));
      const result = await updateContract(contract.id, {
        clientId,
        date,
        heading: nextHeading,
        body: nextBody,
        values: nextValues,
      });
      if (!result.ok) {
        setError(result.error);
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }
      setHeading(nextHeading);
      setBody(nextBody);
      setValues(nextValues);
      setNotice("Cambios guardados.");
      router.refresh();
    });
  }

  function handleSend() {
    const email = client?.email.trim() ?? "";
    if (email && !window.confirm(`Se enviará el contrato en PDF a ${email}. ¿Lo envías?`)) {
      return;
    }
    void run("email", async () => {
      const result = await sendContractEmail(contract.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setNotice(
        result.data.delivered
          ? `Contrato enviado a ${result.data.to}.`
          : `El email para ${result.data.to} se ha dejado en el registro del servidor: falta configurar el correo (SMTP).`,
      );
      router.refresh();
    });
  }

  function handleStatus(nextStatus: ContractStatus) {
    void run("status", async () => {
      const result = await setContractStatus(contract.id, nextStatus);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleUnsign() {
    const message =
      "El contrato volverá a «Enviado»" +
      (contract.hasSignedFile ? " y se borrará la copia firmada que subiste" : "") +
      ". ¿Continuar?";
    if (!window.confirm(message)) return;
    void run("unsign", async () => {
      const result = await setContractStatus(contract.id, "sent");
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleDelete() {
    if (!window.confirm("¿Eliminar este contrato? No se puede deshacer.")) return;
    void run("delete", async () => {
      const result = await deleteContract(contract.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push("/app/contratos");
      router.refresh();
    });
  }

  function renderField(field: ContractField) {
                const auto = isAutoField(field.key);
                const value = values[field.key] ?? "";
                const empty = !value.trim();
                const fieldError = fieldErrors[`values.${field.key}`];
                const inputId = `contract-${contract.id}-field-${field.key}`;
                const hintId = `${inputId}-hint`;
                const errorId = `${inputId}-error`;
                const describedBy = [empty ? hintId : null, fieldError ? errorId : null]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <div
                    key={field.key}
                    className={`${LABEL} ${auto ? "" : "sm:col-span-2"}`}
                  >
                    <label htmlFor={inputId}>{capitalizeFirst(field.label)}</label>
                    {auto ? (
                      <input
                        id={inputId}
                        value={value}
                        onChange={(event) =>
                          setValues((prev) => ({ ...prev, [field.key]: event.target.value }))
                        }
                        aria-invalid={Boolean(fieldError)}
                        aria-describedby={describedBy || undefined}
                        className={`${FIELD} ${fieldError ? FIELD_ERROR : empty ? "border-warning" : ""}`}
                      />
                    ) : (
                      <textarea
                        id={inputId}
                        rows={2}
                        value={value}
                        onChange={(event) =>
                          setValues((prev) => ({ ...prev, [field.key]: event.target.value }))
                        }
                        aria-invalid={Boolean(fieldError)}
                        aria-describedby={describedBy || undefined}
                        className={`${FIELD} ${fieldError ? FIELD_ERROR : empty ? "border-warning" : ""}`}
                      />
                    )}
                    {empty ? (
                      <span id={hintId} className="text-[12px] font-normal text-warning-text">
                        Falta por rellenar
                      </span>
                    ) : null}
                    {fieldError ? (
                      <span
                        id={errorId}
                        role="alert"
                        className="text-[12px] font-normal text-danger"
                      >
                        {fieldError}
                      </span>
                    ) : null}
                  </div>
                );
  }

  return (
    <section className="flex min-w-0 flex-[1_1_560px] flex-col gap-3">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <strong className="flex-1 text-base font-semibold">
            {contract.templateName} · {client?.name ?? "Cliente"}
          </strong>
          <ContractStatusChip status={contract.status} />
        </div>
        {contract.sentAt || contract.signedAt ? (
          <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[13px] text-muted">
            {contract.sentAt ? (
              <span>Enviado el {formatDate(contract.sentAt.slice(0, 10))}</span>
            ) : null}
            {contract.signedAt ? (
              <span>Firmado el {formatDate(contract.signedAt.slice(0, 10))}</span>
            ) : null}
          </div>
        ) : null}
      </div>

      {!locked ? (
        <Card className="flex flex-col gap-3 p-[18px]">
          <h2 className="m-0 text-[15px] font-semibold">Datos del contrato</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className={LABEL}>
              <label htmlFor={`contract-${contract.id}-client`}>Cliente de tu lista</label>
              <select
                id={`contract-${contract.id}-client`}
                value={clientId}
                onChange={(event) => handleClientChange(event.target.value)}
                aria-invalid={Boolean(fieldErrors.clientId)}
                aria-describedby={
                  fieldErrors.clientId ? `contract-${contract.id}-client-error` : undefined
                }
                className={`${FIELD} ${fieldErrors.clientId ? FIELD_ERROR : ""}`}
              >
                {clients.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              {fieldErrors.clientId ? (
                <span
                  id={`contract-${contract.id}-client-error`}
                  role="alert"
                  className="text-[12px] font-normal text-danger"
                >
                  {fieldErrors.clientId}
                </span>
              ) : null}
            </div>

            <div className={LABEL}>
              <label htmlFor={`contract-${contract.id}-date`}>Fecha del contrato</label>
              <input
                id={`contract-${contract.id}-date`}
                type="date"
                value={date}
                onChange={(event) => handleDateChange(event.target.value)}
                aria-invalid={Boolean(fieldErrors.date)}
                aria-describedby={
                  fieldErrors.date ? `contract-${contract.id}-date-error` : undefined
                }
                className={`${FIELD} ${fieldErrors.date ? FIELD_ERROR : ""}`}
              />
              {fieldErrors.date ? (
                <span
                  id={`contract-${contract.id}-date-error`}
                  role="alert"
                  className="text-[12px] font-normal text-danger"
                >
                  {fieldErrors.date}
                </span>
              ) : null}
            </div>
          </div>

          {manualFields.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">{manualFields.map(renderField)}</div>
          ) : null}

          {autoFields.length > 0 ? (
            <details open={autoOpen} className="rounded border border-border px-3 py-2.5">
              <summary className="cursor-pointer text-[13px] font-medium text-ink">
                Datos de las partes, rellenados con tu perfil y la ficha del cliente
              </summary>
              <div className="grid gap-3 pt-3 sm:grid-cols-2">{autoFields.map(renderField)}</div>
            </details>
          ) : null}

          <div className="pt-1">
            <Button variant="secondary" onClick={() => setEditingText((prev) => !prev)}>
              {editingText ? "Ocultar el texto" : "Editar el texto"}
            </Button>
          </div>

          {editingText ? (
            <div className="flex flex-col gap-3 border-t border-border pt-3">
              <div className={LABEL}>
                <label htmlFor={`contract-${contract.id}-heading`}>Título del documento</label>
                <input
                  id={`contract-${contract.id}-heading`}
                  value={heading}
                  onChange={(event) => setHeading(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.heading)}
                  aria-describedby={
                    fieldErrors.heading ? `contract-${contract.id}-heading-error` : undefined
                  }
                  className={`${FIELD} ${fieldErrors.heading ? FIELD_ERROR : ""}`}
                />
                {fieldErrors.heading ? (
                  <span
                    id={`contract-${contract.id}-heading-error`}
                    role="alert"
                    className="text-[12px] font-normal text-danger"
                  >
                    {fieldErrors.heading}
                  </span>
                ) : null}
              </div>

              <div className={LABEL}>
                <label htmlFor={`contract-${contract.id}-body`}>Texto</label>
                <textarea
                  id={`contract-${contract.id}-body`}
                  rows={14}
                  value={body}
                  onChange={(event) => handleBodyChange(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.body)}
                  aria-describedby={
                    fieldErrors.body
                      ? `contract-${contract.id}-body-help contract-${contract.id}-body-error`
                      : `contract-${contract.id}-body-help`
                  }
                  className={`${FIELD} font-mono text-[13px] leading-relaxed ${
                    fieldErrors.body ? FIELD_ERROR : ""
                  }`}
                />
                {fieldErrors.body ? (
                  <span
                    id={`contract-${contract.id}-body-error`}
                    role="alert"
                    className="text-[12px] font-normal text-danger"
                  >
                    {fieldErrors.body}
                  </span>
                ) : null}
                <p
                  id={`contract-${contract.id}-body-help`}
                  className="m-0 text-xs font-normal leading-relaxed text-muted"
                >
                  {CONTRACT_TEXT_HELP}
                </p>
              </div>
            </div>
          ) : null}
        </Card>
      ) : null}

      <ContractDocument
        heading={shown.heading}
        body={shown.body}
        values={shown.values}
        signers={signersOf(shown.values, { me: profile.name, client: client?.name ?? "" })}
      />

      <p className="m-0 text-[13px] text-muted">
        Los campos resaltados se rellenan con los datos del cliente y los tuyos. Cada contrato
        guarda su propia copia: si cambias la ficha del cliente, los contratos ya hechos no cambian.
      </p>

      {dirty && !locked ? <p className="m-0 text-[13px] font-medium text-warning-text">Tienes cambios sin guardar.</p> : null}
      {error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="m-0 text-sm text-success">
          {notice}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2.5">
        {readOnly ? (
          <>
            <a href={pdfHref} className={buttonClass("primary")}>
              Descargar PDF
            </a>
            {contract.hasSignedFile ? (
              <a
                href={signedHref}
                target="_blank"
                rel="noopener"
                className={buttonClass("secondary")}
              >
                Ver copia firmada
              </a>
            ) : null}
          </>
        ) : contract.status === "signed" ? (
          <>
            <a href={pdfHref} className={buttonClass("primary")}>
              Descargar PDF
            </a>
            {!demo ? (
              <>
                {contract.hasSignedFile ? (
                  <a
                    href={signedHref}
                    target="_blank"
                    rel="noopener"
                    className={buttonClass("secondary")}
                  >
                    Ver copia firmada
                  </a>
                ) : (
                  <Button variant="secondary" onClick={openSigned}>
                    Subir copia firmada
                  </Button>
                )}
                <Button variant="ghost" disabled={pending !== null} onClick={handleUnsign}>
                  {pending === "unsign" ? "Actualizando…" : "Quitar marca de firmado"}
                </Button>
                <Button variant="danger" disabled={pending !== null} onClick={handleDelete}>
                  {pending === "delete" ? "Eliminando…" : "Eliminar"}
                </Button>
              </>
            ) : null}
          </>
        ) : (
          <>
            {demo ? (
              <DemoGuardButton
                demo
                variant="primary"
                title="El contrato no se guardará"
                message="En la demo no se guardan cambios. Crea tu cuenta para redactar contratos y enviarlos a firmar."
              >
                Guardar cambios
              </DemoGuardButton>
            ) : (
              <Button variant="primary" disabled={!dirty || pending !== null} onClick={handleSave}>
                {pending === "save" ? "Guardando…" : "Guardar cambios"}
              </Button>
            )}

            {dirty ? (
              <Button
                variant="secondary"
                disabled
                title="Guarda los cambios antes de descargar"
              >
                Descargar PDF
              </Button>
            ) : (
              <a href={pdfHref} className={buttonClass("secondary")}>
                Descargar PDF
              </a>
            )}

            {dirty ? (
              <Button
                variant="secondary"
                disabled
                title="Guarda los cambios antes de enviarlo"
              >
                Enviar para firmar
              </Button>
            ) : (
              <DemoGuardButton
                demo={demo}
                variant="secondary"
                title="El contrato no se enviará"
                message="En la demo no se envían correos. Crea tu cuenta para mandar el contrato a tu cliente."
                onAction={handleSend}
              >
                {pending === "email" ? "Enviando…" : "Enviar para firmar"}
              </DemoGuardButton>
            )}

            {contract.status === "draft" ? (
              <DemoGuardButton
                demo={demo}
                variant="secondary"
                title="El contrato no cambiará"
                message="En la demo no se guardan cambios."
                onAction={() => handleStatus("sent")}
              >
                {pending === "status" ? "Actualizando…" : "Marcar como enviado"}
              </DemoGuardButton>
            ) : (
              <DemoGuardButton
                demo={demo}
                variant="ghost"
                title="El contrato no cambiará"
                message="En la demo no se guardan cambios."
                onAction={() => handleStatus("draft")}
              >
                {pending === "status" ? "Actualizando…" : "Volver a borrador"}
              </DemoGuardButton>
            )}

            {demo ? (
              <DemoGuardButton
                demo
                variant={contract.status === "sent" ? "primary" : "secondary"}
                title="No se subirá ningún PDF"
                message="En la demo no se guardan archivos firmados. Crea tu cuenta para archivar la versión firmada del contrato."
              >
                Marcar como firmado
              </DemoGuardButton>
            ) : (
              <Button
                variant={contract.status === "sent" ? "primary" : "secondary"}
                disabled={dirty || pending !== null}
                title={dirty ? "Guarda los cambios antes de marcarlo como firmado" : undefined}
                onClick={openSigned}
              >
                Marcar como firmado
              </Button>
            )}

            {!demo ? (
              <Button variant="danger" disabled={pending !== null} onClick={handleDelete}>
                {pending === "delete" ? "Eliminando…" : "Eliminar"}
              </Button>
            ) : null}
          </>
        )}
      </div>

      {!readOnly && !demo ? (
        <SignedDialog
          open={signedOpen}
          contractId={contract.id}
          alreadySigned={contract.status === "signed"}
          onClose={() => setSignedOpen(false)}
        />
      ) : null}
    </section>
  );
}
