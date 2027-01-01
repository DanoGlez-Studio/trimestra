import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "@/db";
import type { ContractStatus, ContractValues } from "@/lib/contracts/fields";
import { BUILT_IN_TEMPLATES, type ContractTemplate } from "@/lib/contracts/templates";
import { getCurrentWorkspace } from "@/lib/workspace";

export interface Contract {
  id: string;
  clientId: string;
  /** Name of the template it was made from. */
  templateName: string;
  heading: string;
  body: string;
  values: ContractValues;
  date: string;
  status: ContractStatus;
  sentAt?: string;
  signedAt?: string;
  /** Whether the signed copy was uploaded. */
  hasSignedFile: boolean;
}

/** Stored values are read defensively: only strings are kept. */
export function parseContractValues(raw: unknown): ContractValues {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

/** Contracts of a workspace, newest first. Never selects the signed file itself. */
export async function contractsOf(workspaceId: string, id?: string): Promise<Contract[]> {
  const rows = await db
    .select({ contract: schema.contracts, fileOf: schema.contractFiles.contractId })
    .from(schema.contracts)
    .leftJoin(schema.contractFiles, eq(schema.contractFiles.contractId, schema.contracts.id))
    .where(and(eq(schema.contracts.workspaceId, workspaceId), id ? eq(schema.contracts.id, id) : undefined))
    .orderBy(desc(schema.contracts.date), desc(schema.contracts.createdAt));
  return rows.map(({ contract: c, fileOf }) => ({
    id: c.id,
    clientId: c.clientId,
    templateName: c.templateName,
    heading: c.heading,
    body: c.body,
    values: parseContractValues(c.fieldValues),
    date: c.date,
    status: c.status,
    sentAt: c.sentAt?.toISOString(),
    signedAt: c.signedAt?.toISOString(),
    hasSignedFile: Boolean(fileOf),
  }));
}

export const getContracts = cache(async (): Promise<Contract[]> => contractsOf((await getCurrentWorkspace()).workspaceId));

export async function getContract(id: string): Promise<Contract | undefined> {
  return (await getContracts()).find((contract) => contract.id === id);
}

/** A workspace's own templates, by name. */
export async function ownTemplatesOf(workspaceId: string): Promise<ContractTemplate[]> {
  const rows = await db
    .select()
    .from(schema.contractTemplates)
    .where(eq(schema.contractTemplates.workspaceId, workspaceId))
    .orderBy(asc(schema.contractTemplates.name));
  return rows.map(({ id, name, heading, body }) => ({ id, name, heading, body, builtIn: false }));
}

/** Every template the workspace can use: its own first, then the ones that come with Trimestra. */
export const getContractTemplates = cache(async (): Promise<ContractTemplate[]> => {
  const { workspaceId } = await getCurrentWorkspace();
  return [...(await ownTemplatesOf(workspaceId)), ...BUILT_IN_TEMPLATES];
});
