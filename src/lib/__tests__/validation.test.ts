import { describe, expect, it } from "vitest";
import {
  buyerRequirementSchema,
  normalizePhone,
  parseIdentifier,
  registerSchema,
} from "@/lib/validation";

describe("Phone & identifier normalization (AUTH-01)", () => {
  it("normalizes Bangladesh mobile numbers to +880 format", () => {
    expect(normalizePhone("01712345678")).toBe("+8801712345678");
    expect(normalizePhone("8801712-345678")).toBe("+8801712345678");
    expect(normalizePhone("+8801812345678")).toBe("+8801812345678");
  });

  it("distinguishes email vs phone login identifiers", () => {
    expect(parseIdentifier("Joyria@Example.COM")).toEqual({
      kind: "email",
      value: "joyria@example.com",
    });
    expect(parseIdentifier("01712345678")).toEqual({
      kind: "phone",
      value: "+8801712345678",
    });
  });
});

describe("Registration validation & privilege escalation guard (AUTH-03, NFR-04)", () => {
  it("rejects self-registration as admin_reviewer", () => {
    const res = registerSchema.safeParse({
      name: "Test User",
      email: "test@example.com",
      password: "Password123!",
      role: "admin_reviewer",
    });
    expect(res.success).toBe(false);
  });

  it("requires at least email or phone", () => {
    const res = registerSchema.safeParse({
      name: "Test User",
      password: "Password123!",
      role: "buyer_investor",
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid phone-only registration", () => {
    const res = registerSchema.safeParse({
      name: "Test Buyer",
      phone: "01712345678",
      password: "Password123!",
      role: "buyer_investor",
      activeMode: "investor",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.phone).toBe("+8801712345678");
      expect(res.data.activeMode).toBe("investor");
    }
  });
});

describe("Buyer requirement validation (BUY-01..BUY-04)", () => {
  it("rejects min budget greater than max budget", () => {
    const res = buyerRequirementSchema.safeParse({
      title: "Uttara Plot",
      budgetMinBdt: 20_000_000,
      budgetMaxBdt: 10_000_000,
      preferredAreas: ["Uttara (Sectors 10–18)"],
      plotSizeMin: 3,
      plotSizeMax: 5,
      plotSizeUnit: "katha",
      landType: "residential",
      intendedUse: "self_home",
    });
    expect(res.success).toBe(false);
  });

  it("rejects tolerance above 25%", () => {
    const res = buyerRequirementSchema.safeParse({
      title: "Uttara Plot",
      budgetMaxBdt: 15_000_000,
      budgetToleranceEnabled: true,
      budgetTolerancePct: 40,
      preferredAreas: ["Uttara (Sectors 10–18)"],
      plotSizeMin: 3,
      plotSizeMax: 5,
      plotSizeUnit: "katha",
      landType: "residential",
      intendedUse: "self_home",
    });
    expect(res.success).toBe(false);
  });
});
