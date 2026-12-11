import "server-only";
import type { z } from "zod";
import { getBillingAccess } from "@/lib/billing/access";
import { getCurrentWorkspace, type CurrentWorkspace } from "@/lib/workspace";

/** Result returned by every server action, safe to send to the browser. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const DEMO_ERROR = "En la demo no se guardan cambios.";
const READ_ONLY_ERROR = "Tu acceso a este espacio es de solo lectura.";
const AGENT_READ_ONLY_ERROR = "Esta clave es de solo lectura. Crea otra con permiso de escritura en Ajustes, Agentes de IA.";
const AGENT_FORBIDDEN_ERROR = "Un agente de IA no puede hacer este cambio. Hazlo en la web.";
const NO_PLAN_ERROR = "Necesitas una suscripción activa para guardar cambios. Puedes activarla en Plan y facturación.";

/** Expected failure, shown to the user; `fieldErrors` marks the fields to review. */
export class ActionError extends Error {
  constructor(
    message: string,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}

/** The person may edit this workspace: never in the demo, never for viewers. */
async function requireEditor(): Promise<CurrentWorkspace> {
  const workspace = await getCurrentWorkspace();
  if (workspace.demo) throw new ActionError(DEMO_ERROR);
  if (workspace.role === "viewer") throw new ActionError(READ_ONLY_ERROR);
  if (workspace.agent && !workspace.agent.canWrite) throw new ActionError(AGENT_READ_ONLY_ERROR);
  return workspace;
}

/**
 * Workspace of the current request, only if it may write: an editor and, in the
 * hosted edition, a subscription. All writes of business data go through this.
 */
export async function requireWritableWorkspace(): Promise<CurrentWorkspace> {
  const workspace = await requireEditor();
  if (!(await getBillingAccess()).canWrite) throw new ActionError(NO_PLAN_ERROR);
  return workspace;
}

/**
 * The signed-in person, never an AI agent: for anything that concerns the
 * account itself rather than its invoices, clients or expenses.
 */
export async function requirePerson(): Promise<CurrentWorkspace & { userId: string }> {
  const workspace = await getCurrentWorkspace();
  if (workspace.demo || !workspace.userId) throw new ActionError(DEMO_ERROR);
  if (workspace.agent) throw new ActionError(AGENT_FORBIDDEN_ERROR);
  return { ...workspace, userId: workspace.userId };
}

/** For the fiscal profile, which can be filled in before choosing a plan. */
export async function requireOwner(): Promise<CurrentWorkspace> {
  const workspace = await requireEditor();
  if (workspace.agent) throw new ActionError(AGENT_FORBIDDEN_ERROR);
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
    if (error instanceof ActionError) return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    // redirect() and notFound() use thrown errors; let Next handle them.
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error("[action]", error);
    return { ok: false, error: "No hemos podido guardar los cambios. Inténtalo de nuevo." };
  }
}
