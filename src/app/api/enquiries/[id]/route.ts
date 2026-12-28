import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { enquiries, landListings } from "@/db/schema";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireDbAndAuth } from "@/lib/api-helpers";

const uuidSchema = z.string().uuid();

const updateEnquirySchema = z.object({
  status: z.enum(["seen", "replied", "closed"]).optional(),
  replyMessage: z.string().trim().min(2).max(1000).optional(),
  contactReleased: z.boolean().optional(),
});

/**
 * ENQ-02 & ENQ-03: Seller replies to enquiries, transitions status
 * (sent -> seen -> replied -> closed), and explicitly releases direct contact info.
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authRes = await requireDbAndAuth();
    if (!authRes.ok) return authRes.response;

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return jsonError("Invalid enquiry ID.", 400);
    }

    const body = await req.json();
    const parsed = updateEnquirySchema.parse(body);

    const db = getDb();
    const [existing] = await db
      .select()
      .from(enquiries)
      .where(eq(enquiries.id, id))
      .limit(1);

    if (!existing) {
      return jsonError("Enquiry not found.", 404);
    }

    const [listing] = await db
      .select({ sellerId: landListings.sellerId, title: landListings.title })
      .from(landListings)
      .where(eq(landListings.id, existing.listingId))
      .limit(1);

    const isAdmin = authRes.auth.user.role === "admin_reviewer";
    const isSeller = listing?.sellerId === authRes.auth.user.id;
    const isBuyer = existing.buyerId === authRes.auth.user.id;

    if (!isAdmin && !isSeller && !isBuyer) {
      return jsonError("You do not have permission to update this enquiry.", 403);
    }

    if (!isAdmin && !isSeller && (parsed.replyMessage || parsed.contactReleased !== undefined)) {
      return jsonError("Only the seller can reply or release contact details.", 403);
    }

    const now = new Date();
    const nextStatus = parsed.replyMessage
      ? "replied"
      : (parsed.status ?? existing.status);

    const [updated] = await db
      .update(enquiries)
      .set({
        replyMessage: parsed.replyMessage ?? existing.replyMessage,
        status: nextStatus,
        contactReleased:
          parsed.contactReleased !== undefined
            ? parsed.contactReleased
            : existing.contactReleased,
        seenAt: nextStatus === "seen" && !existing.seenAt ? now : existing.seenAt,
        repliedAt: parsed.replyMessage ? now : existing.repliedAt,
        updatedAt: now,
      })
      .where(eq(enquiries.id, id))
      .returning();

    await recordAuditLog({
      actorId: authRes.auth.user.id,
      actorRole: authRes.auth.user.role,
      action: "enquiry.updated",
      entityType: "enquiry",
      entityId: id,
      changeSummary: `Enquiry status=${updated.status}, contactReleased=${updated.contactReleased}`,
    });

    return NextResponse.json({ enquiry: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
