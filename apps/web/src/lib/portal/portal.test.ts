import { describe, expect, it } from "vitest";
import { portalLink } from "@/components/portal/theme";
import { hashPortalToken, isPortalToken, newPortalToken } from "./tokens";

describe("portal tokens", () => {
  it("are random, recognisable and stored hashed", () => {
    const token = newPortalToken();
    expect(isPortalToken(token)).toBe(true);
    expect(newPortalToken()).not.toBe(token);
    expect(hashPortalToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(["", "abc", `${token}=`, "../../etc/passwd"].some(isPortalToken)).toBe(false);
  });
});

it("puts the sample client in portal links only in the demo", () => {
  expect(portalLink("/portal/documentos", "")).toBe("/portal/documentos");
  expect(portalLink("/portal/documentos", "", "tab=presupuestos")).toBe("/portal/documentos?tab=presupuestos");
  expect(portalLink("/portal/documentos", "cliente=c2", "tab=recibos")).toBe("/portal/documentos?cliente=c2&tab=recibos");
});
