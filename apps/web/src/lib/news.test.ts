import { toISODate, parseISODate } from "@trimestra/core";
import { describe, expect, it } from "vitest";
import { LATEST_NEWS_ID, NEWS } from "./news";

describe("news", () => {
  it("has unique ids, so a new entry always turns on the unread dot", () => {
    expect(new Set(NEWS.map((entry) => entry.id)).size).toBe(NEWS.length);
  });

  it("uses real ISO dates and lists the newest entry first", () => {
    const dates = NEWS.map((entry) => entry.date);
    for (const date of dates) expect(toISODate(parseISODate(date))).toBe(date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(LATEST_NEWS_ID).toBe(NEWS[0].id);
  });

  it("describes at least one change per entry", () => {
    for (const entry of NEWS) expect(entry.changes.length).toBeGreaterThan(0);
  });
});
