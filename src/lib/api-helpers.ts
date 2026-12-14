import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { isDatabaseConfigured } from "@/db";
import { getCurrentAuth, hasRoleAccess, type AuthContext } from "@/lib/auth";
import type { UserRole } from "@/db/schema";

export function jsonError(
  message: string,
  status: number,
  extra: Record<string, unknown> = {}
) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    const first = err.errors[0];
    return jsonError(first?.message ?? "Invalid request input.", 400, {
      code: "VALIDATION_ERROR",
      issues: err.errors.map((e) => ({
        path: e.path.join("."),
        message: e.message,
      })),
    });
  }

  if (err instanceof Error && err.message.includes("DATABASE_URL")) {
    return jsonError(err.message, 503, { code: "DB_NOT_CONFIGURED" });
  }

  console.error("API error:", err);
  return jsonError("An unexpected server error occurred.", 500, {
    code: "INTERNAL_ERROR",
  });
}

export async function requireDbAndAuth(): Promise<
  { ok: true; auth: AuthContext } | { ok: false; response: NextResponse }
> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      response: jsonError(
        "Database is not connected yet. Connect Neon Postgres in Vercel Integrations.",
        503,
        { code: "DB_NOT_CONFIGURED" }
      ),
    };
  }

  const auth = await getCurrentAuth();
  if (!auth) {
    return {
      ok: false,
      response: jsonError("Authentication required. Please sign in.", 401, {
        code: "UNAUTHORIZED",
      }),
    };
  }

  return { ok: true, auth };
}

export async function requireRoles(
  allowedRoles: readonly UserRole[],
  options: { requireFreshReauth?: boolean } = {}
): Promise<{ ok: true; auth: AuthContext } | { ok: false; response: NextResponse }> {
  const res = await requireDbAndAuth();
  if (!res.ok) return res;

  if (!hasRoleAccess(res.auth.user.role, allowedRoles)) {
    return {
      ok: false,
      response: jsonError("You do not have permission to perform this action.", 403, {
        code: "FORBIDDEN",
      }),
    };
  }

  if (options.requireFreshReauth && !res.auth.session.isReauthFresh) {
    return {
      ok: false,
      response: jsonError(
        "Please re-enter your password to access administrative actions.",
        403,
        { code: "REAUTH_REQUIRED" }
      ),
    };
  }

  return res;
}
