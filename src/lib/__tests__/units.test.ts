import { describe, expect, it } from "vitest";
import { computeEffectiveBudgetMax, fromSqft, toSqft } from "@/lib/units";

describe("Bangladesh land unit normalization (DAT-02, LST-03, BUY-01)", () => {
  it("converts katha, bigha, decimal, acre, and sqft accurately", () => {
    expect(toSqft(5, "katha")).toBe(3600);
    expect(toSqft(1, "bigha")).toBe(14400);
    expect(toSqft(10, "decimal")).toBe(4356);
    expect(toSqft(1, "acre")).toBe(43560);
    expect(toSqft(2500, "sqft")).toBe(2500);
  });

  it("converts square feet back to katha cleanly", () => {
    expect(fromSqft(3600, "katha")).toBe(5);
  });

  it("rejects negative sizes", () => {
    expect(() => toSqft(-1, "katha")).toThrow();
  });
});

describe("Budget tolerance calculation (BUY-04)", () => {
  it("keeps exact max budget when tolerance is disabled", () => {
    expect(computeEffectiveBudgetMax(10_000_000, false, 15)).toBe(10_000_000);
  });

  it("applies percentage tolerance only when explicitly enabled", () => {
    expect(computeEffectiveBudgetMax(10_000_000, true, 10)).toBe(11_000_000);
  });
});
