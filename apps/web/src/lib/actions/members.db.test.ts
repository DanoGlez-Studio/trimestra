/**
 * Sharing a workspace against a real MySQL. Skipped unless `TEST_DATABASE_URL`
 * points to an empty, disposable database.
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const id = vi.hoisted(() => `members-${crypto.randomUUID().slice(0, 8)}`);
const state = vi.hoisted(() => ({
  pro: true,
  session: null as null | { user: { id: string; email: string } },
  cookie: "",
  sent: [] as { to: string; text: string }[],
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
  cookies: async () => ({
    get: () => (state.cookie ? { value: state.cookie } : undefined),
    set: (_name: string, value: string) => {
      state.cookie = value;
    },
    delete: () => {
      state.cookie = "";
    },
  }),
}));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: async () => state.session } } }));
vi.mock("@/lib/legal/acceptance", () => ({ requireAcceptedTerms: async () => {} }));
vi.mock("@/lib/email", () => ({
  sendEmail: async (message: { to: string; text: string }) => {
    state.sent.push(message);
  },
  isEmailConfigured: () => false,
}));
vi.mock("@/lib/billing/stripe", () => ({ isBillingEnabled: () => true, isAutomaticTaxEnabled: () => false }));
vi.mock("@/lib/billing/premium", () => ({ isPremiumActive: () => state.pro }));

describe.skipIf(!url)("sharing a workspace", () => {
  let app: Awaited<ReturnType<typeof load>>;
  const owner = { id: `${id}-owner`, email: `owner-${id}@example.test` };
  const adviser = { id: `${id}-adviser`, email: `adviser-${id}@example.test` };
  const stranger = { id: `${id}-stranger`, email: `stranger-${id}@example.test` };

  async function load() {
    const [{ db, schema }, members, workspace] = await Promise.all([import("@/db"), import("./members"), import("@/lib/workspace")]);
    return { db, schema, ...members, ...workspace };
  }

  /** The link of the last invitation email. */
  const lastToken = () => /\/invitacion\/([\w-]{43})/.exec(state.sent.at(-1)!.text)![1];

  beforeAll(async () => {
    vi.stubEnv("TRIMESTRA_MODE", "hosted");
    vi.stubEnv("DATABASE_URL", url!);
    vi.stubEnv("BETTER_AUTH_URL", "https://example.test");
    const connection = await mysql.createConnection({ uri: url, multipleStatements: true });
    await migrate(drizzle(connection), { migrationsFolder: "./drizzle" });
    await connection.end();
    app = await load();
    const { db, schema } = app;
    for (const person of [owner, adviser, stranger]) {
      await db.insert(schema.user).values({ ...person, name: person.id, emailVerified: true });
      await db.insert(schema.workspaces).values({ id: `${person.id}-ws`, name: `Cuenta ${person.id}` });
      await db.insert(schema.workspaceMembers).values({ workspaceId: `${person.id}-ws`, userId: person.id, role: "owner" });
    }
    // The grant gives the owner's workspace Pro (see the mock of `isPremiumActive`).
    await db.insert(schema.premiumGrants).values({ workspaceId: `${owner.id}-ws`, endsAt: new Date("2037-01-01") });
  });

  afterAll(async () => {
    if (!app) return;
    for (const person of [owner, adviser, stranger]) {
      await app.db.delete(app.schema.workspaces).where(eq(app.schema.workspaces.id, `${person.id}-ws`));
      await app.db.delete(app.schema.user).where(eq(app.schema.user.id, person.id));
    }
  });

  it("lets the owner invite, and only the invited address accept", async () => {
    state.session = { user: owner };
    state.cookie = "";
    expect(await app.inviteMember({ email: adviser.email, role: "viewer" })).toEqual({ ok: true, data: undefined });
    const token = lastToken();

    state.session = { user: stranger };
    expect((await app.acceptInvitation(token)).ok).toBe(false);

    state.session = { user: adviser };
    expect(await app.acceptInvitation(token)).toMatchObject({ ok: true });
    expect((await app.acceptInvitation(token)).ok).toBe(false);
    expect(await app.getCurrentWorkspace()).toMatchObject({ workspaceId: `${owner.id}-ws`, role: "viewer" });
  });

  it("does not let the invited person invite or change anything as a viewer", async () => {
    expect((await app.inviteMember({ email: stranger.email, role: "editor" })).ok).toBe(false);
  });

  it("closes someone else's account when it loses Pro, but never one's own", async () => {
    state.pro = false;
    const memberships = await app.getMemberships(adviser.id);
    expect(memberships.map((m) => [m.role, m.usable])).toEqual([
      ["owner", true],
      ["viewer", false],
    ]);
    state.pro = true;
  });

  it("lets the owner take the access away", async () => {
    state.session = { user: owner };
    expect((await app.removeMember(adviser.id)).ok).toBe(true);
    expect((await app.removeMember(owner.id)).ok).toBe(false);
    const rows = await app.db.select().from(app.schema.workspaceMembers).where(eq(app.schema.workspaceMembers.userId, adviser.id));
    expect(rows.map((r) => r.workspaceId)).toEqual([`${adviser.id}-ws`]);
  });
});
