/** Portal accent from the client-portal design (violet). Kept local so app tokens stay unchanged. */
export const PORTAL_ACCENT = "#6D28D9";

export const DEFAULT_CLIENT_ID = "c2";

/** Reads `?cliente=` from search params; falls back to the demo sample client. */
export function resolveClientId(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const trimmed = value?.trim();
  return trimmed || DEFAULT_CLIENT_ID;
}

export function clientQuery(clientId: string): string {
  return `cliente=${encodeURIComponent(clientId)}`;
}

/** Short greeting name: drop common company suffixes. */
export function shortClientName(name: string): string {
  return name
    .replace(/\s+S\.?\s*L\.?\s*P\.?\s*$/i, "")
    .replace(/\s+S\.?\s*L\.?\s*$/i, "")
    .replace(/\s+S\.?\s*A\.?\s*$/i, "")
    .trim();
}
