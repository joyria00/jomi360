import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, buyerRequirements, users } from "@/db/schema";
import { sanitizeUser } from "@/lib/auth";
import { handleApiError, requireRoles } from "@/lib/api-helpers";

/**
 * AUTH-03 + AUTH-05 + US-12:
 * Admin/reviewer-only route protected by both role check and fresh re-authentication.
 */
export async function GET() {
  try {
    const authRes = await requireRoles(["admin_reviewer"], {
      requireFreshReauth: true,
    });
    if (!authRes.ok) return authRes.response;

    const db = getDb();

    const [logs, accountRows, reqRows] = await Promise.all([
      db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(100),
      db
        .select()
        .from(users)
        .orderBy(desc(users.createdAt))
        .limit(50),
      db
        .select({ id: buyerRequirements.id, isActive: buyerRequirements.isActive })
        .from(buyerRequirements),
    ]);

    return NextResponse.json({
      auditLogs: logs,
      users: accountRows.map(sanitizeUser),
      summary: {
        totalUsers: accountRows.length,
        totalRequirements: reqRows.length,
        activeRequirements: reqRows.filter((r) => r.isActive).length,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
