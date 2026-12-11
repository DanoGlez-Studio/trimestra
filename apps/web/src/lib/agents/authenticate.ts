import { billingAccessOf } from "@/lib/billing/access";
import "server-only";
import { hasAcceptedTerms } from "@/lib/legal/acceptance";
import type { AgentWorkspace } from "./identity";
import { findToken, markUsed } from "./store";
import { hashToken, readBearer } from "./tokens";

/** `last_used_at` is only informative: writing it once a minute is enough. */
const LAST_USED_EVERY = 60 * 1000;

export type Authentication =
  | { ok: true; tokenId: string; workspace: AgentWorkspace }
  | { ok: false; status: 401 | 403; error: string };

const INVALID = "La clave falta, no es correcta o se ha revocado. Revisa la conexión o crea otra en Ajustes, Agentes de IA.";
const EXPIRED = "Esta clave ha caducado. Crea otra en Ajustes, Agentes de IA.";
const NO_ACCESS = "Ya no tienes acceso a esta cuenta: su plan no incluye invitar a otras personas.";
const TERMS = "Hay condiciones de uso nuevas. Entra en Trimestra y acéptalas para volver a conectar tu agente.";

/**
 * Checks the key on every request, so revoking it, losing access to the
 * workspace or changing role takes effect at once.
 */
export async function authenticateAgent(authorization: string | null, now = new Date()): Promise<Authentication> {
  const token = readBearer(authorization);
  if (!token) return { ok: false, status: 401, error: INVALID };

  const row = await findToken(hashToken(token));
  if (!row) return { ok: false, status: 401, error: INVALID };
  if (row.expiresAt <= now) return { ok: false, status: 401, error: EXPIRED };
  if (!(await hasAcceptedTerms(row.userId))) return { ok: false, status: 403, error: TERMS };
  // Someone else's workspace is only open while it has Pro (see `getMemberships`).
  if (row.role !== "owner" && !(await billingAccessOf(row.workspaceId)).hasPro) return { ok: false, status: 403, error: NO_ACCESS };

  if (!row.lastUsedAt || now.getTime() - row.lastUsedAt.getTime() > LAST_USED_EVERY) {
    await markUsed(row.id, now);
  }

  return {
    ok: true,
    tokenId: row.id,
    workspace: {
      workspaceId: row.workspaceId,
      userId: row.userId,
      role: row.role,
      demo: false,
      agent: { canWrite: row.scope === "write" },
    },
  };
}
