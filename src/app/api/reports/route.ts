import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { listingReports } from "@/db/schema";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, requireDbAndAuth } from "@/lib/api-helpers";

const reportSchema = z.object({
  listingId: z.string().uuid(),
  reason: z.string().trim().min(5, "Provide a clear reason for reporting.").max(500),
});

export async function POST(req: NextRequest) {
  try {
    const authRes = await requireDbAndAuth();
    if (!authRes.ok) return authRes.response;

    const body = await req.json();
    const parsed = reportSchema.parse(body);

    const db = getDb();
    const [created] = await db
      .insert(listingReports)
      .values({
        listingId: parsed.listingId,
        reporterId: authRes.auth.user.id,
        reason: parsed.reason,
        status: "open",
      })
      .returning();

    await recordAuditLog({
      actorId: authRes.auth.user.id,
      actorRole: authRes.auth.user.role,
      action: "listing.reported",
      entityType: "listing_report",
      entityId: created.id,
      changeSummary: `Flagged listing ${parsed.listingId}: ${parsed.reason}`,
    });

    return NextResponse.json({ report: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
