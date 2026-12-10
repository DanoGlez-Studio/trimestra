"use server";

import type { TaxRegion } from "@trimestra/core";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentWorkspace } from "@/lib/workspace";

const REGIONS: readonly TaxRegion[] = ["canarias", "peninsula"];

/** Saves the tax region chosen at sign-up on the signed-in user's own workspace. */
export async function setWorkspaceRegion(region: TaxRegion): Promise<{ ok: boolean }> {
  if (!REGIONS.includes(region)) return { ok: false };
  const { workspaceId, role, demo } = await getCurrentWorkspace();
  if (demo || role !== "owner") return { ok: false };
  await db.update(schema.workspaces).set({ region }).where(eq(schema.workspaces.id, workspaceId));
  return { ok: true };
}
