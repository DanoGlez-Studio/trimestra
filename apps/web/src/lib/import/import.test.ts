import path from "node:path";
import { computeInvoiceTotals } from "@trimestra/core";
import readXlsxFile from "read-excel-file/node";
import { describe, expect, it } from "vitest";
import { cellCents, cellDate, cellHours, cellNumber, cellPercent, type Cell, type Sheet } from "./cells";
import { decodeText, parseCsv } from "./csv";
import { noDrafts, type ImportContext } from "./drafts";
import { buildLine } from "./lines";
import { recognize } from "./recognize";
import { expenseId, reviewDrafts, toImportInput, type ExistingRecords } from "./review";
import { importInput } from "./schema";
import { detectTable, missingFields, readTable } from "./table-sheet";

const context: ImportContext = { name: "Ana Pérez Gil", nif: "12345678Z", region: "canarias", today: "2026-12-11" };
const nothing: ExistingRecords = { invoiceNumbers: [], quoteNumbers: [], clients: [], expenses: [] };
const options = { defaultTaxRateId: "igic-7", markAsPaid: false };

/** A grid from `{ row: { col: value } }`, both from 0. */
function sheet(name: string, cells: Record<number, Record<number, Cell>>): Sheet {
  const height = Math.max(...Object.keys(cells).map(Number)) + 1;
  return {
    name,
    rows: Array.from({ length: height }, (_, r) => Array.from({ length: 14 }, (_, c) => cells[r]?.[c] ?? null)),
  };
}

const time = (hours: number) => new Date(Date.UTC(1899, 11, 31) + hours * 3_600_000);

const invoiceSheet = (name = "Factura-0001-26", number = "0001-26") =>
  sheet(name, {
    2: { 7: "FACTURA", 12: number },
    5: { 7: "Cliente Ejemplo", 13: "C.I.F. / N.I.F." },
    6: { 13: 40111222 },
    7: { 7: "Calle Mayor 1" },
    8: { 7: "35001 Las Palmas" },
    10: { 1: "Ana Pérez Gil" },
    11: { 1: "DNI", 2: "12345678Z", 13: "Fecha" },
    12: { 1: "Calle Sol 2", 13: new Date(Date.UTC(2026, 0, 27)) },
    15: { 1: "Tel", 2: "600 00 00 00" },
    20: { 1: "Descripción", 7: "Cantidad", 11: "Precio", 13: "Total" },
    21: { 1: "Mantenimiento web", 7: 1, 11: 1250.5, 13: 1250.5 },
    44: { 1: "Forma de pago", 7: "Base imponible", 13: 1250.5 },
    45: { 1: "Paypal", 5: new Date(Date.UTC(2026, 0, 27)), 7: "Total I.G.I.C.", 11: 0, 13: 0 },
    48: { 7: "Total Factura (€)", 12: 1250.5 },
    56: { 1: "Exención por franquicia fiscal" },
  });

describe("cells", () => {
  it("reads amounts in Spanish and English style", () => {
    expect(["1.250,75 €", "1250.75", "1,250.75", "1.250", "-5,5", "0.125"].map(cellNumber)).toEqual([1250.75, 1250.75, 1250.75, 1250, -5.5, 0.125]);
    expect(cellCents(1250.4999999)).toBe(125050);
    expect(["", "abc", "10:00:00", "7%", null].map(cellNumber)).toEqual([null, null, null, null, null]);
  });

  it("reads dates day first and rejects impossible ones", () => {
    expect(["27/01/2026", "1-2-26", "2026-01-27", "27 de enero de 2026"].map(cellDate)).toEqual([
      "2026-01-27",
      "2026-02-01",
      "2026-01-27",
      "2026-01-27",
    ]);
    expect(["31/02/2026", "hola", "", time(10)].map(cellDate)).toEqual([null, null, null, null]);
  });

  it("reads percentages and hours", () => {
    expect(["7,00%", 0.07, 7, 0].map(cellPercent)).toEqual([7, 7, 7, 0]);
    expect(["3:30:00", "100:15", time(3.5)].map(cellHours)).toEqual([3.5, 100.25, 3.5]);
  });
});

describe("CSV", () => {
  it("detects the separator and respects quotes", () => {
    expect(parseCsv('﻿a;b\r\n"uno; ""dos""";"1,5"\n')).toEqual([
      ["a", "b"],
      ['uno; "dos"', "1,5"],
    ]);
    expect(parseCsv('a,b\n"x\ny",2')).toEqual([["a", "b"], ["x\ny", "2"]]);
  });

  it("reads files saved by Excel in Spanish", () => {
    expect(decodeText(Uint8Array.from([0x61, 0xf1, 0x6f]).buffer)).toBe("año");
    expect(decodeText(new TextEncoder().encode("año").buffer as ArrayBuffer)).toBe("año");
  });
});

describe("lines", () => {
  it("never changes the amount of the file", () => {
    expect(buildLine("Hora", { quantity: "0:20:00", unitPrice: 20, total: 6.67 })?.line).toMatchObject({ quantity: 1, unitPrice: 667 });
    expect(buildLine("Horas", { quantity: 0.4166667, unitPrice: 20, total: 200 })?.line).toMatchObject({ quantity: 10, unitPrice: 2000 });
    expect(buildLine("Mal", { quantity: 2, unitPrice: 20, total: 50 })?.notice).toBeTruthy();
  });
});

describe("a sheet per document", () => {
  it("reads an invoice and tells the client from the issuer", () => {
    const { drafts } = recognize([invoiceSheet()], context);
    expect(drafts.invoices[0]).toMatchObject({
      number: "0001-26",
      date: "2026-01-27",
      client: { name: "Cliente Ejemplo", nif: "40111222", address: "Calle Mayor 1, 35001 Las Palmas" },
      lines: [{ description: "Mantenimiento web", quantity: 1, unitPrice: 125050 }],
      taxRateId: "igic-exento-franquicia",
      irpfPercent: 0,
      payment: { date: "2026-01-27", method: "Paypal" },
      statedTotal: 125050,
      notices: [],
    });
    expect(reviewDrafts(drafts, nothing, options).invoices[0]).toMatchObject({ errors: [], warnings: [], suggested: true, total: 125050 });
  });

  it("reads tax and withholding", () => {
    const base = invoiceSheet();
    const rows = base.rows.map((row) => [...row]);
    rows[45][11] = 0.07;
    rows[45][13] = 87.54;
    rows[46][7] = "IRPF 15%";
    rows[46][13] = -187.58;
    rows[48][12] = 1150.46;
    rows[56][1] = null;
    const { drafts } = recognize([{ ...base, rows }], context);
    expect(drafts.invoices[0]).toMatchObject({ taxRateId: "igic-7", irpfPercent: 15 });
    expect(reviewDrafts(drafts, nothing, options).invoices[0]).toMatchObject({ errors: [], total: 115046 });
  });

  it("warns when the sheet name and the number differ, and blocks repeated numbers", () => {
    const { drafts } = recognize([invoiceSheet("Factura-0008-26", "0008-26"), invoiceSheet("Factura-0009-26", "0008-26")], context);
    expect(drafts.invoices[1].notices).toHaveLength(1);
    let reviews = reviewDrafts(drafts, nothing, options);
    expect(reviews.invoices.map((r) => r.suggested)).toEqual([false, false]);
    drafts.invoices[1] = { ...drafts.invoices[1], number: "0009-26" };
    reviews = reviewDrafts(drafts, nothing, options);
    expect(reviews.invoices.map((r) => r.errors)).toEqual([[], []]);
  });

  it("reads a quote by hours without client", () => {
    const quote = sheet("Presupuesto-0001", {
      2: { 7: "PRESUPUESTO", 12: "0001-26" },
      5: { 13: "C.I.F. / N.I.F." },
      10: { 1: "Ana Pérez Gil" },
      11: { 13: "Fecha" },
      12: { 13: "22/06/2026" },
      20: { 1: "Descripción", 7: "Tiempo", 11: "Precio", 13: "Total" },
      21: { 1: "Diseño", 7: "10:00:00", 11: "20,00 €", 13: "200,00 €" },
      22: { 1: "SEO", 7: time(3.5), 11: 20, 13: 70 },
      44: { 1: "Forma de pago", 7: "Base imponible", 13: "270,00 €" },
      45: { 7: "Total I.G.I.C.", 11: "0,00%", 13: "0,00 €" },
      48: { 7: "Total Factura (€)", 12: "270,00 €" },
      49: { 12: "No incluye IGIC" },
    });
    const { drafts } = recognize([quote], context);
    expect(drafts.quotes[0]).toMatchObject({
      client: { name: "" },
      lines: [
        { quantity: 10, unitPrice: 2000 },
        { quantity: 3.5, unitPrice: 2000 },
      ],
      taxRateId: "igic-0",
    });
    expect(reviewDrafts(drafts, nothing, options).quotes[0].errors).toEqual(["Falta el cliente."]);
    drafts.quotes[0].client.name = "Cliente Ejemplo";
    const input = toImportInput(drafts, new Set(["Presupuesto-0001"]), options);
    expect(input.quotes[0]).toMatchObject({ number: "P-0001-26", validUntil: "2026-07-22" });
    expect(importInput.safeParse(input).success).toBe(true);
  });

  it("blocks an invoice whose total does not match", () => {
    const base = invoiceSheet();
    const rows = base.rows.map((row) => [...row]);
    rows[48][12] = 1200;
    const { drafts } = recognize([{ ...base, rows }], context);
    expect(reviewDrafts(drafts, nothing, options).invoices[0].errors).toHaveLength(1);
  });
});

describe("a summary by month", () => {
  const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre", "Enero"];
  const row = (label: string | null, amounts: Cell[], extra: Cell[] = []): Cell[] => [
    label,
    ...Array.from({ length: 13 }, (_, i) => amounts[i] ?? 0),
    null,
    ...extra,
  ];
  const summary: Sheet = {
    name: "2026",
    rows: [
      [2026, "Ingresos"],
      [null, ...months, null, "Trimestral", "Hacienda"],
      row("Cliente Ejemplo", [1000, 1000], ["Abril", 200]),
      row(null, []),
      row("Total", [1000, 1000]),
      [null, "Gastos Deducibles"],
      row("Cloudflare", [0, 33.15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 10]),
      row("SS", [80.1]),
      row("Gastos Gestión", ["25,60 €"]),
      row("Gastos Totales", [130.41, 33.15]),
      row("Ganancias Totales", [869.59]),
      [null, "Gastos Fiscales"],
      row("Hacienda", [300.4]),
      [],
      row("Total", [602.27]),
      [null, null, "Ingresos", "Gastos", "Seguridad Social"],
      [null, "Trimestre 1:", 3000, 700, 0],
    ],
  };

  it("turns each amount into an expense, without income or totals", () => {
    const { drafts, tables } = recognize([summary], context);
    expect(tables).toEqual([]);
    expect(drafts.expenses.map(({ supplier, date, base, category, unlikely }) => [supplier, date, base, category, unlikely])).toEqual([
      ["Cloudflare", "2026-02-28", 3315, "Servidores y dominios", false],
      ["Cloudflare", "2027-01-31", 1000, "Servidores y dominios", false],
      ["Seguridad Social", "2026-01-31", 8010, "Seguridad Social", false],
      ["Gastos Gestión", "2026-01-31", 2560, "Asesoría", false],
      ["Hacienda", "2026-01-31", 30040, "Otros", true],
    ]);
    expect(drafts.notices.some((notice) => notice.includes("ingresos"))).toBe(true);
    expect(reviewDrafts(drafts, nothing, options).expenses.at(-1)?.suggested).toBe(false);
  });

  it("does not suggest what was already imported", () => {
    const { drafts } = recognize([summary], context);
    const review = reviewDrafts(drafts, { ...nothing, expenses: drafts.expenses.map(expenseId) }, options);
    expect(review.expenses.some((expense) => expense.suggested)).toBe(false);
  });
});

describe("a table", () => {
  const read = (name: string, csv: string) => {
    const table = detectTable({ name, rows: parseCsv(csv) })!;
    return { table, drafts: readTable(table, context) };
  };

  it("reads invoices, joins their lines and derives the tax", () => {
    const { table, drafts } = read(
      "Facturas",
      [
        "Nº factura;Fecha;Cliente;NIF;Concepto;Cantidad;Precio;Base imponible;IGIC;Total;Estado",
        "F-1;01/02/2026;Uno SL;B11111111;Diseño;2;50,00;100,00;7,00;107,00;Cobrada",
        "F-1;01/02/2026;Uno SL;B11111111;Hosting;1;10,00;10,00;0,70;10,70;Cobrada",
        "F-2;03/02/2026;Dos SL;B22222222;Web;1;1.000,00;1.000,00;70,00;1.070,00;Pendiente",
        ";;;;;;Total;1.110,00;77,70;1.187,70;",
      ].join("\n"),
    );
    expect(table.kind).toBe("invoices");
    expect(drafts.invoices).toHaveLength(2);
    expect(drafts.invoices[0]).toMatchObject({ taxRateId: "igic-7", statedTotal: 11770, payment: { date: "2026-02-01" } });
    expect(drafts.invoices[1].payment).toBeNull();
    const reviews = reviewDrafts(drafts, { ...nothing, invoiceNumbers: ["F-2"] }, options);
    expect(reviews.invoices.map((r) => [r.errors.length, r.duplicate])).toEqual([
      [0, false],
      [1, true],
    ]);
  });

  it("takes the base out of a total with tax and IRPF", () => {
    const { drafts } = read("Facturas", "Número,Fecha,Cliente,IGIC %,IRPF,Total\n1,2026-02-01,Uno,7,15%,920.00");
    const { lines } = drafts.invoices[0];
    expect(computeInvoiceTotals({ lines, taxPercent: 7, irpfPercent: 15 }).total).toBe(92000);
  });

  it("reads expenses with or without the tax apart", () => {
    const { table, drafts } = read("Gastos", "Fecha;Proveedor;Base;IGIC;Total\n05/03/2026;Hetzner;10,00;0,70;10,70\n06/03/2026;Iberia;;;50,00");
    expect(table.kind).toBe("expenses");
    expect(drafts.expenses.map(({ base, tax, category }) => [base, tax, category])).toEqual([
      [1000, 70, "Servidores y dominios"],
      [5000, 0, "Viajes"],
    ]);
  });

  it("reads clients and finds repeated ones", () => {
    const { table, drafts } = read("Clientes", "Nombre;NIF;Email\nUno SL;B11111111;uno@example.com\nUno S.L.;;\nDos;;mal");
    expect(table.kind).toBe("clients");
    const { clients } = reviewDrafts(drafts, nothing, options);
    expect(clients.map((r) => r.suggested)).toEqual([true, false, false]);
    expect(clients[2].errors).toEqual(["Email no válido."]);
  });

  it("asks for the columns it cannot recognise", () => {
    const table = detectTable({ name: "Hoja 1", rows: parseCsv("Cuándo;Quién;Cuánto\n05/03/2026;Iberia;50,00") })!;
    expect(missingFields(table)).toEqual(["Fecha", "Proveedor", "Total"]);
    const mapped = { ...table, mapping: { date: 0, supplier: 1, total: 2 } };
    expect(readTable(mapped, context).expenses[0]).toMatchObject({ date: "2026-03-05", supplier: "Iberia", base: 5000 });
  });
});

it("rejects an empty import", () => {
  expect(importInput.safeParse(toImportInput(noDrafts(), new Set(), options)).success).toBe(false);
});

it("reads a real Excel file, with its dates, times and percentages", async () => {
  const sheets = await readXlsxFile(path.join(__dirname, "fixtures/example.xlsx"));
  const { drafts, tables } = recognize(
    sheets.map(({ sheet: name, data }) => ({ name, rows: data })),
    { ...context, name: "Persona de Prueba" },
  );
  const reviews = reviewDrafts(drafts, nothing, options);
  expect(tables).toEqual([]);
  expect(drafts.invoices.map((i) => [i.number, i.date, i.client.name, i.client.nif])).toEqual([
    ["0007-26", "2026-07-27", "Cliente Ejemplo SL", "B12345678"],
    ["0008-26", "2026-08-26", "Cliente Ejemplo SL", "B12345678"],
    ["0008-26", "2026-09-26", "Cliente Ejemplo SL", "B12345678"],
  ]);
  // A repeated number, and a collection dated a year before its invoice.
  expect(reviews.invoices.map((r) => [r.errors.length, r.warnings.length])).toEqual([
    [0, 0],
    [1, 1],
    [1, 1],
  ]);
  expect(drafts.quotes[0].lines.map((line) => line.quantity)).toEqual([30, 3.5]);
  expect(reviews.quotes[0]).toMatchObject({ total: 67000, errors: ["Falta el cliente."] });
  expect(drafts.expenses.map((e) => [e.supplier, e.date, e.base])).toEqual([
    ["Iberia", "2026-02-28", 6130],
    ["Hetzner", "2026-01-31", 925],
    ["Hetzner", "2026-03-31", 925],
    ["Seguridad Social", "2026-01-31", 8010],
    ["Seguridad Social", "2026-02-28", 8020],
    ["Hacienda", "2026-01-31", 30040],
  ]);
});
