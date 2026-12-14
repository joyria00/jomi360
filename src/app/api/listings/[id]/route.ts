import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { enquiries, landListings } from "@/db/schema";
import { getCurrentAuth } from "@/lib/auth";
import { handleApiError, jsonError } from "@/lib/api-helpers";

const uuidSchema = z.string().uuid();

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isDatabaseConfigured()) {
      return jsonError("Database is not configured yet.", 503);
    }

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return jsonError("Invalid listing ID.", 400);
    }

    await ensureSchema();
    const db = getDb();
    const auth = await getCurrentAuth().catch(() => null);

    const [listing] = await db
      .select()
      .from(landListings)
      .where(eq(landListings.id, id))
      .limit(1);

    if (!listing) {
      return jsonError("Listing not found.", 404);
    }

    const isOwnerOrAdmin =
      auth?.user.role === "admin_reviewer" || auth?.user.id === listing.sellerId;

    if (
      !isOwnerOrAdmin &&
      (listing.publishedStatus !== "approved" || listing.availabilityStatus !== "active")
    ) {
      return jsonError("Listing is not publicly available.", 404);
    }

    let userEnquiries: (typeof enquiries.$inferSelect)[] = [];
    if (auth) {
      userEnquiries = await db
        .select()
        .from(enquiries)
        .where(
          and(
            eq(enquiries.listingId, listing.id),
            eq(enquiries.buyerId, auth.user.id)
          )
        )
        .orderBy(desc(enquiries.createdAt));
    }

    return NextResponse.json({ listing, enquiries: userEnquiries });
  } catch (err) {
    return handleApiError(err);
  }
}
