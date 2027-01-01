/**
 * Contracts against a real MySQL. Skipped unless `TEST_DATABASE_URL` points to
 * an empty, disposable database.
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const id = vi.hoisted(() => `contracts-${crypto.randomUUID().slice(0, 8)}`);
const state = vi.hoisted(() => ({
  session: null as null | { user: { id: string; email: string } },
  cookie: "",
  sent: [] as { to: string; subject: string; attachments?: { filename: string; content: Uint8Array }[] }[],
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/server", async (original) => ({ ...(await original<object>()), connection: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => (state.cookie ? { value: state.cookie } : undefined) }),
}));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: async () => state.session } } }));
vi.mock("@/lib/legal/acceptance", () => ({ requireAcceptedTerms: async () => {} }));
vi.mock("@/lib/email", () => ({
  sendEmail: async (message: (typeof state.sent)[number]) => {
    state.sent.push(message);
  },
  isEmailConfigured: () => true,
}));

const SERVICES = "trimestra:servicios";
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);

describe.skipIf(!url)("contracts", () => {
  let app: Awaited<ReturnType<typeof load>>;
  const ana = { id: `${id}-ana`, email: `ana-${id}@example.test` };
  const bea = { id: `${id}-bea`, email: `bea-${id}@example.test` };
  const ws = (person: { id: string }) => `${person.id}-ws`;
  const clientOf = (person: { id: string }) => `${person.id}-client`;

  async function load() {
    const [{ db, schema }, actions, data, route] = await Promise.all([
      import("@/db"),
      import("./contracts"),
      import("@/lib/data/contracts"),
      import("@/app/app/contratos/[id]/firmado/route"),
    ]);
    return { db, schema, ...actions, ...data, route };
  }

  const as = (person: { id: string; email: string }, workspace = "") => {
    state.session = { user: person };
    state.cookie = workspace;
  };

  const upload = (contractId: string, bytes: Uint8Array<ArrayBuffer>) => {
    const body = new FormData();
    body.set("file", new File([bytes], "firmado.pdf", { type: "application/pdf" }));
    return app.route.POST(new Request("http://localhost/app/contratos/x/firmado", { method: "POST", body }), {
      params: Promise.resolve({ id: contractId }),
    });
  };

  beforeAll(async () => {
    vi.stubEnv("TRIMESTRA_MODE", "selfhosted");
    vi.stubEnv("DATABASE_URL", url!);
    vi.stubEnv("BETTER_AUTH_URL", "https://example.test");
    const connection = await mysql.createConnection({ uri: url, multipleStatements: true });
    await migrate(drizzle(connection), { migrationsFolder: "./drizzle" });
    await connection.end();
    app = await load();
    const { db, schema } = app;
    for (const person of [ana, bea]) {
      await db.insert(schema.user).values({ ...person, name: person.id, emailVerified: true });
      await db.insert(schema.workspaces).values({
        id: ws(person),
        name: `Cuenta ${person.id}`,
        nif: "00000000T",
        address: "Calle Ejemplo 1, 38001 Santa Cruz de Tenerife",
        email: person.email,
      });
      await db.insert(schema.workspaceMembers).values({ workspaceId: ws(person), userId: person.id, role: "owner" });
      await db.insert(schema.clients).values({
        id: clientOf(person),
        workspaceId: ws(person),
        name: `Cliente de ${person.id}`,
        nif: "B00000001",
        email: `cliente-${person.id}@example.test`,
        address: "Calle Cliente 2, La Laguna",
      });
    }
    // Bea can also look at Ana's account, without changing it.
    await db.insert(schema.workspaceMembers).values({ workspaceId: ws(ana), userId: bea.id, role: "viewer" });
  });

  afterAll(async () => {
    if (!app) return;
    const { db, schema } = app;
    for (const person of [ana, bea]) {
      await db.delete(schema.contracts).where(eq(schema.contracts.workspaceId, ws(person)));
      await db.delete(schema.workspaces).where(eq(schema.workspaces.id, ws(person)));
      await db.delete(schema.user).where(eq(schema.user.id, person.id));
    }
  });

  let contractId = "";

  it("creates a draft with the client and the profile already filled in", async () => {
    as(ana);
    const created = await app.createContract({ templateId: SERVICES, clientId: clientOf(ana), date: "2026-12-22" });
    if (!created.ok) throw new Error(created.error);
    contractId = created.data.id;

    const [contract] = await app.getContracts();
    expect(contract).toMatchObject({
      id: contractId,
      templateName: "Prestación de servicios",
      status: "draft",
      date: "2026-12-22",
      hasSignedFile: false,
    });
    expect(contract.values).toMatchObject({
      "mi nombre": `Cuenta ${ana.id}`,
      "mi nif": "00000000T",
      cliente: `Cliente de ${ana.id}`,
      "dirección del cliente": "Calle Cliente 2, La Laguna",
      lugar: "Santa Cruz de Tenerife",
      fecha: "22 de diciembre de 2026",
      precio: "",
    });
  });

  it("does not use a client or a template of another account", async () => {
    as(ana);
    expect((await app.createContract({ templateId: SERVICES, clientId: clientOf(bea), date: "2026-12-22" })).ok).toBe(false);
    expect((await app.createContract({ templateId: "trimestra:nope", clientId: clientOf(ana), date: "2026-12-22" })).ok).toBe(false);

    as(bea);
    const template = await app.createContractTemplate({ name: "De Bea", heading: "Acuerdo", body: "Paga {{precio}}." });
    if (!template.ok) throw new Error(template.error);
    as(ana);
    expect((await app.createContract({ templateId: template.data.id, clientId: clientOf(ana), date: "2026-12-22" })).ok).toBe(false);
    expect((await app.getContractTemplates()).some((t) => t.id === template.data.id)).toBe(false);
  });

  it("does not send a contract with gaps, and sends it with the PDF once complete", async () => {
    as(ana);
    const gaps = await app.sendContractEmail(contractId);
    expect(gaps).toMatchObject({ ok: false });
    expect(state.sent).toHaveLength(0);

    const [contract] = await app.getContracts();
    const values = Object.fromEntries(Object.entries(contract.values).map(([key, value]) => [key, value || "acordado"]));
    const saved = await app.updateContract(contractId, {
      clientId: contract.clientId,
      date: contract.date,
      heading: contract.heading,
      body: contract.body,
      values: { ...values, "no está en el texto": "sobra" },
    });
    expect(saved).toMatchObject({ ok: true });
    const [filled] = await app.getContracts();
    expect(filled.values.precio).toBe("acordado");
    expect(filled.values).not.toHaveProperty("no está en el texto");

    expect(await app.sendContractEmail(contractId)).toEqual({
      ok: true,
      data: { to: `cliente-${ana.id}@example.test`, delivered: true },
    });
    expect(state.sent).toHaveLength(1);
    const [pdf] = state.sent[0].attachments!;
    expect(pdf.filename).toMatch(/^Contrato-.*\.pdf$/);
    expect(String.fromCharCode(...pdf.content.slice(0, 4))).toBe("%PDF");
    const [sent] = await app.getContracts();
    expect(sent.status).toBe("sent");
    expect(sent.sentAt).toBeTruthy();
  });

  it("keeps the signed copy, locks the contract and unlocks it when the mark is taken away", async () => {
    as(ana);
    expect((await upload(contractId, new TextEncoder().encode("not a pdf"))).status).toBe(400);
    expect((await upload("missing", PDF)).status).toBe(404);
    expect((await upload(contractId, PDF)).status).toBe(200);

    const [signed] = await app.getContracts();
    expect(signed).toMatchObject({ status: "signed", hasSignedFile: true });
    expect(signed.signedAt).toBeTruthy();
    const file = await app.route.GET(new Request("http://localhost/"), { params: Promise.resolve({ id: contractId }) });
    expect(file.headers.get("Content-Type")).toBe("application/pdf");
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(PDF);

    const locked = await app.updateContract(contractId, {
      clientId: signed.clientId,
      date: signed.date,
      heading: "Otro título",
      body: signed.body,
      values: signed.values,
    });
    expect(locked.ok).toBe(false);

    expect((await app.setContractStatus(contractId, "sent")).ok).toBe(true);
    const [reopened] = await app.getContracts();
    expect(reopened).toMatchObject({ status: "sent", hasSignedFile: false });
    expect(reopened.signedAt).toBeUndefined();
    expect(reopened.sentAt).toBeTruthy();

    expect((await app.setContractStatus(contractId, "signed")).ok).toBe(true);
    expect((await app.getContracts())[0]).toMatchObject({ status: "signed", hasSignedFile: false });
  });

  it("does not show or change the contracts of another account", async () => {
    as(bea);
    expect(await app.getContracts()).toEqual([]);
    expect((await app.setContractStatus(contractId, "draft")).ok).toBe(false);
    expect((await app.deleteContract(contractId)).ok).toBe(false);
    expect((await upload(contractId, PDF)).status).toBe(404);
    const file = await app.route.GET(new Request("http://localhost/"), { params: Promise.resolve({ id: contractId }) });
    expect(file.status).toBe(404);
  });

  it("lets a viewer read and nothing else", async () => {
    as(bea, ws(ana));
    expect((await app.getContracts()).map((c) => c.id)).toEqual([contractId]);
    expect((await app.setContractStatus(contractId, "draft")).ok).toBe(false);
    expect((await app.deleteContract(contractId)).ok).toBe(false);
    expect((await app.createContractTemplate({ name: "No", heading: "No", body: "No" })).ok).toBe(false);
    expect((await upload(contractId, PDF)).status).toBe(403);
    expect((await app.getContracts())[0].status).toBe("signed");
  });

  it("keeps a contract as it was when its template changes or disappears", async () => {
    as(ana);
    const template = await app.createContractTemplate({ name: "Mío", heading: "Acuerdo", body: "{{cliente}} paga {{precio}}." });
    if (!template.ok) throw new Error(template.error);
    expect((await app.getContractTemplates())[0]).toMatchObject({ id: template.data.id, name: "Mío", builtIn: false });

    const created = await app.createContract({ templateId: template.data.id, clientId: clientOf(ana), date: "2027-01-02" });
    if (!created.ok) throw new Error(created.error);
    expect((await app.updateContractTemplate(template.data.id, { name: "Mío", heading: "Otro", body: "Nada." })).ok).toBe(true);
    expect((await app.deleteContractTemplate(template.data.id)).ok).toBe(true);
    expect((await app.deleteContractTemplate(template.data.id)).ok).toBe(false);

    const contract = (await app.getContracts()).find((c) => c.id === created.data.id)!;
    expect(contract).toMatchObject({ templateName: "Mío", heading: "Acuerdo", body: "{{cliente}} paga {{precio}}." });
    expect(contract.values).toEqual({ cliente: `Cliente de ${ana.id}`, precio: "" });

    expect((await app.deleteContract(created.data.id)).ok).toBe(true);
    expect((await app.getContracts()).map((c) => c.id)).toEqual([contractId]);
  });
});
