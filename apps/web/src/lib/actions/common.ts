import "server-only";
import type { z } from "zod";
import { getCurrentWorkspace, type CurrentWorkspace } from "@/lib/workspace";

/** Result returned by every server action, safe to send to the browser. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const DEMO_ERROR = "En la demo no se guardan cambios.";
const READ_ONLY_ERROR = "Tu acceso a este espacio es de solo lectura.";

export class ActionError extends Error {}

/**
 * Workspace of the current request, only if it may write: never in the demo,
 * never for viewers. All writes must go through this.
 */
export async function requireWritableWorkspace(): Promise<CurrentWorkspace> {
  const workspace = await getCurrentWorkspace();
  if (workspace.demo) throw new ActionError(DEMO_ERROR);
  if (workspace.role === "viewer") throw new ActionError(READ_ONLY_ERROR);
  return workspace;
}

export async function requireOwner(): Promise<CurrentWorkspace> {
  const workspace = await requireWritableWorkspace();
  if (workspace.role !== "owner") throw new ActionError("Solo la persona titular puede hacer este cambio.");
  return workspace;
}

/** Turns zod issues into `{ field: message }` for inline form errors. */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    out[key] ??= issue.message;
  }
  return out;
}

/**
 * Runs an action body and converts expected failures into an ActionResult.
 * Unexpected errors are logged and reported generically (no internals leak).
 */
export async function runAction<T>(body: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await body() };
  } catch (error) {
    if (error instanceof ActionError) return { ok: false, error: error.message };
    // redirect() and notFound() use thrown errors; let Next handle them.
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error("[action]", error);
    return { ok: false, error: "No hemos podido guardar los cambios. Inténtalo de nuevo." };
  }
}
