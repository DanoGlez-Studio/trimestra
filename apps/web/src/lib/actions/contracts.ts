"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { clientValues, profileValues, valuesFor, type ContractStatus } from "@/lib/contracts/fields";
import { BUILT_IN_TEMPLATES, isBuiltInTemplate, type ContractTemplate } from "@/lib/contracts/templates";
import { profileOf } from "@/lib/data";
import { ActionError, fieldErrorsOf, requireWritableWorkspace, runAction, type ActionResult } from "./common";
import {
  contractInput,
  contractTemplateInput,
  newContractInput,
  type ContractInput,
  type ContractTemplateInput,
  type NewContractInput,
} from "./schemas";

/* Contracts and the workspace's own contract templates. */

function invalid(error: Parameters<typeof fieldErrorsOf>[0]): ActionResult<never> {
  return { ok: false, error: "Revisa los campos marcados.", fieldErrors: fieldErrorsOf(error) };
}

const refreshApp = () => revalidatePath("/app", "layout");

const SIGNED_ERROR = "Un contrato firmado ya no se puede cambiar. Quita antes la marca de firmado.";

async function clientOf(workspaceId: string, clientId: string) {
  const [client] = await db
    .select()
    .from(schema.clients)
    .where(and(eq(schema.clients.id, clientId), eq(schema.clients.workspaceId, workspaceId)))
    .limit(1);
  if (!client) throw new ActionError("El cliente no existe.", { clientId: "Elige un cliente." });
  return client;
}

async function templateOf(workspaceId: string, templateId: string): Promise<Omit<ContractTemplate, "builtIn">> {
  if (isBuiltInTemplate(templateId)) {
    const builtIn = BUILT_IN_TEMPLATES.find((template) => template.id === templateId);
    if (builtIn) return builtIn;
  } else {
    const [own] = await db
      .select()
      .from(schema.contractTemplates)
      .where(and(eq(schema.contractTemplates.id, templateId), eq(schema.contractTemplates.workspaceId, workspaceId)))
      .limit(1);
    if (own) return own;
  }
  throw new ActionError("La plantilla no existe.", { templateId: "Elige una plantilla." });
}

async function statusOf(workspaceId: string, id: string): Promise<ContractStatus> {
  const [contract] = await db
    .select({ status: schema.contracts.status })
    .from(schema.contracts)
    .where(and(eq(schema.contracts.id, id), eq(schema.contracts.workspaceId, workspaceId)))
    .limit(1);
  if (!contract) throw new ActionError("El contrato no existe.");
  return contract.status;
}

/* ------------------------------ Contracts ---------------------------- */

/** A draft from a template, with everything known about the client and the profile already filled in. */
export async function createContract(input: NewContractInput): Promise<ActionResult<{ id: string }>> {
  const parsed = newContractInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const { templateId, clientId, date } = parsed.data;
    const [template, client, profile] = await Promise.all([
      templateOf(workspaceId, templateId),
      clientOf(workspaceId, clientId),
      profileOf(workspaceId),
    ]);
    const id = crypto.randomUUID();
    await db.insert(schema.contracts).values({
      id,
      workspaceId,
      clientId,
      templateName: template.name,
      heading: template.heading,
      body: template.body,
      fieldValues: valuesFor(template.body, {}, { ...profileValues(profile, date), ...clientValues(client) }),
      date,
    });
    refreshApp();
    return { id };
  });
}

/** Saves the text and the fields of a contract that is not signed yet. */
export async function updateContract(id: string, input: ContractInput): Promise<ActionResult<{ id: string }>> {
  const parsed = contractInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    if ((await statusOf(workspaceId, id)) === "signed") throw new ActionError(SIGNED_ERROR);
    const { clientId, date, heading, body, values } = parsed.data;
    await clientOf(workspaceId, clientId);
    await db
      .update(schema.contracts)
      .set({ clientId, date, heading, body, fieldValues: valuesFor(body, values) })
      .where(and(eq(schema.contracts.id, id), eq(schema.contracts.workspaceId, workspaceId)));
    refreshApp();
    return { id };
  });
}

/**
 * Moves a contract between draft, sent and signed by hand. Taking the signed
 * mark away also deletes the signed copy: it no longer matches the contract.
 */
export async function setContractStatus(id: string, status: ContractStatus): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    if (status !== "draft" && status !== "sent" && status !== "signed") throw new ActionError("Estado no válido.");
    const current = await statusOf(workspaceId, id);
    if (current === status) return undefined;
    const now = new Date();
    await db.transaction(async (tx) => {
      if (current === "signed") {
        await tx
          .delete(schema.contractFiles)
          .where(and(eq(schema.contractFiles.contractId, id), eq(schema.contractFiles.workspaceId, workspaceId)));
      }
      await tx
        .update(schema.contracts)
        .set(
          status === "signed"
            ? { status, signedAt: now }
            : status === "sent"
              ? { status, signedAt: null, ...(current === "draft" ? { sentAt: now } : {}) }
              : { status, signedAt: null, sentAt: null },
        )
        .where(and(eq(schema.contracts.id, id), eq(schema.contracts.workspaceId, workspaceId)));
    });
    refreshApp();
    return undefined;
  });
}

export async function deleteContract(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const [result] = await db
      .delete(schema.contracts)
      .where(and(eq(schema.contracts.id, id), eq(schema.contracts.workspaceId, workspaceId)));
    if (result.affectedRows === 0) throw new ActionError("El contrato no existe.");
    refreshApp();
    return undefined;
  });
}

/**
 * Emails the contract to its client with the PDF attached and marks it as
 * sent. Without SMTP configured the message is only logged.
 */
export async function sendContractEmail(id: string): Promise<ActionResult<{ to: string; delivered: boolean }>> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const current = await statusOf(workspaceId, id);
    const { emailContract } = await import("@/lib/contracts/send");
    const sent = await emailContract(workspaceId, id);
    await db
      .update(schema.contracts)
      .set({ sentAt: new Date(), ...(current === "draft" ? { status: "sent" as const } : {}) })
      .where(and(eq(schema.contracts.id, id), eq(schema.contracts.workspaceId, workspaceId)));
    refreshApp();
    return sent;
  });
}

/* ------------------------------ Templates ---------------------------- */

export async function createContractTemplate(input: ContractTemplateInput): Promise<ActionResult<{ id: string }>> {
  const parsed = contractTemplateInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const id = crypto.randomUUID();
    await db.insert(schema.contractTemplates).values({ id, workspaceId, ...parsed.data });
    refreshApp();
    return { id };
  });
}

export async function updateContractTemplate(id: string, input: ContractTemplateInput): Promise<ActionResult<{ id: string }>> {
  const parsed = contractTemplateInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const [result] = await db
      .update(schema.contractTemplates)
      .set(parsed.data)
      .where(and(eq(schema.contractTemplates.id, id), eq(schema.contractTemplates.workspaceId, workspaceId)));
    if (result.affectedRows === 0) throw new ActionError("La plantilla no existe.");
    refreshApp();
    return { id };
  });
}

/** Contracts already made from it keep their own text. */
export async function deleteContractTemplate(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const { workspaceId } = await requireWritableWorkspace();
    const [result] = await db
      .delete(schema.contractTemplates)
      .where(and(eq(schema.contractTemplates.id, id), eq(schema.contractTemplates.workspaceId, workspaceId)));
    if (result.affectedRows === 0) throw new ActionError("La plantilla no existe.");
    refreshApp();
    return undefined;
  });
}
