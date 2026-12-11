import { describe, expect, it } from "vitest";
import { LEGAL_PAGES, LEGAL_VERSION } from "./content";
import { fillPlaceholders, parseBlocks, safeNext } from "./text";

const owner = { name: "Ana", taxId: "00000000T", address: "Calle 1", email: "a@example.com", email2: "b@example.com", courts: "Tenerife" };

describe("legal texts", () => {
  it("leave no gaps once the owner's data is filled in", () => {
    expect(LEGAL_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const { body } of Object.values(LEGAL_PAGES)) {
      const text = fillPlaceholders(body, owner);
      expect(text).not.toMatch(/\{\{|\}\}|\[[A-ZÁÉÍÓÚ]{3,}/);
      for (const block of parseBlocks(text)) {
        if (block.type === "table") for (const row of block.rows) expect(row).toHaveLength(block.header.length);
        if (block.type === "paragraph") expect(block.text).not.toMatch(/^(#|\||- )/);
      }
    }
  });

  it("only link to legal pages that exist", () => {
    for (const { body } of Object.values(LEGAL_PAGES)) {
      for (const [, slug] of body.matchAll(/\]\(\/legal\/([\w-]+)\)/g)) expect(LEGAL_PAGES).toHaveProperty(slug);
    }
  });

  it("fail instead of showing an empty value", () => {
    expect(() => fillPlaceholders("{{name}}", { name: "" })).toThrow();
  });
});

describe("safeNext", () => {
  it("keeps paths of this site and rejects the rest", () => {
    expect(safeNext("/bienvenida?plan=autonomo")).toBe("/bienvenida?plan=autonomo");
    for (const bad of ["//evil.example", "/\\evil.example", "https://evil.example", null]) expect(safeNext(bad)).toBe("/app");
  });
});
