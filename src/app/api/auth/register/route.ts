import { NextRequest, NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";
import {
  createUserSession,
  hashPassword,
  sanitizeUser,
  setSessionCookie,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError } from "@/lib/api-helpers";
import { registerSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    if (!isDatabaseConfigured()) {
      return jsonError(
        "Database is not configured yet. Connect Neon Postgres in Vercel Integrations first.",
        503,
        { code: "DB_NOT_CONFIGURED" }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.parse(body);

    await ensureSchema();
    const db = getDb();

    const conditions = [];
    if (parsed.email) conditions.push(eq(users.email, parsed.email));
    if (parsed.phone) conditions.push(eq(users.phone, parsed.phone));

    if (conditions.length > 0) {
      const existing = await db
        .select({ id: users.id, email: users.email, phone: users.phone })
        .from(users)
        .where(conditions.length === 1 ? conditions[0] : or(...conditions))
        .limit(1);

      if (existing.length > 0) {
        return jsonError(
          "An account with this email or phone number already exists.",
          409,
          { code: "DUPLICATE_ACCOUNT" }
        );
      }
    }

    const passwordHash = await hashPassword(parsed.password);
    const activeMode = parsed.role === "buyer_investor" ? parsed.activeMode : "buyer";
    const hasNidSubmission = Boolean(parsed.nidNumber && parsed.nidDocumentBase64);

    if (parsed.nidDocumentBase64 && parsed.nidDocumentBase64.length > 14_000_000) {
      return jsonError("NID document must be 10 MB or smaller.", 400);
    }

    const [created] = await db
      .insert(users)
      .values({
        name: parsed.name,
        email: parsed.email ?? null,
        phone: parsed.phone ?? null,
        passwordHash,
        role: parsed.role,
        activeMode,
        accountStatus: hasNidSubmission ? "pending_review" : "active",
      })
      .returning();

    const { token, expiresAt } = await createUserSession(
      created.id,
      req.headers.get("user-agent")
    );
    await setSessionCookie(token, expiresAt);

    await recordAuditLog({
      actorId: created.id,
      actorRole: created.role,
      action: hasNidSubmission ? "user.registered_pending_nid" : "user.registered",
      entityType: "user",
      entityId: created.id,
      changeSummary: hasNidSubmission
        ? `Registered ${created.role} (${created.email ?? created.phone}) with NID document "${parsed.nidDocumentName ?? "nid"}" pending admin verification`
        : `Registered ${created.role} account (${created.email ?? created.phone})`,
    });

    return NextResponse.json(
      { user: sanitizeUser(created), verificationPending: hasNidSubmission },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
