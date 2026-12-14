import { describe, expect, it } from "vitest";
import {
  filterPublicContact,
  hashOpaqueToken,
  hashPassword,
  hasRoleAccess,
  isReauthFresh,
  REAUTH_TTL_MS,
  verifyPassword,
} from "@/lib/auth";
import type { UserRecord } from "@/db/schema";

const SAMPLE_USER: UserRecord = {
  id: "u-1",
  name: "Saika Tasfi Sattar",
  email: "saika@example.com",
  phone: "+8801712345678",
  emailVerified: true,
  phoneVerified: true,
  passwordHash: "hashed",
  role: "seller",
  activeMode: "buyer",
  accountStatus: "active",
  contactVisibility: "enquiries_only",
  showPhoneInEnquiries: true,
  showEmailInEnquiries: false,
  deletedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("Password hashing & session re-auth (AUTH-02, AUTH-05)", () => {
  it("hashes passwords with bcrypt salt and verifies properly", async () => {
    const h1 = await hashPassword("StrongPass#2026");
    const h2 = await hashPassword("StrongPass#2026");
    expect(h1).not.toBe("StrongPass#2026");
    expect(h1).not.toBe(h2);
    expect(await verifyPassword("StrongPass#2026", h1)).toBe(true);
    expect(await verifyPassword("WrongPass", h1)).toBe(false);
  });

  it("hashes opaque session tokens deterministically", () => {
    const a = hashOpaqueToken("sample-token");
    const b = hashOpaqueToken("sample-token");
    expect(a).toBe(b);
    expect(a).not.toBe("sample-token");
  });

  it("expires re-auth freshness after REAUTH_TTL_MS", () => {
    const now = new Date();
    const fresh = new Date(now.getTime() - 5 * 60 * 1000);
    const stale = new Date(now.getTime() - REAUTH_TTL_MS - 1000);
    expect(isReauthFresh(fresh, now)).toBe(true);
    expect(isReauthFresh(stale, now)).toBe(false);
  });
});

describe("RBAC and contact privacy (AUTH-03, AUTH-04)", () => {
  it("enforces role membership", () => {
    expect(hasRoleAccess("seller", ["buyer_investor", "admin_reviewer"])).toBe(false);
    expect(hasRoleAccess("buyer_investor", ["buyer_investor", "admin_reviewer"])).toBe(
      true
    );
  });

  it("hides contact details from strangers and respects per-channel toggles", () => {
    expect(filterPublicContact(null, SAMPLE_USER)).toEqual({
      name: "Saika Tasfi Sattar",
      email: null,
      phone: null,
      visibility: "enquiries_only",
    });

    expect(
      filterPublicContact(
        { id: "u-2", role: "buyer_investor" },
        SAMPLE_USER,
        { hasAnyEnquiry: true }
      )
    ).toEqual({
      name: "Saika Tasfi Sattar",
      email: null,
      phone: "+8801712345678",
      visibility: "enquiries_only",
    });

    expect(
      filterPublicContact({ id: "u-admin", role: "admin_reviewer" }, SAMPLE_USER)
    ).toEqual({
      name: "Saika Tasfi Sattar",
      email: "saika@example.com",
      phone: "+8801712345678",
      visibility: "enquiries_only",
    });
  });
});
