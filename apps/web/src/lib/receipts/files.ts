/** What can be uploaded as a receipt. Shared by the browser and the server. */
export const RECEIPT_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
} as const;

export type ReceiptType = keyof typeof RECEIPT_TYPES;

export const RECEIPT_ACCEPT = Object.keys(RECEIPT_TYPES).join(",");
export const MAX_RECEIPT_MB = 10;
/** Automatic readings per workspace and calendar month. */
export const MONTHLY_READINGS = 200;

export const isReceiptType = (type: string): type is ReceiptType => type in RECEIPT_TYPES;

/** The real type, from the first bytes: the one the browser sends can be anything. */
export function sniffReceiptType(bytes: Uint8Array): ReceiptType | null {
  const starts = (...signature: number[]) => signature.every((byte, i) => bytes[i] === byte);
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  if (starts(0x25, 0x50, 0x44, 0x46)) return "application/pdf";
  return null;
}

/** What was read from a receipt, in cents. Every field may be missing. */
export interface ReceiptFields {
  supplier: string | null;
  date: string | null;
  base: number | null;
  tax: number | null;
  category: string | null;
}
