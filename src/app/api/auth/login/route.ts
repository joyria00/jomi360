import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";
import {
  createUserSession,
  sanitizeUser,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError } from "@/lib/api-helpers";
import { loginSchema, parseIdentifier } from "@/lib/validation";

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
    const parsed = loginSchema.parse(body);

    let identifier: { kind: "email" | "phone"; value: string };
    try {
      identifier = parseIdentifier(parsed.identifier);
    } catch {
      return jsonError("Invalid email/phone or password.", 401, {
        code: "INVALID_CREDENTIALS",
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
      return jsonError("Invalid email/phone or password.", 401, {
        code: "INVALID_CREDENTIALS",
      });
    }

    if (user.accountStatus === "suspended") {
      return jsonError(
        "This account has been suspended. Contact support for assistance.",
        403,
        { code: "ACCOUNT_SUSPENDED" }
      );
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      return jsonError("Invalid email/phone or password.", 401, {
        code: "INVALID_CREDENTIALS",
      });
    }

    const { token, expiresAt } = await createUserSession(
      user.id,
      req.headers.get("user-agent")
    );
    await setSessionCookie(token, expiresAt);

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "user.login",
      entityType: "user",
      entityId: user.id,
      changeSummary: `Signed in via ${identifier.kind}`,
    });

    return NextResponse.json({ user: sanitizeUser(user) });
  } catch (err) {
    return handleApiError(err);
  }
}
