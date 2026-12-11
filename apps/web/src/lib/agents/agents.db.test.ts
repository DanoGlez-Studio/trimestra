/**
 * The same rules against a real MySQL, to check the queries themselves.
 * Skipped unless `TEST_DATABASE_URL` points to an empty, disposable database
 * (see docs/ai-agents.md): the migrations are applied to it.
 */
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

const session = vi.hoisted(() => ({ userId: "" }));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: async () => (session.userId ? { user: { id: session.userId } } : null) } },
}));

describe.skipIf(!url)("AI agents with a real database", () => {
  const ana = `ana-${crypto.randomUUID().slice(0, 8)}`;
  const luis = `luis-${crypto.randomUUID().slice(0, 8)}`;
  /** Works in Ana's workspace, with an account of their own. */
  const eva = `eva-${crypto.randomUUID().slice(0, 8)}`;
  const line = { description: "Diseño", quantity: 2, unitPrice: 50.25 };
  let app: Awaited<ReturnType<typeof load>>;

  async function load() {
    const [{ db, schema }, { handleAgentRequest }, tokens, data, client] = await Promise.all([
      import("@/db"),
      import("./server"),
      import("@/lib/actions/agent-tokens"),
      import("@/lib/data/agent-tokens"),
      import("./test-client"),
    ]);
    return {
      db,
      schema,
      ...tokens,
      ...data,
      call: (token: string, name: string, args?: Record<string, unknown>) => client.callTool(handleAgentRequest, token, name, args),
      status: async (token: string) => (await client.callMcp(handleAgentRequest, token, "tools/list")).status,
    };
  }

  /** Creates a key as that person would in the settings. */
  async function newToken(userId: string, scope: "read" | "write") {
    session.userId = userId;
    const result = await app.createAgentToken({ name: `${userId} ${scope}`, scope, days: 30 });
    session.userId = "";
    if (!result.ok) throw new Error(result.error);
    return result.data.token;
  }

  beforeAll(async () => {
    vi.stubEnv("TRIMESTRA_MODE", "selfhosted");
    vi.stubEnv("DATABASE_URL", url!);
    const connection = await mysql.createConnection({ uri: url, multipleStatements: true });
    await migrate(drizzle(connection), { migrationsFolder: "./drizzle" });
    await connection.end();

    app = await load();
    for (const id of [ana, luis]) {
      await app.db.insert(app.schema.user).values({ id, name: id, email: `${id}@example.com` });
      await app.db.insert(app.schema.workspaces).values({ id: `ws-${id}`, name: id, region: "canarias" });
      await app.db.insert(app.schema.workspaceMembers).values({ workspaceId: `ws-${id}`, userId: id, role: "owner" });
    }
    await app.db.insert(app.schema.user).values({ id: eva, name: eva, email: `${eva}@example.com` });
    await app.db.insert(app.schema.workspaceMembers).values({ workspaceId: `ws-${ana}`, userId: eva, role: "editor" });
  });

  afterAll(async () => {
    if (!app) return;
    for (const id of [ana, luis]) {
      await app.db.delete(app.schema.invoices).where(eq(app.schema.invoices.workspaceId, `ws-${id}`));
      await app.db.delete(app.schema.quotes).where(eq(app.schema.quotes.workspaceId, `ws-${id}`));
      await app.db.delete(app.schema.workspaces).where(eq(app.schema.workspaces.id, `ws-${id}`));
      await app.db.delete(app.schema.user).where(eq(app.schema.user.id, id));
    }
    await app.db.delete(app.schema.user).where(eq(app.schema.user.id, eva));
    await (app.db.$client as unknown as mysql.Pool).end();
  });

  it("prepares and edits drafts, with amounts in euros", async () => {
    const token = await newToken(ana, "write");
    const client = await app.call(token, "create_client", { name: "Cliente de Ana" });
    const clientId = client.data.id;
    await app.call(token, "update_client", { id: clientId, email: "hola@example.com" });
    expect((await app.call(token, "list_clients", { search: "ANA" })).data.items).toEqual([
      { id: clientId, name: "Cliente de Ana", kind: "company", nif: "", email: "hola@example.com", address: "" },
    ]);

    const { data: draft } = await app.call(token, "create_invoice_draft", { clientId, lines: [line], irpfPercent: 15 });
    const invoice = (await app.call(token, "get_invoice", { id: draft.id })).data;
    expect(invoice).toMatchObject({ number: null, status: "draft", base: 100.5, tax: 7.04, irpf: 15.08, total: 92.46 });

    await app.call(token, "update_invoice_draft", { id: draft.id, lines: [{ ...line, quantity: 1 }] });
    expect((await app.call(token, "get_invoice", { id: draft.id })).data).toMatchObject({ base: 50.25, irpfPercent: 15 });

    const wrongRate = await app.call(token, "create_invoice_draft", { clientId, lines: [line], taxRateId: "iva-21" });
    expect(wrongRate.text).toContain("igic-7");

    const quote = await app.call(token, "create_quote", { clientId, lines: [line], validUntil: "2030-01-31" });
    expect(quote.data.number).toMatch(/^P-0001-/);

    const expense = await app.call(token, "create_expense", { supplier: "Hosting", category: "Viajes", base: 10, tax: 0.7, date: "2026-11-03" });
    await app.call(token, "update_expense", { id: expense.data.id, base: 20 });
    expect((await app.call(token, "list_expenses")).data).toMatchObject({ baseAmount: 20, taxAmount: 0.7, total: 1 });
    expect((await app.call(token, "get_tax_estimate", { year: 2026, quarter: 4 })).data).toMatchObject({ deductibleExpenses: 20 });
  });

  it("does not edit an invoice once it is issued", async () => {
    const token = await newToken(ana, "write");
    const [{ id }] = (await app.call(token, "list_invoices", { status: "draft" })).data.items;
    await app.db.update(app.schema.invoices).set({ status: "issued", number: "0001-26" }).where(eq(app.schema.invoices.id, id));
    expect((await app.call(token, "update_invoice_draft", { id, notes: "Cambio" })).text).toContain("no se puede editar");
  });

  it("shows and changes nothing of another account", async () => {
    const ofAna = await newToken(ana, "write");
    const ofLuis = await newToken(luis, "write");
    const invoiceId = (await app.call(ofAna, "list_invoices")).data.items[0].id;
    const clientId = (await app.call(ofAna, "list_clients")).data.items[0].id;
    const expenseId = (await app.call(ofAna, "list_expenses")).data.items[0].id;

    for (const list of ["list_invoices", "list_clients", "list_expenses", "list_quotes"]) {
      expect((await app.call(ofLuis, list)).data.total).toBe(0);
    }
    expect((await app.call(ofLuis, "get_invoice", { id: invoiceId })).text).toContain("no existe");
    expect((await app.call(ofLuis, "update_client", { id: clientId, name: "X" })).text).toContain("no existe");
    expect((await app.call(ofLuis, "update_expense", { id: expenseId, base: 1 })).text).toContain("no existe");
    expect((await app.call(ofLuis, "update_invoice_draft", { id: invoiceId, notes: "X" })).text).toContain("no existe");
    expect((await app.call(ofLuis, "create_invoice_draft", { clientId, lines: [line] })).text).toContain("no existe");
    expect((await app.call(ofLuis, "create_quote", { clientId, lines: [line], validUntil: "2030-01-31" })).text).toContain("no existe");
  });

  it("stores only the hash, and revokes only the person's own keys", async () => {
    const token = await newToken(ana, "read");
    const { agentTokens } = app.schema;
    expect(JSON.stringify(await app.db.select().from(agentTokens))).not.toContain(token);

    session.userId = ana;
    const [{ id }] = (await app.getAgentTokens()).filter((t) => t.hint === token.slice(-4));
    for (const other of [luis, eva]) {
      session.userId = other;
      expect((await app.getAgentTokens()).some((t) => t.id === id)).toBe(false);
      expect((await app.revokeAgentToken(id)).ok).toBe(false);
    }
    expect(await app.status(token)).toBe(200);

    session.userId = ana;
    expect((await app.revokeAgentToken(id)).ok).toBe(true);
    session.userId = "";
    expect(await app.status(token)).toBe(401);
  });

  it("stops working when the key expires, or the person leaves the workspace or the service", async () => {
    const { agentTokens, workspaceMembers, user } = app.schema;
    const token = await newToken(luis, "write");
    expect(await app.status(token)).toBe(200);

    const mine = eq(agentTokens.userId, luis);
    await app.db.update(agentTokens).set({ expiresAt: new Date(Date.now() - 1000) }).where(mine);
    expect(await app.status(token)).toBe(401);
    await app.db.update(agentTokens).set({ expiresAt: new Date(Date.now() + 100_000) }).where(mine);
    expect(await app.status(token)).toBe(200);

    const membership = and(eq(workspaceMembers.userId, luis), eq(workspaceMembers.workspaceId, `ws-${luis}`));
    await app.db.update(workspaceMembers).set({ role: "viewer" }).where(membership);
    expect((await app.call(token, "create_client", { name: "X" })).text).toContain("solo lectura");
    // Being in another workspace does not keep alive a key of the one they left.
    await app.db.insert(workspaceMembers).values({ workspaceId: `ws-${ana}`, userId: luis, role: "owner" });
    await app.db.delete(workspaceMembers).where(membership);
    expect(await app.status(token)).toBe(401);

    await app.db.delete(user).where(eq(user.id, luis));
    expect(await app.db.select().from(agentTokens).where(mine)).toEqual([]);
  });
});
