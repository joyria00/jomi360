import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users, verificationCodes } from "@/db/schema";
import {
  generateSixDigitCode,
  hashOpaqueToken,
  isDemoVerificationEnabled,
  sanitizeUser,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireDbAndAuth } from "@/lib/api-helpers";

const verifyActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("send"),
    channel: z.enum(["email", "phone"]),
  }),
  z.object({
    action: z.literal("confirm"),
    channel: z.enum(["email", "phone"]),
    code: z.string().regex(/^\d{6}$/, "Code must be 6 digits."),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const authRes = await requireDbAndAuth();
    if (!authRes.ok) return authRes.response;

    const body = await req.json();
    const parsed = verifyActionSchema.parse(body);

    const db = getDb();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, authRes.auth.user.id))
      .limit(1);

    if (!user) {
      return jsonError("User not found.", 404);
    }

    const destination = parsed.channel === "email" ? user.email : user.phone;
    if (!destination) {
      return jsonError(`No ${parsed.channel} is saved on your profile.`, 400);
    }

    const purpose = parsed.channel === "email" ? "verify_email" : "verify_phone";

    if (parsed.action === "send") {
      const code = generateSixDigitCode();
      const codeHash = hashOpaqueToken(`${purpose}:${destination}:${code}`);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await db
        .update(verificationCodes)
        .set({ usedAt: new Date() })
        .where(
          and(
            eq(verificationCodes.userId, user.id),
            eq(verificationCodes.purpose, purpose),
            isNull(verificationCodes.usedAt)
          )
        );

      await db.insert(verificationCodes).values({
        userId: user.id,
        purpose,
        channel: parsed.channel,
        destination,
        codeHash,
        expiresAt,
      });

      return NextResponse.json({
        ok: true,
        channel: parsed.channel,
        ...(isDemoVerificationEnabled() ? { demoCode: code } : {}),
      });
    }

    const expectedHash = hashOpaqueToken(`${purpose}:${destination}:${parsed.code}`);
    const now = new Date();
    const [match] = await db
      .select()
      .from(verificationCodes)
      .where(
        and(
          eq(verificationCodes.userId, user.id),
          eq(verificationCodes.purpose, purpose),
          eq(verificationCodes.destination, destination),
          eq(verificationCodes.codeHash, expectedHash),
          isNull(verificationCodes.usedAt),
          gt(verificationCodes.expiresAt, now)
        )
      )
      .orderBy(desc(verificationCodes.createdAt))
      .limit(1);

    if (!match) {
      return jsonError("Invalid or expired verification code.", 400);
    }

    await db
      .update(verificationCodes)
      .set({ usedAt: now })
      .where(eq(verificationCodes.id, match.id));

    const [updated] = await db
      .update(users)
      .set({
        ...(parsed.channel === "email"
          ? { emailVerified: true }
          : { phoneVerified: true }),
        updatedAt: now,
      })
      .where(eq(users.id, user.id))
      .returning();

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: `user.${parsed.channel}_verified`,
      entityType: "user",
      entityId: user.id,
      changeSummary: `Verified ${parsed.channel}`,
    });

    return NextResponse.json({ user: sanitizeUser(updated) });
  } catch (err) {
    return handleApiError(err);
  }
}
