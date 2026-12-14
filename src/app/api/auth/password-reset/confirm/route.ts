import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { sessions, users, verificationCodes } from "@/db/schema";
import { hashOpaqueToken, hashPassword } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError } from "@/lib/api-helpers";
import { parseIdentifier, passwordResetConfirmSchema } from "@/lib/validation";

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
    const parsed = passwordResetConfirmSchema.parse(body);
    const identifier = parseIdentifier(parsed.identifier);

    await ensureSchema();
    const db = getDb();

    const [user] = await db
      .select()
      .from(users)
      .where(
        identifier.kind === "email"
          ? eq(users.email, identifier.value)
          : eq(users.phone, identifier.value)
      )
      .limit(1);

    if (!user || user.accountStatus === "deleted") {
      return jsonError("Invalid or expired reset code.", 400, {
        code: "INVALID_RESET_CODE",
      });
    }

    const expectedHash = hashOpaqueToken(
      `password_reset:${identifier.value}:${parsed.code}`
    );
    const now = new Date();

    const [tokenRow] = await db
      .select()
      .from(verificationCodes)
      .where(
        and(
          eq(verificationCodes.userId, user.id),
          eq(verificationCodes.purpose, "password_reset"),
          eq(verificationCodes.destination, identifier.value),
          eq(verificationCodes.codeHash, expectedHash),
          isNull(verificationCodes.usedAt),
          gt(verificationCodes.expiresAt, now)
        )
      )
      .orderBy(desc(verificationCodes.createdAt))
      .limit(1);

    if (!tokenRow) {
      return jsonError("Invalid or expired reset code.", 400, {
        code: "INVALID_RESET_CODE",
      });
    }

    const newPasswordHash = await hashPassword(parsed.newPassword);

    await db
      .update(users)
      .set({
        passwordHash: newPasswordHash,
        updatedAt: now,
        ...(identifier.kind === "email" ? { emailVerified: true } : { phoneVerified: true }),
      })
      .where(eq(users.id, user.id));

    await db
      .update(verificationCodes)
      .set({ usedAt: now })
      .where(eq(verificationCodes.id, tokenRow.id));

    // Revoke active sessions so stolen cookies are invalidated
    await db.delete(sessions).where(eq(sessions.userId, user.id));

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "user.password_reset",
      entityType: "user",
      entityId: user.id,
      changeSummary: `Password reset via ${identifier.kind}`,
    });

    return NextResponse.json({
      ok: true,
      message: "Password updated. Please sign in with your new password.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
