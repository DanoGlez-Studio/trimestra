/**
 * Indirect tax regimes supported by Trimestra.
 *
 * Rates and model numbers are informative: Trimestra only estimates and never
 * files returns. Users must check them with their tax adviser.
 */
export type TaxRegion = "canarias" | "peninsula";

export type IndirectTax = "IGIC" | "IVA";

export interface TaxRate {
  id: string;
  label: string;
  percent: number;
  /** Legal mention printed on the invoice when the rate is 0 %. */
  exemptionNote?: string;
}

export interface RegionTaxConfig {
  region: TaxRegion;
  tax: IndirectTax;
  label: string;
  defaultRateId: string;
  rates: TaxRate[];
  /** Quarterly indirect tax return. */
  quarterlyModel: string;
  /** Annual summary of the indirect tax. */
  annualModel: string;
}

export const REGIONS: Record<TaxRegion, RegionTaxConfig> = {
  canarias: {
    region: "canarias",
    tax: "IGIC",
    label: "Canarias (IGIC)",
    defaultRateId: "igic-7",
    quarterlyModel: "420",
    annualModel: "425",
    rates: [
      { id: "igic-exento-franquicia", label: "Exento · franquicia fiscal", percent: 0, exemptionNote: "Exención por franquicia fiscal" },
      { id: "igic-0", label: "IGIC 0 %", percent: 0 },
      { id: "igic-3", label: "IGIC 3 %", percent: 3 },
      { id: "igic-7", label: "IGIC 7 %", percent: 7 },
      { id: "igic-9.5", label: "IGIC 9,5 %", percent: 9.5 },
      { id: "igic-15", label: "IGIC 15 %", percent: 15 },
    ],
  },
  peninsula: {
    region: "peninsula",
    tax: "IVA",
    label: "Península y Baleares (IVA)",
    defaultRateId: "iva-21",
    quarterlyModel: "303",
    annualModel: "390",
    rates: [
      { id: "iva-exento", label: "Exento de IVA", percent: 0, exemptionNote: "Operación exenta de IVA" },
      { id: "iva-4", label: "IVA 4 %", percent: 4 },
      { id: "iva-10", label: "IVA 10 %", percent: 10 },
      { id: "iva-21", label: "IVA 21 %", percent: 21 },
    ],
  },
};

/** Quarterly income tax return for self-employed people in direct estimation. */
export const INCOME_TAX_MODEL = "130";
export const INCOME_TAX_PREPAYMENT_PERCENT = 20;

export const IRPF_RATES = [0, 7, 15] as const;

/** A rate a new document of this region can use. Throws when the region does not have it. */
export function findRate(region: TaxRegion, rateId: string): TaxRate {
  const rate = REGIONS[region].rates.find((r) => r.id === rateId);
  if (!rate) throw new Error(`Unknown tax rate "${rateId}" for region "${region}"`);
  return rate;
}

export function isRateOfRegion(region: TaxRegion, rateId: string): boolean {
  return REGIONS[region].rates.some((r) => r.id === rateId);
}

export interface DocumentRate extends TaxRate {
  region: TaxRegion;
  tax: IndirectTax;
}

/**
 * The rate an existing document was made with, whatever the current region of
 * the workspace is: changing region must never alter or hide past documents.
 * Rate ids are unique across regions.
 */
export function findDocumentRate(rateId: string): DocumentRate {
  for (const { region, tax, rates } of Object.values(REGIONS)) {
    const rate = rates.find((r) => r.id === rateId);
    if (rate) return { ...rate, region, tax };
  }
  throw new Error(`Unknown tax rate "${rateId}"`);
}
