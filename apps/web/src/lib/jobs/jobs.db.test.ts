/**
 * Recurring invoices and reminders against a real MySQL. Skipped unless
 * `TEST_DATABASE_URL` points to an empty, disposable database.
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const id = vi.hoisted(() => `jobs-${crypto.randomUUID().slice(0, 8)}`);
const state = vi.hoisted(() => ({ pro: true, sent: [] as { to: string; subject: string }[] }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/email", () => ({
  sendEmail: async (message: { to: string; subject: string }) => {
    state.sent.push(message);
  },
  isEmailConfigured: () => false,
}));
vi.mock("@/lib/billing/access", () => ({
  billingAccessOf: async () => ({ hasPro: state.pro, canCustomizeDocuments: false }),
}));

describe.skipIf(!url)("background jobs", () => {
  let app: Awaited<ReturnType<typeof load>>;
  const line = { description: "Mantenimiento", quantity: 1, unitPrice: 10000 };

  async function load() {
    const [{ db, schema }, recurring, reminders] = await Promise.all([import("@/db"), import("./recurring"), import("./reminders")]);
    return { db, schema, ...recurring, ...reminders };
  }

  beforeAll(async () => {
    vi.stubEnv("TRIMESTRA_MODE", "selfhosted");
    vi.stubEnv("DATABASE_URL", url!);
    vi.stubEnv("BETTER_AUTH_URL", "https://example.test");
    const connection = await mysql.createConnection({ uri: url, multipleStatements: true });
    await migrate(drizzle(connection), { migrationsFolder: "./drizzle" });
    await connection.end();
    app = await load();
    const { db, schema } = app;
    await db.insert(schema.workspaces).values({ id, name: "Estudio", region: "canarias", remindersSince: "2026-12-01" });
    await db.insert(schema.clients).values({ id: `${id}-c`, workspaceId: id, name: "Cliente", email: "c@example.test" });
    await db.insert(schema.recurringInvoices).values([
      {
        id: `${id}-send`,
        workspaceId: id,
        clientId: `${id}-c`,
        lines: [line],
        taxRateId: "igic-7",
        dueDays: 15,
        frequency: "monthly",
        dayOfMonth: 31,
        nextDate: "2026-10-31",
        mode: "send",
      },
      {
        id: `${id}-draft`,
        workspaceId: id,
        clientId: `${id}-c`,
        lines: [line],
        taxRateId: "igic-7",
        frequency: "yearly",
        dayOfMonth: 1,
        nextDate: "2026-12-01",
        endDate: "2027-06-30",
        mode: "draft",
      },
    ]);
  });

  afterAll(async () => {
    if (!app) return;
    await app.db.delete(app.schema.invoices).where(eq(app.schema.invoices.workspaceId, id));
    await app.db.delete(app.schema.workspaces).where(eq(app.schema.workspaces.id, id));
  });

  const invoices = () => app.db.select().from(app.schema.invoices).where(eq(app.schema.invoices.workspaceId, id));

  it("waits while the plan does not include it", async () => {
    state.pro = false;
    expect(await app.runRecurringInvoices("2026-12-11")).toBe(0);
    state.pro = true;
  });

  it("makes the latest one due, once, and sends it", async () => {
    state.sent = [];
    expect(await app.runRecurringInvoices("2026-12-11")).toBe(2);
    expect(await app.runRecurringInvoices("2026-12-11")).toBe(0);
    const made = await invoices();
    expect(made.map((i) => [i.date, i.status, i.number, i.dueDate]).sort()).toEqual([
      ["2026-11-30", "issued", "0001-26", "2026-12-15"],
      ["2026-12-01", "draft", null, null],
    ]);
    expect(state.sent.map((m) => m.to)).toEqual(["c@example.test"]);
    const [send, draft] = await Promise.all(
      [`${id}-send`, `${id}-draft`].map(async (key) => (await app.db.select().from(app.schema.recurringInvoices).where(eq(app.schema.recurringInvoices.id, key)))[0]),
    );
    expect(send).toMatchObject({ nextDate: "2026-12-31", active: true });
    expect(draft).toMatchObject({ nextDate: "2027-12-01", active: false });
  });

  it("reminds before the due date once", async () => {
    state.sent = [];
    expect(await app.sendReminders("2026-12-13")).toBe(1);
    expect(await app.sendReminders("2026-12-13")).toBe(0);
    expect(state.sent[0].subject).toContain("Recordatorio");
    expect(await app.sendReminders("2026-12-23")).toBe(1);
    expect(state.sent[1].subject).toContain("pendiente");
  });
});
