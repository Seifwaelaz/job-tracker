import { describe, expect, it } from "vitest";
import {
  applicationInputSchema,
  fieldErrors,
  listFiltersSchema,
  signupSchema,
} from "@/lib/validation";

describe("applicationInputSchema", () => {
  it("normalizes empty optional form fields to null", () => {
    const parsed = applicationInputSchema.parse({
      company: "  Acme  ",
      role: "Engineer",
      url: "",
      location: "",
      salaryMin: "",
      salaryMax: "",
      appliedOn: "",
    });
    expect(parsed).toMatchObject({
      company: "Acme",
      url: null,
      location: null,
      salaryMin: null,
      salaryMax: null,
      appliedOn: null,
      status: "wishlist",
      notes: "",
    });
  });

  it("coerces numeric strings from forms", () => {
    const parsed = applicationInputSchema.parse({
      company: "A",
      role: "B",
      salaryMin: "50000",
      salaryMax: "70000",
    });
    expect(parsed.salaryMin).toBe(50000);
    expect(parsed.salaryMax).toBe(70000);
  });

  it("rejects a salary range where min > max", () => {
    const result = applicationInputSchema.safeParse({
      company: "A",
      role: "B",
      salaryMin: 90000,
      salaryMax: 50000,
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(fieldErrors(result.error)).toHaveProperty("salaryMax");
  });

  it("rejects a decimal salary and a negative salary", () => {
    const result1 = applicationInputSchema.safeParse({
      company: "A",
      role: "B",
      salaryMin: "12.5",
      salaryMax: "20",
    });

    const result2 = applicationInputSchema.safeParse({
      company: "A",
      role: "B",
      salaryMin: "-5",
      salaryMax: "25000",
    });
    expect(result1.success).toBe(false);
    if (!result1.success) expect(fieldErrors(result1.error)).toHaveProperty("salaryMin");

    expect(result2.success).toBe(false);
    if (!result2.success) expect(fieldErrors(result2.error)).toHaveProperty("salaryMin");
  });

  it("rejects an applied date on a wishlist job", () => {
    const wishlist = applicationInputSchema.safeParse({
      company: "A",
      role: "B",
      status: "wishlist",
      appliedOn: "2026-12-01",
    });
    expect(wishlist.success).toBe(false);
    if (!wishlist.success) expect(Object.keys(fieldErrors(wishlist.error))).toEqual(["appliedOn"]);

    const applied = applicationInputSchema.safeParse({
      company: "A",
      role: "B",
      status: "applied",
      appliedOn: "2026-12-01",
    });
    expect(applied.success).toBe(true);
  });

  it("rejects invalid URLs, dates and statuses", () => {
    const result = applicationInputSchema.safeParse({
      company: "A",
      role: "B",
      url: "not a url",
      appliedOn: "2026-13-45",
      status: "ghosted",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(Object.keys(fieldErrors(result.error)).sort()).toEqual(["appliedOn", "status", "url"]);
    }
  });
});

describe("signupSchema", () => {
  it("lowercases email and enforces password rules", () => {
    expect(signupSchema.parse({ name: "A", email: "A@B.COM", password: "abcdefg1" }).email).toBe(
      "a@b.com",
    );
    expect(
      signupSchema.safeParse({ name: "A", email: "a@b.com", password: "short1" }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({ name: "A", email: "a@b.com", password: "nodigitshere" }).success,
    ).toBe(false);
  });
});

describe("listFiltersSchema", () => {
  it("drops invalid filters instead of failing the page", () => {
    expect(listFiltersSchema.parse({ status: "bogus", q: "acme" })).toEqual({
      status: undefined,
      q: "acme",
    });
  });
});
