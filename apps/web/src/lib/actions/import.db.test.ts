/**
 * Importing records against a real MySQL. Skipped unless `TEST_DATABASE_URL`
 * points to an empty, disposable database: the migrations are applied to it.
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { ImportInput } from "@/lib/import/schema";

const url = process.env.TEST_DATABASE_URL;
const id = vi.hoisted(() => `import-${crypto.randomUUID().slice(0, 8)}`);
const access = vi.hoisted(() => ({ canWrite: true }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/billing/access", () => ({ getBillingAccess: async () => access }));
vi.mock("@/lib/workspace", () => ({
  getCurrentWorkspace: async () => ({ workspaceId: id, userId: id, role: "owner", demo: false }),
}));

const client = (name: string, nif = "") => ({ name, nif, address: "" });
const invoice = (number: string, extra: Partial<ImportInput["invoices"][number]> = {}): ImportInput["invoices"][number] => ({
  number,
  date: "2026-02-01",
  dueDate: null,
  client: client("Uno SL", "B11111111"),
  lines: [{ description: "Web", quantity: 1, unitPrice: 100000 }],
  taxRateId: "igic-7",
  irpfPercent: 0,
  voided: false,
  payment: null,
  ...extra,
});
const input = (extra: Partial<ImportInput>): ImportInput => ({ invoices: [], quotes: [], expenses: [], clients: [], ...extra });

describe.skipIf(!url)("importing records", () => {
  let app: Awaited<ReturnType<typeof load>>;

  async function load() {
    const [{ db, schema }, actions, invoices, data] = await Promise.all([
      import("@/db"),
      import("./import"),
      import("./invoices"),
      import("@/lib/data"),
    ]);
    return { db, schema, ...actions, ...invoices, ...data };
  }

  beforeAll(async () => {
    vi.stubEnv("TRIMESTRA_MODE", "selfhosted");
    vi.stubEnv("DATABASE_URL", url!);
    const connection = await mysql.createConnection({ uri: url, multipleStatements: true });
    await migrate(drizzle(connection), { migrationsFolder: "./drizzle" });
    await connection.end();
    app = await load();
    await app.db.insert(app.schema.workspaces).values({ id, name: id, region: "canarias" });
  });

  afterAll(async () => {
    if (!app) return;
    await app.db.delete(app.schema.invoices).where(eq(app.schema.invoices.workspaceId, id));
    await app.db.delete(app.schema.quotes).where(eq(app.schema.quotes.workspaceId, id));
    await app.db.delete(app.schema.workspaces).where(eq(app.schema.workspaces.id, id));
  });

  it("saves everything with one client for all its documents", async () => {
    const result = await app.importRecords(
      input({
        invoices: [
          invoice("0007-26", { payment: { date: "2026-02-03", method: "Paypal" } }),
          invoice("0008-26", { client: client("UNO S.L."), voided: true }),
        ],
        quotes: [{ ...invoice("P-0001-26"), validUntil: "2026-03-01" }],
        expenses: [{ date: "2026-02-28", supplier: "Iberia", category: "Viajes", base: 5000, tax: 0, deductible: true }],
        clients: [{ name: "Dos", nif: "12345678Z", email: "", address: "" }],
      }),
    );
    expect(result).toEqual({ ok: true, data: { invoices: 2, quotes: 1, expenses: 1, clients: 2 } });

    const invoices = await app.getInvoices();
    expect(invoices.find((i) => i.number === "0007-26")).toMatchObject({ displayStatus: "paid", paid: 107000, due: 0 });
    expect(invoices.find((i) => i.number === "0008-26")).toMatchObject({ displayStatus: "void" });
    expect((await app.getClients()).map((c) => [c.name, c.kind])).toEqual([
      ["Dos", "individual"],
      ["Uno SL", "company"],
    ]);
  });

  it("saves nothing when a number already exists", async () => {
    const result = await app.importRecords(input({ invoices: [invoice("0020-26", { client: client("Tres") }), invoice("0007-26")] }));
    expect(result.ok).toBe(false);
    expect((await app.getClients()).some((c) => c.name === "Tres")).toBe(false);
  });

  it("continues the series with the next invoice", async () => {
    const [{ id: clientId }] = await app.getClients();
    const { date, dueDate, lines, taxRateId, irpfPercent } = invoice("");
    const created = await app.createInvoice(
      { clientId, date, dueDate, lines, taxRateId, irpfPercent, paymentMethod: "" },
      { issue: true },
    );
    expect(created.ok && (await app.getInvoice(created.data.id))?.number).toBe("0009-26");
  });

  it("needs an active plan", async () => {
    access.canWrite = false;
    expect((await app.importRecords(input({ invoices: [invoice("0030-26")] }))).ok).toBe(false);
    access.canWrite = true;
  });
});
