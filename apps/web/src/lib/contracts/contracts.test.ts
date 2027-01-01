import { describe, expect, it } from "vitest";
import { contractInput, contractTemplateInput } from "@/lib/actions/schemas";
import { demoClients, demoContracts, demoProfile } from "@/lib/data/demo";
import { contractPdfFilename, renderContractPdf } from "@/lib/pdf/contract-pdf";
import {
  clientValues,
  contractDate,
  fieldKey,
  fieldsOf,
  MAX_CONTRACT_FIELDS,
  missingFields,
  placeOf,
  profileValues,
  renderContract,
  signersOf,
  valuesFor,
} from "./fields";
import { BLANK_TEMPLATE_BODY, BUILT_IN_PREFIX, BUILT_IN_TEMPLATES } from "./templates";

const client = demoClients[0];
const automatic = { ...profileValues(demoProfile, "2026-12-22"), ...clientValues(client) };

describe("contract fields", () => {
  it("finds each field once, whatever its capitals or spacing", () => {
    const fields = fieldsOf("{{Cliente}} paga a {{ mi  nombre }}. Firma {{cliente}}.");
    expect(fields).toEqual([
      { key: "cliente", label: "Cliente" },
      { key: "mi nombre", label: "mi nombre" },
    ]);
    expect(fieldKey("  NIF  del Cliente ")).toBe("nif del cliente");
  });

  it("does not read braces across lines or empty braces as fields", () => {
    expect(fieldsOf("{{uno\ndos}} y {{}} y {{  }}")).toEqual([]);
  });

  it("writes the date and the town as a contract does", () => {
    expect(contractDate("2026-12-22")).toBe("22 de diciembre de 2026");
    expect(contractDate("2027-01-01")).toBe("1 de enero de 2027");
    expect(placeOf("Calle Ejemplo 12, 38001 Santa Cruz de Tenerife")).toBe("Santa Cruz de Tenerife");
    expect(placeOf("Sin comas")).toBe("");
  });

  it("fills what it knows and leaves the rest empty", () => {
    const body = "{{mi nombre}} y {{cliente}} acuerdan {{precio}} en {{lugar}}, a {{fecha}}.";
    const values = valuesFor(body, {}, automatic);
    expect(values).toEqual({
      "mi nombre": demoProfile.name,
      cliente: client.name,
      precio: "",
      lugar: "Santa Cruz de Tenerife",
      fecha: "22 de diciembre de 2026",
    });
    expect(missingFields(body, values)).toEqual(["precio"]);
  });

  it("keeps what was typed and drops values of fields that left the text", () => {
    expect(valuesFor("{{precio}}", { precio: "100 €", cliente: "Otro" }, { precio: "0 €" })).toEqual({ precio: "100 €" });
  });

  it("prints paragraphs with bold text, values and visible gaps", () => {
    const paragraphs = renderContract("**1. Precio.** Son {{precio}}.\n\n\nPaga {{cliente}}.\r\n\r\nFin.", { precio: "100 €" });
    expect(paragraphs).toEqual([
      [
        { text: "1. Precio.", bold: true },
        { text: " Son ", bold: false },
        { text: "100 €", bold: false, field: { label: "precio", empty: false } },
        { text: ".", bold: false },
      ],
      [
        { text: "Paga ", bold: false },
        { text: "[cliente]", bold: false, field: { label: "cliente", empty: true } },
        { text: ".", bold: false },
      ],
      [{ text: "Fin.", bold: false }],
    ]);
  });

  it("signs with the names of the contract, or with the current ones when it has none", () => {
    expect(signersOf({ "mi nombre": "Ana", cliente: " " }, { me: "Yo", client: "Cliente S.L." })).toEqual(["Ana", "Cliente S.L."]);
  });
});

describe("built-in templates", () => {
  it("have unique ids and fill the parties by themselves", () => {
    expect(new Set(BUILT_IN_TEMPLATES.map((t) => t.id)).size).toBe(BUILT_IN_TEMPLATES.length);
    for (const template of [...BUILT_IN_TEMPLATES, { ...BUILT_IN_TEMPLATES[0], body: BLANK_TEMPLATE_BODY }]) {
      expect(contractTemplateInput.safeParse(template).success).toBe(true);
      const values = valuesFor(template.body, {}, automatic);
      for (const key of ["mi nombre", "mi nif", "mi dirección", "cliente", "nif del cliente", "dirección del cliente", "lugar", "fecha"]) {
        expect(values[key], `${template.name}: ${key}`).toBeTruthy();
      }
    }
  });

  it("are completed by the demo contracts, except the draft", () => {
    for (const contract of demoContracts) {
      const template = BUILT_IN_TEMPLATES.find((t) => t.id === `${BUILT_IN_PREFIX}${contract.template}`)!;
      const typed = Object.fromEntries(Object.entries(contract.fields).map(([label, value]) => [fieldKey(label), value]));
      const known = fieldsOf(template.body).map((field) => field.key);
      for (const key of Object.keys(typed)) expect(known, `${contract.id}: ${key}`).toContain(key);
      const missing = missingFields(template.body, valuesFor(template.body, typed, automatic));
      if (contract.status === "draft") expect(missing.length).toBeGreaterThan(0);
      else expect(missing, contract.id).toEqual([]);
    }
  });
});

describe("contract validation", () => {
  const valid = { clientId: "c1", date: "2026-12-22", heading: "Contrato", body: "Paga {{precio}}.", values: { precio: "100 €" } };

  it("accepts a contract and rejects one without text, with too many fields or with a huge value", () => {
    expect(contractInput.safeParse(valid).success).toBe(true);
    expect(contractInput.safeParse({ ...valid, body: "  " }).success).toBe(false);
    const many = Array.from({ length: MAX_CONTRACT_FIELDS + 1 }, (_, i) => `{{campo ${i}}}`).join(" ");
    expect(contractInput.safeParse({ ...valid, body: many }).success).toBe(false);
    expect(contractInput.safeParse({ ...valid, values: { precio: "x".repeat(2001) } }).success).toBe(false);
    expect(contractInput.safeParse({ ...valid, body: `{{${"x".repeat(81)}}}` }).success).toBe(false);
  });
});

describe("contract PDF", () => {
  it("renders every built-in template, with gaps too", async () => {
    for (const template of BUILT_IN_TEMPLATES) {
      const bytes = await renderContractPdf({
        heading: template.heading,
        body: template.body,
        values: valuesFor(template.body, {}, automatic),
        signers: [demoProfile.name, client.name],
      });
      expect(String.fromCharCode(...bytes.slice(0, 4))).toBe("%PDF");
      expect(bytes.length).toBeGreaterThan(1000);
    }
  });

  it("names the file after the client without odd characters", () => {
    expect(contractPdfFilename("Panadería Las Mercedes S.L.")).toBe("Contrato-Panaderia-Las-Mercedes-S-L.pdf");
    expect(contractPdfFilename("¿?")).toBe("Contrato.pdf");
  });
});
