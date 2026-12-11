import { fromCents, IRPF_RATES, mergeExpenseCategories, quarterOf, REGIONS, type Quarter } from "@trimestra/core";
import { z } from "zod";
import { ActionError } from "@/lib/actions/common";
import { getBillingAccess } from "@/lib/billing/access";
import { getClients, getExpenses, getInvoice, getInvoices, getProfile, getQuotes, getToday } from "@/lib/data";
import { estimateQuarter } from "@/lib/taxes";
import { getCurrentWorkspace } from "@/lib/workspace";
import { addTool, day, page, paginate, type ToolSetup } from "./tool";
import { clientView, expenseView, invoiceDetail, invoiceSummary, quoteView } from "./views";

const period = {
  from: day("Desde esta fecha, incluida").optional(),
  to: day("Hasta esta fecha, incluida").optional(),
};

const inPeriod = (date: string, { from, to }: { from?: string; to?: string }) => (!from || date >= from) && (!to || date <= to);

/** Ignores case and accents, as people do when they search. */
const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const matches = (search: string | undefined, ...texts: string[]) =>
  !search || texts.some((text) => normalize(text).includes(normalize(search)));

const search = (description: string) => z.string().trim().max(200).optional().describe(description);

/** Everything a key can read. Each query is limited to its workspace by `lib/data`. */
export function addReadTools(setup: ToolSetup) {
  addTool(
    setup,
    "get_profile",
    {
      title: "Ver mi negocio",
      description:
        "Datos fiscales de la persona, fecha de hoy, impuestos y retenciones que puede usar, categorías de gasto y si esta conexión puede guardar cambios. Consúltalo antes de crear nada.",
      input: z.object({}),
    },
    async () => {
      const [profile, workspace, billing, expenses] = await Promise.all([
        getProfile(),
        getCurrentWorkspace(),
        getBillingAccess(),
        getExpenses(),
      ]);
      const region = REGIONS[profile.region];
      return {
        today: getToday(),
        name: profile.name,
        nif: profile.nif,
        address: profile.address,
        email: profile.email,
        phone: profile.phone,
        canWrite: Boolean(workspace.agent?.canWrite) && workspace.role !== "viewer" && billing.canWrite,
        indirectTax: region.tax,
        defaultTaxRateId: region.defaultRateId,
        taxRates: region.rates.map(({ id, label, percent }) => ({ id, label, percent })),
        irpfPercents: IRPF_RATES,
        expenseCategories: mergeExpenseCategories(expenses.map((e) => e.category)),
      };
    },
  );

  addTool(
    setup,
    "list_clients",
    {
      title: "Ver clientes",
      description: "Clientes, por orden alfabético, con su NIF, email y dirección.",
      input: z.object({ search: search("Texto en el nombre, el NIF o el email."), ...page }),
    },
    async (args) =>
      paginate(
        (await getClients()).filter((c) => matches(args.search, c.name, c.nif, c.email)),
        args,
        clientView,
      ),
  );

  addTool(
    setup,
    "list_invoices",
    {
      title: "Ver facturas",
      description:
        "Facturas, de la más reciente a la más antigua, con su estado, total y lo que queda por cobrar. Las sumas incluyen todas las que cumplen el filtro, no solo las devueltas, y dejan fuera borradores y anuladas.",
      input: z.object({
        status: z
          .enum(["draft", "issued", "partially_paid", "paid", "overdue", "void"])
          .optional()
          .describe("draft: borrador; issued: emitida; partially_paid: cobrada en parte; paid: cobrada; overdue: vencida; void: anulada."),
        clientId: z.string().max(64).optional().describe("Solo las de este cliente."),
        search: search("Texto en el número o en el nombre del cliente."),
        ...period,
        ...page,
      }),
    },
    async (args) => {
      const found = (await getInvoices()).filter(
        (i) =>
          (!args.status || i.displayStatus === args.status) &&
          (!args.clientId || i.clientId === args.clientId) &&
          inPeriod(i.date, args) &&
          matches(args.search, i.number, i.client.name),
      );
      const issued = found.filter((i) => i.status !== "draft" && i.status !== "void");
      return {
        totalAmount: fromCents(issued.reduce((sum, i) => sum + i.totals.total, 0)),
        pendingAmount: fromCents(issued.reduce((sum, i) => sum + i.due, 0)),
        ...paginate(found, args, invoiceSummary),
      };
    },
  );

  addTool(
    setup,
    "get_invoice",
    {
      title: "Ver una factura",
      description: "Una factura completa: conceptos, impuestos, retención, notas y cobros.",
      input: z.object({ id: z.string().min(1).max(64).describe("Identificador que da list_invoices, no el número.") }),
    },
    async ({ id }) => {
      const invoice = await getInvoice(id);
      if (!invoice) throw new ActionError("La factura no existe.");
      return invoiceDetail(invoice);
    },
  );

  addTool(
    setup,
    "list_quotes",
    {
      title: "Ver presupuestos",
      description: "Presupuestos, del más reciente al más antiguo, con sus conceptos y totales.",
      input: z.object({
        status: z
          .enum(["draft", "sent", "accepted", "rejected", "expired"])
          .optional()
          .describe("draft: borrador; sent: enviado; accepted: aceptado; rejected: rechazado; expired: caducado."),
        clientId: z.string().max(64).optional().describe("Solo los de este cliente."),
        search: search("Texto en el número o en el nombre del cliente."),
        ...period,
        ...page,
      }),
    },
    async (args) => {
      const [quotes, clients] = await Promise.all([getQuotes(), getClients()]);
      const clientOf = (id: string) => clients.find((c) => c.id === id);
      return paginate(
        quotes.filter(
          (q) =>
            (!args.status || q.status === args.status) &&
            (!args.clientId || q.clientId === args.clientId) &&
            inPeriod(q.date, args) &&
            matches(args.search, q.number, clientOf(q.clientId)?.name ?? ""),
        ),
        args,
        (q) => quoteView(q, clientOf(q.clientId)),
      );
    },
  );

  addTool(
    setup,
    "list_expenses",
    {
      title: "Ver gastos",
      description:
        "Gastos, del más reciente al más antiguo. Las sumas incluyen todos los que cumplen el filtro, no solo los devueltos.",
      input: z.object({
        category: z.string().max(100).optional().describe("Nombre exacto de la categoría."),
        deductible: z.boolean().optional().describe("Solo los deducibles, o solo los que no lo son."),
        search: search("Texto en el proveedor o en la categoría."),
        ...period,
        ...page,
      }),
    },
    async (args) => {
      const found = (await getExpenses()).filter(
        (e) =>
          (!args.category || e.category === args.category) &&
          (args.deductible === undefined || e.deductible === args.deductible) &&
          inPeriod(e.date, args) &&
          matches(args.search, e.supplier, e.category),
      );
      return {
        baseAmount: fromCents(found.reduce((sum, e) => sum + e.base, 0)),
        taxAmount: fromCents(found.reduce((sum, e) => sum + e.tax, 0)),
        ...paginate(found, args, expenseView),
      };
    },
  );

  addTool(
    setup,
    "get_tax_estimate",
    {
      title: "Ver los impuestos de un trimestre",
      description:
        "Estimación de impuestos de un trimestre: ingresos, gastos deducibles, IVA o IGIC (o los dos por separado, si la persona cambió de región), pago fraccionado del IRPF y fecha límite. Es orientativa: no sustituye a una asesoría ni presenta nada.",
      input: z.object({
        year: z.number().int().min(2000).max(2100).optional().describe("Año. Si falta, el actual."),
        quarter: z.number().int().min(1).max(4).optional().describe("Trimestre, del 1 al 4. Si falta, el actual."),
      }),
    },
    async (args) => {
      const [profile, invoices, expenses] = await Promise.all([getProfile(), getInvoices(), getExpenses()]);
      const now = quarterOf(getToday());
      const ref = { year: args.year ?? now.year, quarter: (args.quarter ?? now.quarter) as Quarter };
      const { summary, indirectTaxes, irpfWithheld, deadline } = estimateQuarter(ref, invoices, expenses, profile.region);
      return {
        ...ref,
        income: fromCents(summary.income),
        deductibleExpenses: fromCents(summary.deductibleExpenses),
        netIncome: fromCents(summary.netIncome),
        /** IVA and IGIC are separate returns and never offset each other. */
        indirectTaxes: indirectTaxes.map(({ tax, model, outputTax, inputTax, result }) => ({
          name: tax,
          model,
          charged: fromCents(outputTax),
          paidOnExpenses: fromCents(inputTax),
          /** Negative: to offset in later quarters. */
          result: fromCents(result),
        })),
        incomeTax: { model: "130", estimatedPayment: fromCents(summary.incomeTaxPrepayment), withheldByClients: fromCents(irpfWithheld) },
        filingDeadline: deadline,
        note: "Estimación orientativa con los datos guardados en Trimestra. Conviene revisarla con una asesoría.",
      };
    },
  );
}
