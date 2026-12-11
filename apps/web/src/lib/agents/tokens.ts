import { createHash, randomBytes } from "node:crypto";

/** Recognisable, so secret scanners and people can tell what a leaked key is. */
const PREFIX = "trimestra_";
const PATTERN = /^trimestra_[A-Za-z0-9_-]{43}$/;
const DAY = 24 * 60 * 60 * 1000;

export interface NewToken {
  /** The key itself. Shown once and never stored. */
  token: string;
  tokenHash: string;
  hint: string;
}

/**
 * SHA-256 is enough here, unlike for passwords: a key has 256 random bits, so
 * it cannot be guessed from its hash.
 */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function generateToken(): NewToken {
  const token = PREFIX + randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token), hint: token.slice(-4) };
}

export const expiryFrom = (now: Date, days: number) => new Date(now.getTime() + days * DAY);

/** The key of an `Authorization: Bearer …` header, or null if it cannot be one of ours. */
export function readBearer(header: string | null): string | null {
  const token = header?.match(/^Bearer +(\S+)\s*$/i)?.[1];
  return token && PATTERN.test(token) ? token : null;
}
