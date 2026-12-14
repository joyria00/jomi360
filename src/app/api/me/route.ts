import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne, or } from "drizzle-orm";
import { getDb } from "@/db";
import { buyerRequirements, sessions, users } from "@/db/schema";
import { clearSessionCookie, sanitizeUser, verifyPassword } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireDbAndAuth } from "@/lib/api-helpers";
import { deleteAccountSchema, profileUpdateSchema } from "@/lib/validation";

export async function GET() {
  try {
    const authRes = await requireDbAndAuth();
    if (!authRes.ok) return authRes.response;
    return NextResponse.json(authRes.auth);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const authRes = await requireDbAndAuth();
    if (!authRes.ok) return authRes.response;

    const body = await req.json();
    const parsed = profileUpdateSchema.parse(body);

    const db = getDb();
    const currentId = authRes.auth.user.id;

    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, currentId))
      .limit(1);

    if (!existingUser) {
      return jsonError("User not found.", 404);
    }

    const dupConditions = [];
    if (parsed.email) dupConditions.push(eq(users.email, parsed.email));
    if (parsed.phone) dupConditions.push(eq(users.phone, parsed.phone));

    if (dupConditions.length > 0) {
      const duplicate = await db
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            ne(users.id, currentId),
            dupConditions.length === 1 ? dupConditions[0] : or(...dupConditions)
          )
        )
        .limit(1);

      if (duplicate.length > 0) {
        return jsonError(
          "Another account already uses that email or phone number.",
          409,
          { code: "DUPLICATE_CONTACT" }
        );
      }
    }

    const emailChanged = (parsed.email ?? null) !== existingUser.email;
    const phoneChanged = (parsed.phone ?? null) !== existingUser.phone;

    const [updated] = await db
      .update(users)
      .set({
        name: parsed.name,
        email: parsed.email ?? null,
        phone: parsed.phone ?? null,
        emailVerified: emailChanged ? false : existingUser.emailVerified,
        phoneVerified: phoneChanged ? false : existingUser.phoneVerified,
        activeMode:
          existingUser.role === "buyer_investor" && parsed.activeMode
            ? parsed.activeMode
            : existingUser.activeMode,
        contactVisibility: parsed.contactVisibility,
        showPhoneInEnquiries: parsed.showPhoneInEnquiries,
        showEmailInEnquiries: parsed.showEmailInEnquiries,
        updatedAt: new Date(),
      })
      .where(eq(users.id, currentId))
      .returning();

    await recordAuditLog({
      actorId: currentId,
      actorRole: updated.role,
      action: "user.profile_updated",
      entityType: "user",
      entityId: currentId,
      changeSummary: `Updated profile (visibility: ${updated.contactVisibility}, mode: ${updated.activeMode})`,
    });

    return NextResponse.json({ user: sanitizeUser(updated) });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * NFR-07: Account & data deletion while retaining immutable audit logs.
 */
export async function DELETE(req: NextRequest) {
  try {
    const authRes = await requireDbAndAuth();
    if (!authRes.ok) return authRes.response;

    const body = await req.json();
    const parsed = deleteAccountSchema.parse(body);

    const db = getDb();
    const userId = authRes.auth.user.id;
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      return jsonError("User not found.", 404);
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      return jsonError("Incorrect password.", 401, {
        code: "INVALID_CREDENTIALS",
      });
    }

    const now = new Date();
    await db.delete(buyerRequirements).where(eq(buyerRequirements.buyerId, userId));
    await db.delete(sessions).where(eq(sessions.userId, userId));
    await db
      .update(users)
      .set({
        name: "Deleted User",
        email: null,
        phone: null,
        emailVerified: false,
        phoneVerified: false,
        accountStatus: "deleted",
        deletedAt: now,
        updatedAt: now,
      })
      .where(eq(users.id, userId));

    await recordAuditLog({
      actorId: userId,
      actorRole: user.role,
      action: "user.deleted",
      entityType: "user",
      entityId: userId,
      changeSummary: "Account anonymized and personal requirements deleted per NFR-07",
    });

    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
