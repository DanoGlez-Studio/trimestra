import { describe, expect, it } from "vitest";
import { cleanLoginCode, loginCodeError } from "./login-code";

describe("login code", () => {
  it.each([
    ["123 456", "123456"],
    [" 012345\n", "012345"],
    ["1234567", "123456"],
    ["abc", ""],
  ])("cleans %j", (typed, expected) => {
    expect(cleanLoginCode(typed)).toBe(expected);
  });

  it("tells a wrong code from an expired one and from going too fast", () => {
    expect(loginCodeError({ status: 401, code: "INVALID_CODE" })).toContain("no es correcto");
    expect(loginCodeError({ status: 400, code: "OTP_HAS_EXPIRED" })).toContain("caducado");
    expect(loginCodeError({ status: 429 })).toContain("Espera");
    expect(loginCodeError({ status: 500 })).toContain("Inténtalo de nuevo");
  });
});
