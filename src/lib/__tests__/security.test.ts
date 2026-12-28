import { describe, expect, it } from "vitest";
import { signDocumentAccess, verifyDocumentSignature } from "@/lib/signed-urls";
import { checkRateLimit } from "@/lib/rate-limit";

describe("Signed private document URLs (LST-05, NFR-06)", () => {
  it("accepts valid signature and rejects tampered or wrong-viewer signatures", () => {
    const signed = signDocumentAccess("doc-123", "viewer-1", 300);
    expect(
      verifyDocumentSignature("doc-123", "viewer-1", String(signed.exp), signed.sig)
    ).toBe(true);
    expect(
      verifyDocumentSignature("doc-123", "viewer-2", String(signed.exp), signed.sig)
    ).toBe(false);
    expect(
      verifyDocumentSignature("doc-999", "viewer-1", String(signed.exp), signed.sig)
    ).toBe(false);
    expect(
      verifyDocumentSignature("doc-123", "viewer-1", String(signed.exp - 1000), signed.sig)
    ).toBe(false);
  });
});

describe("Enquiry rate limiter (ENQ-04)", () => {
  it("blocks requests exceeding maxRequests inside the time window", () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, { maxRequests: 2, windowMs: 10_000 }).allowed).toBe(true);
    expect(checkRateLimit(key, { maxRequests: 2, windowMs: 10_000 }).allowed).toBe(true);
    const third = checkRateLimit(key, { maxRequests: 2, windowMs: 10_000 });
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
  });
});
