import { describe, expect, it } from "vitest";
import { resolveAppliedOn, toIsoDate } from "@/lib/applied-date";

const today = "2026-12-10";

describe("toIsoDate", () => {
  it("formats the local calendar date with zero padding", () => {
    expect(toIsoDate(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("formats the local calendar date with zero padding when given a two digit month", () => {
    expect(toIsoDate(new Date(2026, 11, 25, 23, 59))).toBe("2026-12-25");
  });
});

describe("resolveAppliedOn", () => {
  it("never gives a wishlist job a date", () => {
    expect(resolveAppliedOn({ from: null, to: "wishlist", date: "2026-12-01", today })).toBeNull();
    expect(
      resolveAppliedOn({ from: "applied", to: "wishlist", date: "2026-12-01", today }),
    ).toBeNull();
  });

  it("dates a new job past the wishlist today, unless a date is given", () => {
    expect(resolveAppliedOn({ from: null, to: "applied", date: null, today })).toBe(today);
    expect(resolveAppliedOn({ from: null, to: "interviewing", date: "2026-11-20", today })).toBe(
      "2026-11-20",
    );
  });

  it("dates a job today when it leaves the wishlist without a date", () => {
    expect(resolveAppliedOn({ from: "wishlist", to: "applied", date: null, today })).toBe(today);
  });

  it("leaves other jobs' dates alone, even a missing one", () => {
    expect(resolveAppliedOn({ from: "applied", to: "offer", date: "2026-11-20", today })).toBe(
      "2026-11-20",
    );
    expect(resolveAppliedOn({ from: "offer", to: "offer", date: null, today })).toBeNull();
  });
});
