import type { Row } from "./cells";

/** Excel in Spanish saves CSV as windows-1252 and everything else as UTF-8. */
export function decodeText(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** The separator that splits the first lines into more columns, ignoring quoted text. */
function separatorOf(text: string): string {
  const sample = text.slice(0, 5000).replace(/"[^"]*"/g, "");
  const count = (separator: string) => sample.split(separator).length;
  // `;` wins ties: with it, commas are usually decimals.
  return [";", "\t", ","].reduce((best, next) => (count(next) > count(best) ? next : best));
}

/** Rows of a CSV with `;`, `,` or tabs; quoted cells can contain separators and line breaks. */
export function parseCsv(input: string): Row[] {
  const text = input.replace(/^﻿/, "");
  const separator = separatorOf(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    row.push(cell);
    cell = "";
  };
  const endRow = () => {
    endCell();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === separator) endCell();
    else if (char === "\n") endRow();
    else if (char !== "\r") cell += char;
  }
  if (cell || row.length > 0) endRow();
  return rows;
}
