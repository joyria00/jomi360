import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { landListings, listingReports, listingStatusHistory } from "@/db/schema";
import { computeExpiryDate } from "@/lib/listings-helpers";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireRoles } from "@/lib/api-helpers";

const uuidSchema = z.string().uuid();

const reviewDecisionSchema = z.object({
  decision: z.enum([
    "approved",
    "rejected",
    "more_info_required",
    "suspended",
    "expired",
    "escalate",
    "keep",
  ]),
  note: z
    .string()
    .trim()
    .min(5, "A reviewer note (min 5 characters) is mandatory (ADM-02).")
    .max(1000),
  evidenceRef: z.string().trim().max(200).optional().or(z.literal("")),
  accountReviewStatus: z.string().trim().max(60).optional(),
  authorityReviewStatus: z.string().trim().max(60).optional(),
  propertyReviewStatus: z.string().trim().max(60).optional(),
  documentReviewStatus: z.string().trim().max(60).optional(),
  coordinateConfidence: z.enum(["Reviewed", "Moderate", "Seller-declared"]).optional(),
  resolveReportId: z.string().uuid().optional(),
});

/**
 * ADM-02 / VER-03 / VER-04 / TRU-05 / TRU-07:
 * Records a reviewer decision with mandatory note, updates layer statuses,
 * appends immutable ListingStatusHistory, and writes to AuditLog.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authRes = await requireRoles(["admin_reviewer"], {
      requireFreshReauth: true,
    });
    if (!authRes.ok) return authRes.response;

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return jsonError("Invalid listing ID.", 400);
    }

    const body = await req.json();
    const parsed = reviewDecisionSchema.parse(body);

    const db = getDb();
    const [existing] = await db
      .select()
      .from(landListings)
      .where(eq(landListings.id, id))
      .limit(1);

    if (!existing) {
      return jsonError("Listing not found.", 404);
    }

    const now = new Date();
    const isEscalation = parsed.decision === "escalate";
    const isKeep = parsed.decision === "keep";
    const nextStatus: typeof existing.publishedStatus =
      parsed.decision === "escalate" || parsed.decision === "keep"
        ? existing.publishedStatus
        : parsed.decision;

    const [updated] = await db
      .update(landListings)
      .set({
        publishedStatus: nextStatus,
        reviewerNote: parsed.note,
        reviewedAt: now,
        escalated: isEscalation ? true : parsed.decision === "approved" ? false : existing.escalated,
        escalationReason: isEscalation ? parsed.note : existing.escalationReason,
        accountReviewStatus: parsed.accountReviewStatus ?? existing.accountReviewStatus,
        authorityReviewStatus: parsed.authorityReviewStatus ?? existing.authorityReviewStatus,
        propertyReviewStatus: parsed.propertyReviewStatus ?? existing.propertyReviewStatus,
        documentReviewStatus: parsed.documentReviewStatus ?? existing.documentReviewStatus,
        coordinateConfidence: parsed.coordinateConfidence ?? existing.coordinateConfidence,
        expiresAt:
          parsed.decision === "approved"
            ? computeExpiryDate(now)
            : existing.expiresAt,
        updatedAt: now,
      })
      .where(eq(landListings.id, id))
      .returning();

    const [historyEntry] = await db
      .insert(listingStatusHistory)
      .values({
        listingId: id,
        fromStatus: existing.publishedStatus,
        toStatus: isEscalation
          ? `${existing.publishedStatus} (escalated)`
          : isKeep
            ? `${existing.publishedStatus} (kept after report review)`
            : nextStatus,
        actorId: authRes.auth.user.id,
        actorRole: authRes.auth.user.role,
        note: parsed.note,
        evidenceRef: parsed.evidenceRef?.trim() || null,
      })
      .returning();

    if (parsed.resolveReportId) {
      await db
        .update(listingReports)
        .set({ status: isKeep ? "dismissed" : "reviewed" })
        .where(eq(listingReports.id, parsed.resolveReportId));
    }

    await recordAuditLog({
      actorId: authRes.auth.user.id,
      actorRole: authRes.auth.user.role,
      action: isEscalation
        ? "review.escalated"
        : isKeep
          ? "review.report_kept"
          : `review.${parsed.decision}`,
      entityType: "land_listing",
      entityId: id,
      changeSummary: `${isEscalation ? "Escalated" : isKeep ? "Kept listing after report" : parsed.decision} "${existing.title}": ${parsed.note}`,
    });

    return NextResponse.json({ listing: updated, historyEntry });
  } catch (err) {
    return handleApiError(err);
  }
}
