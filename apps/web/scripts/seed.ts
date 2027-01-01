/**
 * Loads the fictitious demo dataset into a dedicated demo workspace.
 * Idempotent: the demo workspace is deleted (with all its rows) and recreated,
 * so it can also run as the daily demo reset.
 *
 *   pnpm --filter @trimestra/web db:seed
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { clientValues, fieldKey, profileValues, valuesFor } from "../src/lib/contracts/fields";
import { BUILT_IN_PREFIX, BUILT_IN_TEMPLATES } from "../src/lib/contracts/templates";
import { demoClients, demoContracts, demoExpenses, demoInvoices, demoProfile, demoQuotes } from "../src/lib/data/demo";
import * as schema from "../src/db/schema";

export const DEMO_WORKSPACE_ID = "demo";

async function main() {
  const client = await mysql.createConnection({ uri: process.env.DATABASE_URL!, timezone: "Z" });
  const db = drizzle(client, { schema, mode: "default" });

  await db.transaction(async (tx) => {
    // MySQL checks the RESTRICT on invoices/quotes/contracts → clients before
    // cascading, so documents go first, then clients, then the workspace.
    await tx.delete(schema.invoices).where(eq(schema.invoices.workspaceId, DEMO_WORKSPACE_ID));
    await tx.delete(schema.quotes).where(eq(schema.quotes.workspaceId, DEMO_WORKSPACE_ID));
    await tx.delete(schema.contracts).where(eq(schema.contracts.workspaceId, DEMO_WORKSPACE_ID));
    await tx.delete(schema.workspaces).where(eq(schema.workspaces.id, DEMO_WORKSPACE_ID));

    await tx.insert(schema.workspaces).values({
      id: DEMO_WORKSPACE_ID,
      name: demoProfile.name,
      nif: demoProfile.nif,
      address: demoProfile.address,
      email: demoProfile.email,
      phone: demoProfile.phone,
      region: demoProfile.region,
      isDemo: true,
    });

    // Demo rows keep their short ids (c1, i9…): real rows use UUIDs, so they never collide,
    // and demo links such as /portal/documentos?cliente=c2 stay stable.
    const cid = (id: string) => id;

    await tx.insert(schema.clients).values(
      demoClients.map((c) => ({ ...c, id: cid(c.id), workspaceId: DEMO_WORKSPACE_ID })),
    );

    for (const inv of demoInvoices) {
      await tx.insert(schema.invoices).values({
        id: cid(inv.id),
        workspaceId: DEMO_WORKSPACE_ID,
        clientId: cid(inv.clientId),
        number: inv.status === "draft" ? null : inv.number,
        date: inv.date,
        dueDate: inv.dueDate,
        status: inv.status,
        taxRateId: inv.taxRateId,
        irpfPercent: inv.irpfPercent,
        paymentMethod: inv.paymentMethod,
        notes: inv.notes,
      });
      await tx.insert(schema.invoiceLines).values(
        inv.lines.map((l, position) => ({ invoiceId: cid(inv.id), position, ...l })),
      );
      if (inv.payments.length) {
        await tx.insert(schema.payments).values(
          inv.payments.map((p) => ({ id: cid(p.id), invoiceId: cid(inv.id), date: p.date, amount: p.amount, method: p.method })),
        );
      }
    }

    for (const q of demoQuotes) {
      await tx.insert(schema.quotes).values({
        id: cid(q.id),
        workspaceId: DEMO_WORKSPACE_ID,
        clientId: cid(q.clientId),
        number: q.number,
        date: q.date,
        validUntil: q.validUntil,
        status: q.status,
        taxRateId: q.taxRateId,
        irpfPercent: q.irpfPercent,
      });
      await tx.insert(schema.quoteLines).values(q.lines.map((l, position) => ({ quoteId: cid(q.id), position, ...l })));
    }

    for (const contract of demoContracts) {
      const template = BUILT_IN_TEMPLATES.find((t) => t.id === `${BUILT_IN_PREFIX}${contract.template}`)!;
      const client = demoClients.find((c) => c.id === contract.clientId)!;
      const typed = Object.fromEntries(Object.entries(contract.fields).map(([label, value]) => [fieldKey(label), value]));
      const at = new Date(`${contract.date}T10:00:00Z`);
      await tx.insert(schema.contracts).values({
        id: cid(contract.id),
        workspaceId: DEMO_WORKSPACE_ID,
        clientId: cid(contract.clientId),
        templateName: template.name,
        heading: template.heading,
        body: template.body,
        fieldValues: valuesFor(template.body, typed, { ...profileValues(demoProfile, contract.date), ...clientValues(client) }),
        date: contract.date,
        status: contract.status,
        sentAt: contract.status === "draft" ? null : at,
        signedAt: contract.status === "signed" ? at : null,
      });
    }

    await tx.insert(schema.expenses).values(
      demoExpenses.map((e) => ({
        id: cid(e.id),
        workspaceId: DEMO_WORKSPACE_ID,
        date: e.date,
        supplier: e.supplier,
        category: e.category,
        base: e.base,
        tax: e.tax,
        deductible: e.deductible,
        missingReceipt: e.missingReceipt ?? false,
        recurring: e.recurring ?? null,
      })),
    );
  });

  const [rows] = await client.query("select count(*) as count from invoices where workspace_id = ?", [DEMO_WORKSPACE_ID]);
  const count = (rows as { count: number }[])[0].count;
  console.log(`Demo workspace seeded: ${count} invoices.`);
  await client.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
