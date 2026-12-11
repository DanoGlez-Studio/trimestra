import "server-only";
import { getMode } from "@/lib/mode";

/** Who runs this hosted service, from the environment. */
export interface LegalOwner {
  name: string;
  taxId: string;
  address: string;
  email: string;
  email2: string;
  /** Place whose courts are competent. */
  courts: string;
}

/**
 * Null when the data is incomplete or this is not the hosted edition: then
 * there are no legal pages and nobody is asked to accept anything.
 */
export function getLegalOwner(): LegalOwner | null {
  if (getMode() !== "hosted") return null;
  const owner: LegalOwner = {
    name: process.env.LEGAL_NAME ?? "",
    taxId: process.env.LEGAL_TAX_ID ?? "",
    address: process.env.LEGAL_ADDRESS ?? "",
    email: process.env.LEGAL_EMAIL ?? "",
    email2: process.env.LEGAL_EMAIL_2 ?? "",
    courts: process.env.LEGAL_COURTS ?? "",
  };
  return Object.values(owner).every(Boolean) ? owner : null;
}
