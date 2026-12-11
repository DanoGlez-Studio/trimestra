import { describe, expect, it } from "vitest";
import { dueOccurrence, nextOccurrence, reminderDue } from "./schedule";

describe("schedule", () => {
  it("keeps the day of the month, or the last day when the month is shorter", () => {
    expect(nextOccurrence("2026-01-31", "monthly", 31)).toBe("2026-02-28");
    expect(nextOccurrence("2026-02-28", "monthly", 31)).toBe("2026-03-31");
    expect(nextOccurrence("2026-11-15", "quarterly", 15)).toBe("2027-02-15");
    expect(nextOccurrence("2028-02-29", "yearly", 29)).toBe("2029-02-28");
  });

  it("makes only the latest missed one", () => {
    expect(dueOccurrence("2026-12-12", "2026-12-11", "monthly", 12)).toBeNull();
    expect(dueOccurrence("2026-12-11", "2026-12-11", "monthly", 11)).toEqual({ date: "2026-12-11", following: "2027-01-11" });
    expect(dueOccurrence("2026-09-01", "2026-12-11", "monthly", 1)).toEqual({ date: "2026-12-01", following: "2027-01-01" });
  });
});

describe("reminders", () => {
  const settings = { since: "2026-12-01", before: 3, after: 7 };
  const invoice = (dueDate: string | null, extra = {}) => ({
    dueDate,
    due: 1000,
    displayStatus: "issued" as const,
    client: { id: "c", name: "C", kind: "company" as const, nif: "", email: "c@example.test", address: "" },
    ...extra,
  });

  it("writes before the due date and after the delay, never otherwise", () => {
    expect(reminderDue(invoice("2026-12-14"), "2026-12-11", settings)).toBe("before");
    expect(reminderDue(invoice("2026-12-15"), "2026-12-11", settings)).toBeNull();
    expect(reminderDue(invoice("2026-12-04"), "2026-12-11", settings)).toBe("after");
    expect(reminderDue(invoice("2026-12-05"), "2026-12-11", settings)).toBeNull();
  });

  it("leaves alone old, paid, void and draft invoices and clients without email", () => {
    expect(reminderDue(invoice("2026-11-20"), "2026-12-11", settings)).toBeNull();
    expect(reminderDue(invoice("2026-12-04", { due: 0 }), "2026-12-11", settings)).toBeNull();
    expect(reminderDue(invoice("2026-12-04", { displayStatus: "void" }), "2026-12-11", settings)).toBeNull();
    expect(reminderDue(invoice(null), "2026-12-11", settings)).toBeNull();
    expect(
      reminderDue(invoice("2026-12-04", { client: { ...invoice(null).client, email: " " } }), "2026-12-11", settings),
    ).toBeNull();
  });
});
