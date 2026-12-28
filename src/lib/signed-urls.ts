import crypto from "node:crypto";

const DEFAULT_TTL_SECONDS = 15 * 60; // 15 minutes

function getSigningSecret(): string {
  const envSecret = process.env.AUTH_SECRET;
  if (envSecret && envSecret.length >= 16) return envSecret;
  if (process.env.DATABASE_URL) {
    return crypto
      .createHash("sha256")
      .update(`jomi360-doc-sign-v1:${process.env.DATABASE_URL}`)
      .digest("hex");
  }
  return "jomi360-local-doc-signing-secret";
}

export function signDocumentAccess(
  docId: string,
  viewerId: string,
  ttlSeconds: number = DEFAULT_TTL_SECONDS
): { exp: number; sig: string; url: string } {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${docId}:${viewerId}:${exp}`;
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  const url = `/api/documents/${encodeURIComponent(docId)}?exp=${exp}&sig=${encodeURIComponent(
    sig
  )}`;
  return { exp, sig, url };
}

export function verifyDocumentSignature(
  docId: string,
  viewerId: string,
  expStr: string | null,
  sigStr: string | null
): boolean {
  if (!expStr || !sigStr) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${docId}:${viewerId}:${exp}`;
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sigStr));
  } catch {
    return false;
  }
}
