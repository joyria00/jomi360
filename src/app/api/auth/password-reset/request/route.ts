import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { users, verificationCodes } from "@/db/schema";
import {
  generateSixDigitCode,
  hashOpaqueToken,
  isDemoVerificationEnabled,
} from "@/lib/auth";
import { handleApiError, jsonError } from "@/lib/api-helpers";
import { parseIdentifier, passwordResetRequestSchema } from "@/lib/validation";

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
    const parsed = passwordResetRequestSchema.parse(body);

    let identifier: { kind: "email" | "phone"; value: string };
    try {
      identifier = parseIdentifier(parsed.identifier);
    } catch {
      return NextResponse.json({
        ok: true,
        message: "If an eligible account exists, a reset code has been issued.",
      });
    }

    await ensureSchema();
    const db = getDb();

    const rows = await db
      .select()
      .from(users)
      .where(
        identifier.kind === "email"
          ? eq(users.email, identifier.value)
          : eq(users.phone, identifier.value)
      )
      .limit(1);

    const user = rows[0];
    if (!user || user.accountStatus === "deleted") {
      return NextResponse.json({
        ok: true,
        message: "If an eligible account exists, a reset code has been issued.",
      });
    }

    // AUTH-06: require verified email or phone (in pilot demo mode, allow verifying or resetting if contact matches).
    const isVerified =
      identifier.kind === "email" ? user.emailVerified : user.phoneVerified;
    if (!isVerified && !isDemoVerificationEnabled()) {
      return jsonError(
        `This ${identifier.kind} has not been verified yet. Verify it in your profile before resetting your password.`,
        400,
        { code: "CONTACT_NOT_VERIFIED" }
      );
    }

    const code = generateSixDigitCode();
    const codeHash = hashOpaqueToken(`password_reset:${identifier.value}:${code}`);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Invalidate previous unused reset codes for this user
    await db
      .update(verificationCodes)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(verificationCodes.userId, user.id),
          eq(verificationCodes.purpose, "password_reset"),
          isNull(verificationCodes.usedAt)
        )
      );

    await db.insert(verificationCodes).values({
      userId: user.id,
      purpose: "password_reset",
      channel: identifier.kind,
      destination: identifier.value,
      codeHash,
      expiresAt,
    });

    return NextResponse.json({
      ok: true,
      channel: identifier.kind,
      message: "Reset code generated (valid for 15 minutes).",
      ...(isDemoVerificationEnabled() ? { demoCode: code } : {}),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
