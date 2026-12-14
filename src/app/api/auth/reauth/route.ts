import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { sessions, users } from "@/db/schema";
import { verifyPassword } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireDbAndAuth } from "@/lib/api-helpers";
import { reauthSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const authRes = await requireDbAndAuth();
    if (!authRes.ok) return authRes.response;

    const body = await req.json();
    const { password } = reauthSchema.parse(body);

    const db = getDb();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, authRes.auth.user.id))
      .limit(1);

    if (!user) {
      return jsonError("User not found.", 404);
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return jsonError("Incorrect password.", 401, {
        code: "INVALID_CREDENTIALS",
      });
    }

    const now = new Date();
    await db
      .update(sessions)
      .set({ lastReauthAt: now })
      .where(eq(sessions.id, authRes.auth.session.id));

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "user.reauthenticated",
      entityType: "session",
      entityId: authRes.auth.session.id,
      changeSummary: "Confirmed password for sensitive/admin actions",
    });

    return NextResponse.json({
      ok: true,
      lastReauthAt: now.toISOString(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
