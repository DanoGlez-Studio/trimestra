/**
 * The text of a contract. Shared by the browser, the server and the PDF.
 *
 * A contract is plain text with blank lines between paragraphs, `**bold**` and
 * fields written as `{{name of the field}}`. Some fields fill themselves from
 * the client and the profile (`AUTO_FIELDS`); the person types the others.
 * A contract keeps its own copy of every value, so changing a client later
 * never rewrites a contract that was already sent or signed.
 */
import { monthLong, parseISODate } from "@trimestra/core";
import type { Client, Profile } from "@/lib/data/types";

export type ContractStatus = "draft" | "sent" | "signed";

export const CONTRACT_STATUS_LABEL: Record<ContractStatus, string> = {
  draft: "Borrador",
  sent: "Enviado",
  signed: "Firmado",
};

/** Field values by `fieldKey`. */
export type ContractValues = Record<string, string>;

export const MAX_CONTRACT_BODY = 30_000;
export const MAX_CONTRACT_FIELDS = 60;
export const MAX_FIELD_LABEL = 80;
export const MAX_FIELD_VALUE = 2_000;
export const MAX_SIGNED_FILE_MB = 10;

/** Fields that are filled in without asking, as they are written in a template. */
export const AUTO_FIELDS = {
  myName: "mi nombre",
  myNif: "mi NIF",
  myAddress: "mi dirección",
  clientName: "cliente",
  clientNif: "NIF del cliente",
  clientAddress: "dirección del cliente",
  place: "lugar",
  date: "fecha",
} as const;

const FIELD = /\{\{([^{}\n]+)\}\}/g;

/** Fields are the same whatever their capitals or spacing: `{{ Mi NIF }}` is `{{mi nif}}`. */
export function fieldKey(label: string): string {
  return label.trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
}

export interface ContractField {
  key: string;
  /** As written the first time it appears. */
  label: string;
}

/** The fields of a text, in order and without repeats. */
export function fieldsOf(body: string): ContractField[] {
  const seen = new Map<string, ContractField>();
  for (const match of body.matchAll(FIELD)) {
    const label = match[1].trim().replace(/\s+/g, " ");
    const key = fieldKey(label);
    if (key && !seen.has(key)) seen.set(key, { key, label });
  }
  return [...seen.values()];
}

/** `22 de diciembre de 2026`. */
export function contractDate(iso: string): string {
  const date = parseISODate(iso);
  return `${date.getUTCDate()} de ${monthLong(date.getUTCMonth()).toLocaleLowerCase("es")} de ${date.getUTCFullYear()}`;
}

/** The town of an address such as "Calle Ejemplo 12, 38001 Santa Cruz de Tenerife". */
export function placeOf(address: string): string {
  const parts = address.split(",").map((part) => part.trim());
  if (parts.length < 2) return "";
  return parts[parts.length - 1].replace(/^\d{5}\s+/, "").trim();
}

const AUTO_KEYS = Object.fromEntries(Object.entries(AUTO_FIELDS).map(([name, label]) => [name, fieldKey(label)])) as Record<
  keyof typeof AUTO_FIELDS,
  string
>;

/** Key of the field printed from the contract's date: the date is chosen once, not typed twice. */
export const DATE_FIELD_KEY = AUTO_KEYS.date;

export function isAutoField(key: string): boolean {
  return Object.values(AUTO_KEYS).includes(key);
}

/** The values taken from the freelancer's profile and the date. */
export function profileValues(profile: Pick<Profile, "name" | "nif" | "address">, date: string): ContractValues {
  return {
    [AUTO_KEYS.myName]: profile.name,
    [AUTO_KEYS.myNif]: profile.nif,
    [AUTO_KEYS.myAddress]: profile.address,
    [AUTO_KEYS.place]: placeOf(profile.address),
    [AUTO_KEYS.date]: contractDate(date),
  };
}

/** The values taken from the client's record. */
export function clientValues(client: Pick<Client, "name" | "nif" | "address">): ContractValues {
  return {
    [AUTO_KEYS.clientName]: client.name,
    [AUTO_KEYS.clientNif]: client.nif,
    [AUTO_KEYS.clientAddress]: client.address,
  };
}

/** The date as it is printed, for when only the date changes. */
export function dateValue(date: string): ContractValues {
  return { [AUTO_KEYS.date]: contractDate(date) };
}

/**
 * One value for each field of the text and nothing else: what was typed
 * before, or else what fills itself, or else empty.
 */
export function valuesFor(body: string, typed: ContractValues, automatic: ContractValues = {}): ContractValues {
  return Object.fromEntries(fieldsOf(body).map(({ key }) => [key, typed[key] ?? automatic[key] ?? ""]));
}

/** Labels of the fields that are still empty. */
export function missingFields(body: string, values: ContractValues): string[] {
  return fieldsOf(body)
    .filter(({ key }) => !values[key]?.trim())
    .map(({ label }) => label);
}

export interface ContractSegment {
  text: string;
  bold: boolean;
  /** Set when the text is the value of a field. */
  field?: { label: string; empty: boolean };
}

/**
 * The text ready to print: paragraphs made of segments. An empty field prints
 * its name in brackets, so a gap is never mistaken for finished text.
 */
export function renderContract(body: string, values: ContractValues): ContractSegment[][] {
  return body
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => {
      const segments: ContractSegment[] = [];
      paragraph.split("**").forEach((chunk, index) => {
        const bold = index % 2 === 1;
        let last = 0;
        for (const match of chunk.matchAll(FIELD)) {
          if (match.index > last) segments.push({ text: chunk.slice(last, match.index), bold });
          const label = match[1].trim().replace(/\s+/g, " ");
          const value = values[fieldKey(label)]?.trim() ?? "";
          segments.push({ text: value || `[${label}]`, bold, field: { label, empty: !value } });
          last = match.index + match[0].length;
        }
        if (last < chunk.length) segments.push({ text: chunk.slice(last), bold });
      });
      return segments;
    });
}

/** The two names under the signature lines. */
export function signersOf(values: ContractValues, fallback: { me: string; client: string }): [string, string] {
  return [values[AUTO_KEYS.myName]?.trim() || fallback.me, values[AUTO_KEYS.clientName]?.trim() || fallback.client];
}
