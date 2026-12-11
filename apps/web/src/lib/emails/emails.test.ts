import { describe, expect, it } from "vitest";
import { accentColors, contrast } from "./color";
import { describeDevice, formatMoment } from "./origin";
import {
  invoiceEmail,
  invoiceVoidedEmail,
  loginCodeEmail,
  loginLinkEmail,
  monthlySummaryEmail,
  paymentRegisteredEmail,
  type Sender,
} from "./templates";

const sender: Sender = {
  name: "Alex Rivero",
  nif: "00000000T",
  address: "C/ Ejemplo 12, 38001 Santa Cruz de Tenerife",
  email: "alex@example.com",
  phone: "600 000 000",
};

const invoice = {
  number: "0011-26",
  clientName: "Panadería Las Mercedes",
  date: "2026-11-29",
  dueDate: "2026-12-29",
  total: 114097,
  pdf: { name: "Factura-0011-26.pdf", bytes: 86016 },
};

describe("login link email", () => {
  const url = "https://example.com/api/auth/magic-link/verify?token=abc&callbackURL=%2F";
  const email = loginLinkEmail({ url, minutes: 15 });

  it("carries the link in both versions", () => {
    expect(email.text).toContain(url);
    expect(email.html).toContain(`href="${url.replace("&", "&amp;")}"`);
  });

  it("uses Trimestra's brand and sender", () => {
    expect(email.html).toContain("cid:trimestra-logo");
    expect(email.fromName).toBeUndefined();
  });

  it("rejects links that are not http(s)", () => {
    expect(() => loginLinkEmail({ url: "javascript:alert(1)", minutes: 15 })).toThrow();
  });
});

describe("login code email", () => {
  it("carries the code in both versions, but not where a locked phone shows it", () => {
    const email = loginCodeEmail({ code: "012345", minutes: 10, resetUrl: "https://example.com/recuperar" });
    expect(email.text).toContain("Código: 012345");
    expect(email.html).toContain(">012345</div>");
    expect(email.subject).not.toContain("012345");
  });
});

describe("invoice email", () => {
  it("is sent in the freelancer's name with the invoice data", () => {
    const email = invoiceEmail(sender, invoice);
    expect(email.fromName).toBe("Alex Rivero");
    expect(email.subject).toBe("Factura 0011-26 · 1.140,97 €");
    for (const version of [email.html, email.text]) {
      for (const value of ["1.140,97 €", "29/12/2026", "Factura-0011-26.pdf", "NIF 00000000T"]) {
        expect(version).toContain(value);
      }
    }
    expect(email.html).not.toContain("cid:");
  });

  it("only shows a button when there is somewhere to pay", () => {
    expect(invoiceEmail(sender, invoice).html).not.toContain("<a ");
    expect(invoiceEmail(sender, { ...invoice, payUrl: "https://example.com/p/1" }).html).toContain("Ver y pagar la factura");
  });

  it("leaves out what the profile or the invoice does not have", () => {
    const email = invoiceEmail({ ...sender, nif: "", address: "", email: "", phone: "" }, { ...invoice, dueDate: null });
    expect(email.text).not.toMatch(/NIF|Vence|responde a este correo|undefined|null/);
  });

  it("escapes user data", () => {
    const { html } = invoiceEmail({ ...sender, name: "<b>Alex</b>" }, { ...invoice, clientName: '<img src="x">' });
    expect(html).not.toContain("<b>Alex");
    expect(html).not.toContain('<img src="x">');
    expect(html).toContain("&lt;img src=&quot;x&quot;&gt;");
  });
});

describe("account emails", () => {
  it("tells partial payments from settled invoices", () => {
    const payment = { number: "0010-26", clientName: "Eventos Teno", amount: 60000, total: 120000, url: "https://example.com" };
    expect(paymentRegisteredEmail({ ...payment, paid: 60000 }).text).toContain("Cobrada en parte");
    expect(paymentRegisteredEmail({ ...payment, paid: 120000 }).text).not.toContain("en parte");
  });

  it("renders the chart without breaking on empty or negative months", () => {
    const { html } = monthlySummaryEmail({
      month: "diciembre",
      income: 0,
      expenses: 0,
      pending: 0,
      history: [{ label: "nov", value: -100 }, { label: "dic", value: 0 }],
      url: "https://example.com",
      unsubscribeUrl: "https://example.com/baja",
    });
    expect(html).not.toMatch(/NaN|height:-/);
    expect(html).toContain("Dejar de recibir este resumen");
  });
});

describe("freelancer colours", () => {
  it.each(["#6D28D9", "#FACC15", "#6EE7B7", "#FFFFFF", "#000000", "#777777"])("keeps %s readable", (accent) => {
    const colors = accentColors(accent, "#151922");
    // Mid greys do not reach 4.5:1 with white nor with ink: the best of both is above 4.3:1.
    expect(contrast(colors.foreground, colors.background)).toBeGreaterThanOrEqual(4.3);
    expect(contrast(colors.link, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.linkDark, "#151922")).toBeGreaterThanOrEqual(4.5);
  });

  it("ignores values that are not a colour", () => {
    const { html } = invoiceEmail({ ...sender, accent: 'red"><script>' }, invoice);
    expect(html).not.toContain("<script>");
    expect(html).toContain("#6D28D9");
  });
});

it("offers the portal with an invoice", () => {
  const email = invoiceEmail(sender, { ...invoice, portalUrl: "https://example.com/portal/enlace/x" });
  expect(email.html).toContain("Ver mis documentos");
  expect(email.text).toContain("tu portal");
  expect(invoiceEmail(sender, invoice).text).not.toContain("portal");
});

describe("invoice without portal", () => {
  it("gives the transfer details only when there is an IBAN and no online payment", () => {
    const withIban = { ...sender, iban: "ES00 0000" };
    expect(invoiceEmail(withIban, invoice).text).toContain("ES00 0000");
    expect(invoiceEmail(withIban, { ...invoice, payUrl: "https://example.com/p" }).text).not.toContain("ES00 0000");
    expect(invoiceEmail(sender, invoice).text).not.toContain("transferencia");
  });
});

describe("voided invoice", () => {
  it("only mentions a replacement when there is one", () => {
    const voided = { number: "0005-26", clientName: "Clínica Dental Anaga" };
    expect(invoiceVoidedEmail(sender, voided).text).not.toMatch(/sustituye|adjunt|undefined/);
    expect(invoiceVoidedEmail(sender, { ...voided, replacement: invoice }).subject).toBe(
      "Factura 0005-26 anulada · la sustituye la 0011-26",
    );
  });
});

describe("request origin", () => {
  it.each([
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0", "Edge en Windows"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15", "Safari en Mac"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1", "Chrome en iPhone"],
    ["curl/8.0", undefined],
    [null, undefined],
  ])("describes %s", (userAgent, expected) => {
    expect(describeDevice(userAgent)).toBe(expected);
  });

  it("shows peninsular time", () => {
    expect(formatMoment(new Date("2026-12-11T09:41:00Z"))).toBe("11/12/2026 · 10:41 (hora peninsular)");
  });
});
