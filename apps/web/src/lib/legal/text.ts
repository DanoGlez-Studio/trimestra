export type Block =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "table"; header: string[]; rows: string[][] };

/** Fills `{{key}}`. A missing value is an error: a legal text must never show a gap. */
export function fillPlaceholders(text: string, values: Readonly<Record<string, string>>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = values[key];
    if (!value) throw new Error(`Missing legal value: ${key}`);
    return value;
  });
}

const cells = (row: string) => row.replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());

/** Parses the subset of Markdown used by the legal texts: ###, lists, tables and paragraphs. */
export function parseBlocks(text: string): Block[] {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((chunk): Block => {
      const lines = chunk.split("\n");
      if (lines[0].startsWith("### ")) return { type: "heading", text: lines[0].slice(4) };
      if (lines[0].startsWith("|")) {
        return { type: "table", header: cells(lines[0]), rows: lines.slice(2).map(cells) };
      }
      if (lines[0].startsWith("- ")) return { type: "list", ordered: false, items: lines.map((l) => l.slice(2)) };
      if (/^\d+\. /.test(lines[0])) {
        // "1. Qué regulan" never reaches here: those are headings.
        return { type: "list", ordered: true, items: lines.map((l) => l.replace(/^\d+\. /, "")) };
      }
      return { type: "paragraph", text: lines.join(" ") };
    });
}

/** Only paths of this site are allowed as a destination. */
export function safeNext(value: unknown): string {
  return typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : "/app";
}
