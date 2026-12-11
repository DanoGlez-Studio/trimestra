import "server-only";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, schema } from "@/db";
import { LEGAL_VERSION } from "./content";
import { getLegalOwner } from "./owner";

const hasAccepted = cache(async (userId: string): Promise<boolean> => {
  const [row] = await db
    .select({ userId: schema.legalAcceptances.userId })
    .from(schema.legalAcceptances)
    .where(and(eq(schema.legalAcceptances.userId, userId), eq(schema.legalAcceptances.version, LEGAL_VERSION)))
    .limit(1);
  return Boolean(row);
});

/** Whether this person can use the service: they accepted the current terms, or there are none. */
export async function hasAcceptedTerms(userId: string): Promise<boolean> {
  return !getLegalOwner() || (await hasAccepted(userId));
}

/** Sends whoever has not accepted the current terms to accept them, then on to `next`. */
export async function requireAcceptedTerms(userId: string, next = "/app"): Promise<void> {
  if (await hasAcceptedTerms(userId)) return;
  redirect(`/condiciones?next=${encodeURIComponent(next)}`);
}
