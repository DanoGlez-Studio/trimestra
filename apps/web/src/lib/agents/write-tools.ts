import { deductibleByDefaultFor, findRate, IRPF_RATES, REGIONS } from "@trimestra/core";
import { z } from "zod";
import { ActionError } from "@/lib/actions/common";
import { createInvoice, updateDraftInvoice } from "@/lib/actions/invoices";
import { createClient, createExpense, createQuote, updateClient, updateExpense } from "@/lib/actions/records";
import { getClient, getExpenses, getInvoice, getProfile, getToday } from "@/lib/data";
import { addTool, centsOf, day, euros, unwrap, type ToolSetup } from "./tool";

/*
 * Everything a key with write permission can change: clients, expenses, quotes
 * and draft invoices. What is final or reaches someone else (issuing, emailing,
 * voiding, deleting, recording payments) is left to the person, in the web.
 *
 * The same server actions as the web validate and save; they also check the
 * key's permission, the person's role and the subscription.
 */

const id = (description: string) => z.string().min(1).max(64).describe(description);

const clientFields = z.object({
  name: z.string().max(200).describe("Nombre o razón social."),
  kind: z.enum(["company", "individual"]).describe("company: empresa; individual: particular."),
  nif: z.string().max(20).describe("NIF o CIF. No lo inventes: déjalo vacío si no lo sabes."),
  email: z.string().max(255),
  address: z.string().max(255).describe("Dirección fiscal completa."),
});

const expenseFields = z.object({
  date: day("Fecha del gasto"),
  supplier: z.string().max(200).describe("Proveedor."),
  category: z.string().max(100).describe("Mejor una de las categorías de get_profile."),
  base: euros("Importe sin impuestos"),
  tax: euros("IVA o IGIC del gasto"),
  deductible: z.boolean().describe("Si se puede deducir. Si falta, se usa lo habitual de la categoría."),
  recurring: z.enum(["monthly", "yearly"]).nullable().describe("Si se repite cada mes o cada año."),
});

const documentFields = {
  clientId: id("Identificador del cliente, de list_clients."),
  lines: z
    .array(
      z.strictObject({
        description: z.string().max(500),
        quantity: z.number().positive().max(1_000_000),
        unitPrice: euros("Precio por unidad sin impuestos"),
      }),
    )
    .min(1)
    .max(200)
    .describe("Conceptos."),
  taxRateId: z.string().max(64).describe("Identificador del impuesto, de get_profile. Si falta, el habitual de la región."),
  irpfPercent: z.number().describe(`Retención de IRPF: ${IRPF_RATES.join(", ")}. Si falta, 0.`),
};

const invoiceFields = z.object({
  ...documentFields,
  date: day("Fecha de la factura. Si falta, hoy"),
  dueDate: day("Fecha de vencimiento").nullable(),
  paymentMethod: z.string().max(100).describe("Forma de pago. Si falta, Transferencia."),
  notes: z.string().max(2000).describe("Notas que verá el cliente."),
});

const linesOf = (lines: z.output<typeof documentFields.lines>) =>
  lines.map((line) => ({ ...line, unitPrice: centsOf(line.unitPrice) }));

/** A rate of the other region would break the totals of the whole workspace. */
async function checkedRate(rateId: string | undefined): Promise<string> {
  const { region } = await getProfile();
  if (!rateId) return REGIONS[region].defaultRateId;
  try {
    return findRate(region, rateId).id;
  } catch {
    throw new ActionError(`Tipo de impuesto no válido. Usa uno de estos: ${REGIONS[region].rates.map((r) => r.id).join(", ")}.`);
  }
}

const DRAFT_NOTE = "Guardada como borrador. La persona tiene que revisarla y emitirla en la web.";

export function addWriteTools(setup: ToolSetup) {
  addTool(
    setup,
    "create_client",
    {
      title: "Crear un cliente",
      description: "Guarda un cliente nuevo. Antes, busca en list_clients si ya existe.",
      input: clientFields.partial().required({ name: true }),
      writes: true,
    },
    async (args) => unwrap(await createClient({ kind: "company", nif: "", email: "", address: "", ...args })),
  );

  addTool(
    setup,
    "update_client",
    {
      title: "Editar un cliente",
      description: "Cambia los datos de un cliente. Lo que no envíes se queda como está.",
      input: clientFields.partial().extend({ id: id("Identificador del cliente.") }),
      writes: true,
    },
    async ({ id, ...changes }) => {
      const client = await getClient(id);
      if (!client) throw new ActionError("El cliente no existe.");
      return unwrap(await updateClient(id, { ...client, ...changes }));
    },
  );

  addTool(
    setup,
    "create_expense",
    {
      title: "Apuntar un gasto",
      description: "Guarda un gasto nuevo. Antes, mira en list_expenses si ya está apuntado.",
      input: expenseFields.partial().required({ supplier: true, category: true, base: true, tax: true }),
      writes: true,
    },
    async ({ base, tax, ...args }) =>
      unwrap(
        await createExpense({
          date: getToday(),
          deductible: deductibleByDefaultFor(args.category),
          recurring: null,
          ...args,
          base: centsOf(base),
          tax: centsOf(tax),
        }),
      ),
  );

  addTool(
    setup,
    "update_expense",
    {
      title: "Editar un gasto",
      description: "Cambia un gasto. Lo que no envíes se queda como está.",
      input: expenseFields.partial().extend({ id: id("Identificador del gasto.") }),
      writes: true,
    },
    async ({ id, base, tax, ...changes }) => {
      const expense = (await getExpenses()).find((e) => e.id === id);
      if (!expense) throw new ActionError("El gasto no existe.");
      return unwrap(
        await updateExpense(id, {
          ...expense,
          recurring: expense.recurring ?? null,
          ...changes,
          base: base === undefined ? expense.base : centsOf(base),
          tax: tax === undefined ? expense.tax : centsOf(tax),
        }),
      );
    },
  );

  addTool(
    setup,
    "create_quote",
    {
      title: "Crear un presupuesto",
      description: "Guarda un presupuesto como borrador, con su número. No se envía a nadie.",
      input: z.object({
        ...documentFields,
        taxRateId: documentFields.taxRateId.optional(),
        irpfPercent: documentFields.irpfPercent.optional(),
        date: day("Fecha del presupuesto. Si falta, hoy").optional(),
        validUntil: day("Fecha hasta la que es válido"),
      }),
      writes: true,
    },
    async (args) =>
      unwrap(
        await createQuote({
          clientId: args.clientId,
          date: args.date ?? getToday(),
          validUntil: args.validUntil,
          lines: linesOf(args.lines),
          taxRateId: await checkedRate(args.taxRateId),
          irpfPercent: args.irpfPercent ?? 0,
        }),
      ),
  );

  addTool(
    setup,
    "create_invoice_draft",
    {
      title: "Preparar una factura",
      description:
        "Guarda una factura como borrador, sin número y sin enviarla. La persona la revisa y la emite en la web.",
      input: invoiceFields.partial().required({ clientId: true, lines: true }),
      writes: true,
    },
    async (args) => {
      const { id } = unwrap(
        await createInvoice(
          {
            clientId: args.clientId,
            date: args.date ?? getToday(),
            dueDate: args.dueDate ?? null,
            lines: linesOf(args.lines),
            taxRateId: await checkedRate(args.taxRateId),
            irpfPercent: args.irpfPercent ?? 0,
            paymentMethod: args.paymentMethod ?? "Transferencia",
            notes: args.notes,
          },
          { issue: false },
        ),
      );
      return { id, note: DRAFT_NOTE };
    },
  );

  addTool(
    setup,
    "update_invoice_draft",
    {
      title: "Editar un borrador de factura",
      description:
        "Cambia una factura que sigue en borrador. Lo que no envíes se queda como está; si envías conceptos, sustituyen a todos los anteriores.",
      input: invoiceFields.partial().extend({ id: id("Identificador de la factura.") }),
      writes: true,
    },
    async ({ id, lines, taxRateId, ...changes }) => {
      const invoice = await getInvoice(id);
      if (!invoice) throw new ActionError("La factura no existe.");
      unwrap(
        await updateDraftInvoice(id, {
          clientId: invoice.clientId,
          date: invoice.date,
          dueDate: invoice.dueDate,
          irpfPercent: invoice.irpfPercent,
          paymentMethod: invoice.paymentMethod,
          notes: invoice.notes,
          ...changes,
          taxRateId: taxRateId ? await checkedRate(taxRateId) : invoice.taxRateId,
          lines: lines ? linesOf(lines) : invoice.lines,
        }),
      );
      return { id, note: DRAFT_NOTE };
    },
  );
}
