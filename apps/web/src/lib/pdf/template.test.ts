import { describe, expect, it } from "vitest";
import { planHasTemplates } from "@/components/billing/plans";
import type { Profile } from "@/lib/data/types";
import { renderSamplePdf } from "./sample";
import {
  DEFAULT_TEMPLATES,
  DOCUMENT_KINDS,
  TEMPLATE_PRESETS,
  enforceLegalFields,
  formatQuantity,
  isValidLogo,
  parseTemplate,
  readableOn,
  templateSchema,
} from "./template";

const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const profile: Profile = {
  name: "Alex Rivero Santana",
  initials: "AR",
  nif: "00000000T",
  address: "C/ Ejemplo 12",
  email: "hola@ejemplo.test",
  phone: "600 000 000",
  region: "canarias",
};

describe("document templates", () => {
  it("offers only valid presets that keep the issuer on invoices", () => {
    for (const preset of TEMPLATE_PRESETS) {
      for (const kind of DOCUMENT_KINDS) expect(templateSchema.safeParse(preset.templates[kind]).success).toBe(true);
      expect(preset.templates.invoice.show.issuerFiscal).toBe(true);
    }
  });

  it("falls back to the default when nothing valid is stored", () => {
    expect(parseTemplate("quote", undefined)).toEqual(DEFAULT_TEMPLATES.quote);
    expect(parseTemplate("invoice", { accent: "red" })).toEqual(DEFAULT_TEMPLATES.invoice);
  });

  it("completes templates stored before an option existed", () => {
    const parsed = parseTemplate("quote", { layout: "classic", show: { logo: false } });
    expect(parsed.layout).toBe("classic");
    expect(parsed.show).toEqual({ ...DEFAULT_TEMPLATES.quote.show, logo: false });
  });

  it("never hides who issues an invoice, but can on a quote", () => {
    const hidden = { ...DEFAULT_TEMPLATES.invoice, show: { ...DEFAULT_TEMPLATES.invoice.show, issuerFiscal: false } };
    expect(enforceLegalFields("invoice", hidden).show.issuerFiscal).toBe(true);
    expect(parseTemplate("invoice", hidden).show.issuerFiscal).toBe(true);
    expect(enforceLegalFields("quote", hidden).show.issuerFiscal).toBe(false);
  });

  it("writes quantities as numbers or hours", () => {
    expect(formatQuantity(3.5, "number")).toBe("3,5");
    expect(formatQuantity(3.5, "hours")).toBe("3:30");
    expect(formatQuantity(1.999, "hours")).toBe("2:00");
  });

  it("picks readable text for the accent colour", () => {
    expect(readableOn("#CCCCCC")).toBe("#111827");
    expect(readableOn("#0F63D6")).toBe("#FFFFFF");
  });

  it("accepts only small PNG and JPEG logos", () => {
    expect(isValidLogo(PIXEL)).toBe(true);
    expect(isValidLogo("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    expect(isValidLogo("https://example.com/logo.png")).toBe(false);
    expect(isValidLogo(PIXEL.replace("==", "A".repeat(500_000)))).toBe(false);
  });

  it("is included in Pro and Gestoría only", () => {
    expect(planHasTemplates("pro")).toBe(true);
    expect(planHasTemplates("gestoria")).toBe(true);
    expect(planHasTemplates("autonomo")).toBe(false);
    expect(planHasTemplates(null)).toBe(false);
  });

  it("renders every preset, with and without logo", async () => {
    for (const preset of TEMPLATE_PRESETS) {
      for (const kind of DOCUMENT_KINDS) {
        for (const logo of [null, PIXEL]) {
          const bytes = await renderSamplePdf(kind, preset.templates[kind], logo, profile);
          expect(Buffer.from(bytes.subarray(0, 4)).toString()).toBe("%PDF");
        }
      }
    }
  });
});
