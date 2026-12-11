/**
 * The client portal against a real MySQL: who sees what. Skipped unless
 * `TEST_DATABASE_URL` points to an empty, disposable database.
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const id = vi.hoisted(() => `portal-${crypto.randomUUID().slice(0, 8)}`);
const other = `${id}-other`;
const state = vi.hoisted(() => ({ cookie: "", portal: true, sent: [] as { to: string; subject: string }[] }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/server", async (original) => ({ ...(await original<object>()), connection: async () => {} }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (state.cookie ? { value: state.cookie } : undefined),
    delete: () => {
      state.cookie = "";
    },
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));
vi.mock("@/lib/email", () => ({
  sendEmail: async (message: { to: string; subject: string }) => {
    state.sent.push(message);
  },
  isEmailConfigured: () => false,
}));
vi.mock("@/lib/billing/access", () => ({
  billingAccessOf: async () => ({ canUsePortal: state.portal, canCustomizeDocuments: false }),
  getBillingAccess: async () => ({ canUsePortal: state.portal, canWrite: true }),
}));
vi.mock("@/lib/workspace", () => ({
  DEMO_WORKSPACE_ID: "demo",
  getCurrentWorkspace: async () => ({ workspaceId: id, userId: null, role: "owner", demo: false }),
}));

describe.skipIf(!url)("client portal", () => {
  let app: Awaited<ReturnType<typeof load>>;

  async function load() {
    const [{ db, schema }, data, session, portal, links, route] = await Promise.all([
      import("@/db"),
      import("./data"),
      import("./session"),
      import("@/lib/actions/portal"),
      import("./links"),
      import("@/app/portal/enlace/[token]/route"),
    ]);
    return { db, schema, ...data, ...session, ...portal, ...links, route };
  }

  /** Opens a link like a browser would and keeps the session cookie. */
  async function open(link: string) {
    const token = link.split("/").pop()!;
    const response = await app.route.GET(new Request(link), { params: Promise.resolve({ token }) });
    state.cookie = /trimestra_portal=([^;]+)/.exec(response.headers.get("set-cookie") ?? "")?.[1] ?? "";
    return response.headers.get("location");
  }

  const line = [{ description: "Web", quantity: 1, unitPrice: 10000 }];

  beforeAll(async () => {
    vi.stubEnv("TRIMESTRA_MODE", "hosted");
    vi.stubEnv("DATABASE_URL", url!);
    vi.stubEnv("BETTER_AUTH_URL", "https://example.test");
    const connection = await mysql.createConnection({ uri: url, multipleStatements: true });
    await migrate(drizzle(connection), { migrationsFolder: "./drizzle" });
    await connection.end();
    app = await load();
    const { db, schema } = app;

    await db.insert(schema.workspaces).values([
      { id, name: "Estudio", region: "canarias" },
      { id: other, name: "Otro", region: "canarias" },
    ]);
    await db.insert(schema.clients).values([
      { id: `${id}-a`, workspaceId: id, name: "Cliente A", email: "a@example.test" },
      { id: `${id}-b`, workspaceId: id, name: "Cliente B", email: "b@example.test" },
      { id: `${other}-a`, workspaceId: other, name: "Ajeno", email: "a@example.test" },
    ]);
    const invoice = (suffix: string, clientId: string, status: "draft" | "issued", workspaceId = id) => ({
      id: `${id}-${suffix}`,
      workspaceId,
      clientId,
      number: status === "draft" ? null : `${suffix}-26`,
      date: "2026-11-01",
      status,
      taxRateId: "igic-7",
    });
    await db.insert(schema.invoices).values([
      invoice("1", `${id}-a`, "issued"),
      invoice("2", `${id}-a`, "draft"),
      invoice("3", `${id}-b`, "issued"),
      invoice("4", `${other}-a`, "issued", other),
    ]);
    await db.insert(schema.invoiceLines).values(["1", "2", "3", "4"].map((n) => ({ invoiceId: `${id}-${n}`, position: 0, ...line[0] })));
    await db.insert(schema.quotes).values([
      { id: `${id}-q1`, workspaceId: id, clientId: `${id}-a`, number: "P-1", date: "2026-11-01", validUntil: "2099-01-01", status: "sent", taxRateId: "igic-7" },
      { id: `${id}-q2`, workspaceId: id, clientId: `${id}-b`, number: "P-2", date: "2026-11-01", validUntil: "2099-01-01", status: "sent", taxRateId: "igic-7" },
      { id: `${id}-q3`, workspaceId: id, clientId: `${id}-a`, number: "P-3", date: "2026-11-01", validUntil: "2099-01-01", status: "draft", taxRateId: "igic-7" },
    ]);
    await db.insert(schema.quoteLines).values(["q1", "q2", "q3"].map((n) => ({ quoteId: `${id}-${n}`, position: 0, ...line[0] })));
  });

  afterAll(async () => {
    if (!app) return;
    for (const workspace of [id, other]) {
      await app.db.delete(app.schema.invoices).where(eq(app.schema.invoices.workspaceId, workspace));
      await app.db.delete(app.schema.quotes).where(eq(app.schema.quotes.workspaceId, workspace));
      await app.db.delete(app.schema.workspaces).where(eq(app.schema.workspaces.id, workspace));
    }
  });

  it("lets nobody in without a valid link", async () => {
    state.cookie = "";
    expect(await app.getPortalViewer()).toBeNull();
    expect(await open("https://example.test/portal/enlace/" + "x".repeat(43))).toBe("https://example.test/portal?enlace=caducado");
    const expired = await app.createPortalLink(id, `${id}-a`, new Date(Date.now() - 1000));
    expect(await open(expired)).toBe(`https://example.test/portal?enlace=caducado&espacio=${id}`);
    expect(state.cookie).toBe("");
  });

  it("shows a client only their own documents, never drafts", async () => {
    expect(await open(await app.createPortalLink(id, `${id}-a`, new Date(Date.now() + 60_000)))).toBe(
      "https://example.test/portal/documentos",
    );
    const viewer = await app.getPortalViewer();
    expect(viewer).toMatchObject({ workspaceId: id, clientId: `${id}-a`, email: "a@example.test", demo: false });
    const data = await app.getPortalData(viewer!);
    expect(data?.invoices.map((i) => i.number)).toEqual(["1-26"]);
    expect(data?.quotes.map((q) => q.number)).toEqual(["P-1"]);
  });

  it("answers only the client's own quotes, once", async () => {
    expect((await app.respondToQuote({ quoteId: `${id}-q2`, accept: true, comment: "" })).ok).toBe(false);
    expect((await app.respondToQuote({ quoteId: `${id}-q1`, accept: true, comment: "Adelante" })).ok).toBe(true);
    expect((await app.respondToQuote({ quoteId: `${id}-q1`, accept: false, comment: "" })).ok).toBe(false);
    const [quote] = await app.db.select().from(app.schema.quotes).where(eq(app.schema.quotes.id, `${id}-q1`));
    expect(quote).toMatchObject({ status: "accepted", respondedBy: "a@example.test", clientComment: "Adelante" });
  });

  it("sends access links only to known clients, and not twice in a row", async () => {
    state.sent = [];
    expect((await app.requestPortalLink(id, "nadie@example.test")).ok).toBe(true);
    expect((await app.requestPortalLink(id, "b@example.test")).ok).toBe(true);
    expect((await app.requestPortalLink(id, "b@example.test")).ok).toBe(true);
    expect(state.sent.map((m) => m.to)).toEqual(["b@example.test"]);
  });

  it("closes when the plan no longer includes it", async () => {
    state.portal = false;
    expect(await app.getPortalData((await app.getPortalViewer())!)).toBeNull();
    expect((await app.createClientPortalLink(`${id}-a`)).ok).toBe(false);
    state.portal = true;
  });

  it("signs out", async () => {
    await expect(app.signOutPortal()).rejects.toThrow(`redirect /portal?espacio=${id}`);
    expect(await app.getPortalViewer()).toBeNull();
  });
});
