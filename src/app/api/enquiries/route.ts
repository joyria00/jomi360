import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { enquiries, landListings } from "@/db/schema";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireRoles } from "@/lib/api-helpers";

const createEnquirySchema = z.object({
  listingId: z.string().uuid(),
  message: z.string().trim().min(5, "Message must be at least 5 characters.").max(1000),
});

export async function POST(req: NextRequest) {
  try {
    const authRes = await requireRoles(["buyer_investor", "admin_reviewer"]);
    if (!authRes.ok) return authRes.response;

    const body = await req.json();
    const parsed = createEnquirySchema.parse(body);

    const db = getDb();
    const [listing] = await db
      .select()
      .from(landListings)
      .where(
        and(
          eq(landListings.id, parsed.listingId),
          eq(landListings.publishedStatus, "approved"),
          eq(landListings.availabilityStatus, "active")
        )
      )
      .limit(1);

    if (!listing) {
      return jsonError("Listing is not available for enquiries.", 404);
    }

    const [created] = await db
      .insert(enquiries)
      .values({
        listingId: listing.id,
        buyerId: authRes.auth.user.id,
        message: parsed.message,
        status: "sent",
      })
      .returning();

    await recordAuditLog({
      actorId: authRes.auth.user.id,
      actorRole: authRes.auth.user.role,
      action: "enquiry.sent",
      entityType: "enquiry",
      entityId: created.id,
      changeSummary: `Sent enquiry on "${listing.title}"`,
    });

    return NextResponse.json({ enquiry: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
