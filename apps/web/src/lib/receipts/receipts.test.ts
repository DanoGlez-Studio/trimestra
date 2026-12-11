import { describe, expect, it } from "vitest";
import { sniffReceiptType } from "./files";

describe("receipt files", () => {
  it("knows the type by its content, not by its name", () => {
    const bytes = (...values: number[]) => Uint8Array.from([...values, ...new Array(12).fill(0)]);
    expect(sniffReceiptType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffReceiptType(bytes(0x89, 0x50, 0x4e, 0x47))).toBe("image/png");
    expect(sniffReceiptType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(sniffReceiptType(new TextEncoder().encode("%PDF-1.7\n"))).toBe("application/pdf");
    expect(sniffReceiptType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffReceiptType(new TextEncoder().encode("<html>"))).toBeNull();
  });
});
