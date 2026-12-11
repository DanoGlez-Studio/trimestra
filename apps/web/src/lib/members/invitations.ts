import { createHash, randomBytes } from "node:crypto";

export const newInvitationToken = () => randomBytes(32).toString("base64url");
export const hashInvitationToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const isInvitationToken = (value: string) => /^[A-Za-z0-9_-]{43}$/.test(value);

export const INVITATION_DAYS = 7;

export const ROLE_LABEL = { owner: "Titular", editor: "Puede editar", viewer: "Solo consulta" } as const;

export const ROLE_DESCRIPTION = {
  editor: "Ve y modifica facturas, presupuestos, clientes y gastos. No puede cambiar tu plan ni invitar a nadie.",
  viewer: "Ve y descarga todo, sin cambiar nada. Lo habitual para una gestoría.",
} as const;

/** Lower case and without spaces, so the same address always matches. */
export const normalizeEmail = (email: string) => email.trim().toLowerCase();
