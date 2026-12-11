import { findDocumentRate, isRateOfRegion, REGIONS, type TaxRegion } from "@trimestra/core";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { ActionError } from "./common";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Current tax region of a workspace. */
export async function regionOf(tx: Tx, workspaceId: string): Promise<TaxRegion> {
  const [workspace] = await tx
    .select({ region: schema.workspaces.region })
    .from(schema.workspaces)
    .where(eq(schema.workspaces.id, workspaceId));
  return workspace.region;
}

/**
 * New documents, and drafts about to be issued, must use a tax of the current
 * region. Documents already issued keep theirs when the region changes.
 */
export function assertRateOfRegion(region: TaxRegion, rateId: string): void {
  if (isRateOfRegion(region, rateId)) return;
  const message = `Tu región fiscal usa ${REGIONS[region].tax}. Elige un tipo de ${REGIONS[region].tax}.`;
  throw new ActionError(message, { taxRateId: message });
}

/** A draft can still carry the tax of the previous region: it has to be reviewed first. */
export function assertDraftCanBeIssued(region: TaxRegion, rateId: string): void {
  if (isRateOfRegion(region, rateId)) return;
  throw new ActionError(
    `Este borrador lleva ${findDocumentRate(rateId).label} y tu región fiscal usa ${REGIONS[region].tax}. Edítalo, revisa el tipo y vuelve a emitirlo.`,
  );
}
