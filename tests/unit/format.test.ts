import { describe, expect, it } from "vitest";
import { formatDate, formatPercent, formatSalary } from "@/lib/format";

describe("format helpers", () => {
  it("formats calendar dates without timezone drift", () => {
    expect(formatDate("2026-01-01")).toBe("Jan 1, 2026");
  });

  it("formats salary ranges compactly", () => {
    expect(formatSalary(50000, 70000)).toBe("50K–70K");
    expect(formatSalary(50000, null)).toBe("50K+");
    expect(formatSalary(null, 90000)).toBe("up to 90K");
    expect(formatSalary(null, null)).toBeNull();
  });

  it("formats ratios as percentages", () => {
    expect(formatPercent(1 / 3)).toBe("33%");
    expect(formatPercent(null)).toBe("—");
  });

  it("zero ratio is 0% not a dash", () => {
    expect(formatPercent(0)).toBe("0%");
  });
});
