/**
 * Changing the tax region with documents already made, against a real MySQL.
 * Skipped unless `TEST_DATABASE_URL` points to an empty, disposable database:
 * the migrations are applied to it.
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { ActionResult } from "./common";

const url = process.env.TEST_DATABASE_URL;
const id = vi.hoisted(() => `region-${crypto.randomUUID().slice(0, 8)}`);

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/billing/access", () => ({ getBillingAccess: async () => ({ canWrite: true }) }));
vi.mock("@/lib/workspace", () => ({
  getCurrentWorkspace: async () => ({ workspaceId: id, userId: id, role: "owner", demo: false }),
}));

function ok<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

describe.skipIf(!url)("changing the tax region", () => {
  let app: Awaited<ReturnType<typeof load>>;
  let issued: string;
  let draft: string;
  let quote: string;

  const base = {
    clientId: `c-${id}`,
    date: "2026-12-01",
    lines: [{ description: "Diseño", quantity: 1, unitPrice: 100000 }],
    irpfPercent: 0,
  };
  const invoice = (taxRateId: string) => ({ ...base, taxRateId, dueDate: null, paymentMethod: "Transferencia" });

  async function load() {
    const [{ db, schema }, invoices, records, data, pdf] = await Promise.all([
      import("@/db"),
      import("./invoices"),
      import("./records"),
      import("@/lib/data"),
      import("@/lib/pdf/invoice-pdf"),
    ]);
    return { db, schema, ...invoices, ...records, ...data, ...pdf };
  }

  beforeAll(async () => {
    vi.stubEnv("TRIMESTRA_MODE", "selfhosted");
    vi.stubEnv("DATABASE_URL", url!);
    const connection = await mysql.createConnection({ uri: url, multipleStatements: true });
    await migrate(drizzle(connection), { migrationsFolder: "./drizzle" });
    await connection.end();

    app = await load();
    await app.db.insert(app.schema.workspaces).values({ id, name: id, region: "peninsula" });
    await app.db
      .insert(app.schema.clients)
      .values({ id: base.clientId, workspaceId: id, name: "Cliente", kind: "company", nif: "", email: "", address: "" });

    issued = ok(await app.createInvoice(invoice("iva-21"), { issue: true })).id;
    draft = ok(await app.createInvoice(invoice("iva-21"), { issue: false })).id;
    quote = ok(await app.createQuote({ ...base, taxRateId: "iva-21", validUntil: "2026-12-31" })).id;
    ok(await app.setQuoteStatus(quote, "accepted"));
    ok(await app.updateProfile({ name: id, nif: "", address: "", email: "", phone: "", region: "canarias" }));
  });

  afterAll(async () => {
    if (!app) return;
    await app.db.delete(app.schema.invoices).where(eq(app.schema.invoices.workspaceId, id));
    await app.db.delete(app.schema.quotes).where(eq(app.schema.quotes.workspaceId, id));
    await app.db.delete(app.schema.workspaces).where(eq(app.schema.workspaces.id, id));
  });

  it("keeps the amounts and the PDF of issued invoices", async () => {
    const view = (await app.getInvoice(issued))!;
    expect(view.totals).toMatchObject({ tax: 21000, total: 121000 });
    expect((await app.renderInvoicePdf(view, await app.getProfile())).length).toBeGreaterThan(0);
  });

  it("collects the original total, not one cent more", async () => {
    const payment = { invoiceId: issued, date: "2026-12-02", method: "Transferencia" };
    expect((await app.registerPayment({ ...payment, amount: 121001 })).ok).toBe(false);
    ok(await app.registerPayment({ ...payment, amount: 121000 }));
    expect((await app.getInvoice(issued))!.displayStatus).toBe("paid");
  });

  it("rejects the previous tax in new documents", async () => {
    const rejected = { ok: false, fieldErrors: { taxRateId: expect.any(String) } };
    expect(await app.createInvoice(invoice("iva-21"), { issue: false })).toMatchObject(rejected);
    expect(await app.createQuote({ ...base, taxRateId: "iva-21", validUntil: "2026-12-31" })).toMatchObject(rejected);
    expect(await app.updateDraftInvoice(draft, invoice("iva-21"))).toMatchObject(rejected);
  });

  it("issues an old draft only after reviewing its tax", async () => {
    expect((await app.issueInvoice(draft)).ok).toBe(false);
    ok(await app.updateDraftInvoice(draft, invoice("igic-7")));
    ok(await app.issueInvoice(draft));
    expect((await app.getInvoice(draft))!.totals.total).toBe(107000);
  });

  it("copies and converts old documents into drafts to review", async () => {
    const copy = ok(await app.duplicateInvoice(issued, "2026-12-03")).id;
    const converted = ok(await app.convertQuoteToInvoice(quote, "2026-12-03")).invoiceId;
    for (const newId of [copy, converted]) {
      expect((await app.getInvoice(newId))!.totals.total).toBe(121000);
      expect((await app.issueInvoice(newId)).ok).toBe(false);
    }
  });
});
