import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { landListings, listingStatusHistory } from "@/db/schema";
import { computeExpiryDate } from "@/lib/listings-helpers";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireRoles } from "@/lib/api-helpers";

const uuidSchema = z.string().uuid();

/**
 * LST-08: Seller confirms listing availability, extending expiry by 60 days.
 * Expired listings return to pending review for re-activation.
 */
export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authRes = await requireRoles(["seller", "admin_reviewer"]);
    if (!authRes.ok) return authRes.response;

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return jsonError("Invalid listing ID.", 400);
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(landListings)
      .where(eq(landListings.id, id))
      .limit(1);

    if (!existing) {
      return jsonError("Listing not found.", 404);
    }
    if (
      authRes.auth.user.role !== "admin_reviewer" &&
      existing.sellerId !== authRes.auth.user.id
    ) {
      return jsonError("You can only renew your own listings.", 403);
    }

    const now = new Date();
    const nextExpiry = computeExpiryDate(now);
    const nextStatus =
      existing.publishedStatus === "expired" ? "pending" : existing.publishedStatus;

    const [updated] = await db
      .update(landListings)
      .set({
        lastConfirmedAt: now,
        expiresAt: nextExpiry,
        publishedStatus: nextStatus,
        availabilityStatus: "active",
        updatedAt: now,
      })
      .where(eq(landListings.id, id))
      .returning();

    if (nextStatus !== existing.publishedStatus) {
      await db.insert(listingStatusHistory).values({
        listingId: id,
        fromStatus: existing.publishedStatus,
        toStatus: nextStatus,
        actorId: authRes.auth.user.id,
        actorRole: authRes.auth.user.role,
        note: "Seller renewed expired listing availability; sent back to pending review.",
      });
    }

    await recordAuditLog({
      actorId: authRes.auth.user.id,
      actorRole: authRes.auth.user.role,
      action: "listing.renewed",
      entityType: "land_listing",
      entityId: id,
      changeSummary: `Confirmed availability for "${updated.title}" until ${nextExpiry.toISOString().slice(0, 10)}`,
    });

    return NextResponse.json({ listing: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
