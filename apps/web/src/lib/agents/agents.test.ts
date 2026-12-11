import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ActionResult } from "@/lib/actions/common";

const DAY = 24 * 60 * 60 * 1000;

const state = vi.hoisted(() => ({
  tokens: new Map<string, Record<string, unknown>>(),
  markUsed: vi.fn(),
  accepted: true,
  canPay: true,
  insert: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: async () => null } } }));
vi.mock("@/db", async () => ({
  schema: await import("@/db/schema"),
  db: { insert: () => ({ values: state.insert }) },
}));
vi.mock("@/lib/legal/acceptance", () => ({
  hasAcceptedTerms: async () => state.accepted,
  requireAcceptedTerms: async () => {},
}));
vi.mock("@/lib/billing/access", () => ({
  getBillingAccess: async () => ({ enabled: true, canWrite: state.canPay, subscription: null }),
  billingAccessOf: async () => ({ hasPro: true }),
}));
vi.mock("./store", () => ({ findToken: async (hash: string) => state.tokens.get(hash), markUsed: state.markUsed }));

const { handleAgentRequest } = await import("./server");
const { generateToken, hashToken, readBearer } = await import("./tokens");
const { createRateLimiter } = await import("./rate-limit");
const { runAsAgent } = await import("./identity");
const { createClient, saveOnboarding, updateProfile } = await import("@/lib/actions/records");
const { createAgentToken, revokeAgentToken } = await import("@/lib/actions/agent-tokens");
const { startCheckout } = await import("@/lib/actions/billing");
const { getCurrentWorkspace } = await import("@/lib/workspace");
const { callMcp, callTool } = await import("./test-client");

function addToken(overrides: Record<string, unknown> = {}) {
  const { token, tokenHash } = generateToken();
  state.tokens.set(tokenHash, {
    id: tokenHash.slice(0, 8),
    workspaceId: "ws-ana",
    userId: "ana",
    scope: "write",
    role: "owner",
    expiresAt: new Date(Date.now() + DAY),
    lastUsedAt: null,
    ...overrides,
  });
  return token;
}

const toolNames = async (token: string): Promise<string[]> =>
  (await callMcp(handleAgentRequest, token, "tools/list")).body.result.tools.map((t: { name: string }) => t.name);

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.stubEnv("TRIMESTRA_MODE", "hosted");
  state.tokens.clear();
  state.markUsed.mockClear();
  state.insert.mockClear();
  state.accepted = true;
  state.canPay = true;
});

describe("keys", () => {
  it("are long, unique and stored only as a hash", () => {
    const a = generateToken();
    const b = generateToken();
    expect(a.token).not.toBe(b.token);
    expect(a.token).toMatch(/^trimestra_[\w-]{43}$/);
    expect(a.tokenHash).toBe(hashToken(a.token));
    expect(a.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.token.endsWith(a.hint)).toBe(true);
  });

  it("are read only from a well formed Bearer header", () => {
    const { token } = generateToken();
    expect(readBearer(`Bearer ${token}`)).toBe(token);
    expect(readBearer(`bearer ${token}`)).toBe(token);
    for (const header of [null, "", token, `Basic ${token}`, `Bearer ${token}x`, "Bearer trimestra_short"]) {
      expect(readBearer(header)).toBeNull();
    }
  });
});

describe("who gets in", () => {
  it("accepts a valid key and records its use", async () => {
    const { status, body } = await callMcp(handleAgentRequest, addToken(), "tools/list");
    expect(status).toBe(200);
    expect(body.result.tools.length).toBeGreaterThan(0);
    expect(state.markUsed).toHaveBeenCalledOnce();
  });

  it("does not write the last use more than once a minute", async () => {
    await callMcp(handleAgentRequest, addToken({ lastUsedAt: new Date() }), "tools/list");
    expect(state.markUsed).not.toHaveBeenCalled();
  });

  it("rejects requests without a key, with an unknown one or with a revoked one", async () => {
    const revoked = addToken();
    state.tokens.delete(hashToken(revoked));
    for (const token of [null, "nonsense", generateToken().token, revoked]) {
      const { status, headers, body } = await callMcp(handleAgentRequest, token, "tools/list");
      expect(status).toBe(401);
      expect(headers.get("www-authenticate")).toContain("Bearer");
      expect(body.result).toBeUndefined();
    }
  });

  it("rejects an expired key and says why", async () => {
    const { status, body } = await callMcp(handleAgentRequest, addToken({ expiresAt: new Date(Date.now() - 1) }), "tools/list");
    expect(status).toBe(401);
    expect(body.error.message).toContain("ha caducado");
    expect(state.markUsed).not.toHaveBeenCalled();
  });

  it("rejects everybody in the demo", async () => {
    vi.stubEnv("TRIMESTRA_MODE", "demo");
    expect((await callMcp(handleAgentRequest, addToken(), "tools/list")).status).toBe(403);
  });

  it("asks to accept new terms on the web first", async () => {
    state.accepted = false;
    const { status, body } = await callMcp(handleAgentRequest, addToken(), "tools/list");
    expect(status).toBe(403);
    expect(body.error.message).toContain("condiciones");
  });

  it("limits the requests of each key on its own", async () => {
    const busy = addToken();
    let last = 200;
    for (let i = 0; i < 121; i++) last = (await callMcp(handleAgentRequest, busy, "ping")).status;
    expect(last).toBe(429);
    expect((await callMcp(handleAgentRequest, addToken(), "ping")).status).toBe(200);
  });

  it("limits the calls that arrive together in one request", async () => {
    const calls = Array.from({ length: 61 }, (_, id) => ({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: "create_client", arguments: { name: `Cliente ${id}` } },
    }));
    const response = await handleAgentRequest(
      new Request("http://localhost/api/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Authorization: `Bearer ${addToken()}`,
        },
        body: JSON.stringify(calls),
      }),
    );
    expect(await response.text()).toContain("Demasiadas consultas");
    expect(state.insert).toHaveBeenCalledTimes(60);
  });

  it("starts counting again when the window ends", () => {
    const hit = createRateLimiter(2, 1000);
    expect([hit("a", 0), hit("a", 0), hit("a", 0), hit("b", 0), hit("a", 1000)]).toEqual([0, 0, 1, 0, 0]);
  });
});

describe("what a key can do", () => {
  const client = { name: "Cliente", kind: "company" as const, nif: "", email: "", address: "" };

  it("offers no tool for what only the person can do", async () => {
    expect((await toolNames(addToken())).sort()).toEqual([
      "create_client",
      "create_expense",
      "create_invoice_draft",
      "create_quote",
      "get_invoice",
      "get_profile",
      "get_tax_estimate",
      "list_clients",
      "list_expenses",
      "list_invoices",
      "list_quotes",
      "update_client",
      "update_expense",
      "update_invoice_draft",
    ]);
  });

  it("offers a read-only key no tool that writes, and refuses to call one", async () => {
    const token = addToken({ scope: "read" });
    expect((await toolNames(token)).filter((name) => !/^(get|list)_/.test(name))).toEqual([]);
    expect((await callTool(handleAgentRequest, token, "create_client", { name: "Cliente" })).isError).toBe(true);
    expect(state.insert).not.toHaveBeenCalled();
  });

  it("saves in the workspace of the key, whatever the arguments say", async () => {
    const token = addToken({ workspaceId: "ws-luis", userId: "luis" });
    expect((await callTool(handleAgentRequest, token, "create_client", { name: "Cliente" })).isError).toBe(false);
    expect(state.insert).toHaveBeenCalledWith(expect.objectContaining({ workspaceId: "ws-luis", name: "Cliente" }));

    state.insert.mockClear();
    const forged = await callTool(handleAgentRequest, token, "create_client", { name: "Cliente", workspaceId: "ws-ana" });
    expect(forged.isError).toBe(true);
    expect(state.insert).not.toHaveBeenCalled();
  });

  it("respects the role of the person and the subscription", async () => {
    const viewer = await callTool(handleAgentRequest, addToken({ role: "viewer" }), "create_client", { name: "Cliente" });
    expect(viewer.text).toContain("solo lectura");
    state.canPay = false;
    const unpaid = await callTool(handleAgentRequest, addToken(), "create_client", { name: "Cliente" });
    expect(unpaid.text).toContain("suscripción activa");
    expect(state.insert).not.toHaveBeenCalled();
  });

  it("is checked again by the server actions, not only by the list of tools", async () => {
    const ana = { workspaceId: "ws-ana", userId: "ana", role: "owner" as const, demo: false };
    const readOnly = await runAsAgent({ ...ana, agent: { canWrite: false } }, () => createClient(client));
    expect(readOnly).toMatchObject({ ok: false, error: expect.stringContaining("solo lectura") });

    const agent = { ...ana, agent: { canWrite: true } };
    const profile = { name: "Ana", nif: "", address: "", email: "", phone: "", region: "canarias" as const };
    const actions: (() => Promise<ActionResult<unknown>>)[] = [
      () => createAgentToken({ name: "Otra", scope: "write", days: 365 }),
      () => revokeAgentToken("x"),
      () => updateProfile(profile),
      () => saveOnboarding({ ...profile, nif: "00000000T", address: "Calle 1", firstInvoiceNumber: "" }),
    ];
    for (const action of actions) {
      expect(await runAsAgent(agent, action)).toMatchObject({ ok: false, error: expect.stringContaining("Hazlo en la web") });
    }
    // With billing on, someone signed in would go on to Stripe; an agent is sent away first.
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_not_a_real_key");
    await expect(runAsAgent(agent, () => startCheckout(new FormData()))).rejects.toMatchObject({
      digest: expect.stringMatching(/;\/app;/),
    });
    expect(state.insert).not.toHaveBeenCalled();
  });

  it("does not leave anything behind for later requests", async () => {
    await callMcp(handleAgentRequest, addToken(), "tools/list");
    await expect(getCurrentWorkspace()).rejects.toThrow("NEXT_REDIRECT");
  });

  it("explains invalid arguments and hides unexpected errors", async () => {
    const bad = await callTool(handleAgentRequest, addToken(), "create_client", { name: "C", email: "no-es-un-email" });
    expect(bad.text).toContain("Email no válido");

    vi.spyOn(console, "error").mockImplementation(() => {});
    state.insert.mockRejectedValueOnce(new Error("insert into `clients` at 10.0.0.1"));
    const broken = await callTool(handleAgentRequest, addToken(), "create_client", { name: "Cliente" });
    expect(broken.isError).toBe(true);
    expect(broken.text).not.toContain("clients");
  });
});
