import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { enquiries, landListings, users } from "@/db/schema";
import { filterPublicContact } from "@/lib/auth";
import { getFallbackSellerName } from "@/lib/seller-display";
import { checkRateLimit } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireDbAndAuth, requireRoles } from "@/lib/api-helpers";

const createEnquirySchema = z.object({
  listingId: z.string().uuid(),
  message: z.string().trim().min(5, "Message must be at least 5 characters.").max(1000),
});

/**
 * ENQ-02: Lists enquiries for the signed-in buyer (sent) or seller (received inbox).
 */
export async function GET(req: NextRequest) {
  try {
    const authRes = await requireDbAndAuth();
    if (!authRes.ok) return authRes.response;

    const scope = req.nextUrl.searchParams.get("scope") ?? "auto";
    const db = getDb();
    const userId = authRes.auth.user.id;
    const role = authRes.auth.user.role;

    const asSeller = scope === "seller" || (scope === "auto" && role === "seller");

    if (asSeller) {
      const myListings = await db
        .select({ id: landListings.id, title: landListings.title })
        .from(landListings)
        .where(eq(landListings.sellerId, userId));

      if (myListings.length === 0) {
        return NextResponse.json({ enquiries: [] });
      }

      const listingMap = new Map(myListings.map((l) => [l.id, l.title]));
      const rows = await db
        .select()
        .from(enquiries)
        .where(
          inArray(
            enquiries.listingId,
            myListings.map((l) => l.id)
          )
        )
        .orderBy(desc(enquiries.createdAt));

      const buyerIds = [...new Set(rows.map((r) => r.buyerId))];
      const buyerRows =
        buyerIds.length > 0
          ? await db.select().from(users).where(inArray(users.id, buyerIds))
          : [];
      const buyerMap = new Map(buyerRows.map((u) => [u.id, u]));

      return NextResponse.json({
        enquiries: rows.map((r) => {
          const buyer = buyerMap.get(r.buyerId);
          return {
            ...r,
            listingTitle: listingMap.get(r.listingId) ?? "Listing",
            buyerContact: buyer
              ? filterPublicContact(
                  { id: userId, role },
                  buyer,
                  { hasAnyEnquiry: true, hasApprovedEnquiry: r.contactReleased }
                )
              : null,
          };
        }),
      });
    }

    const rows = await db
      .select()
      .from(enquiries)
      .where(eq(enquiries.buyerId, userId))
      .orderBy(desc(enquiries.createdAt));

    const listingIds = [...new Set(rows.map((r) => r.listingId))];
    const listingRows =
      listingIds.length > 0
        ? await db.select().from(landListings).where(inArray(landListings.id, listingIds))
        : [];
    const listingMap = new Map(listingRows.map((l) => [l.id, l]));

    const sellerIds = [
      ...new Set(listingRows.map((l) => l.sellerId).filter((s): s is string => Boolean(s))),
    ];
    const sellerRows =
      sellerIds.length > 0
        ? await db.select().from(users).where(inArray(users.id, sellerIds))
        : [];
    const sellerMap = new Map(sellerRows.map((u) => [u.id, u]));

    return NextResponse.json({
      enquiries: rows.map((r) => {
        const listing = listingMap.get(r.listingId);
        const seller = listing?.sellerId ? sellerMap.get(listing.sellerId) : undefined;
        return {
          ...r,
          listingTitle: listing?.title ?? "Listing",
          sellerContact: seller
            ? filterPublicContact(
                { id: userId, role },
                seller,
                { hasAnyEnquiry: true, hasApprovedEnquiry: r.contactReleased }
              )
            : {
                name: getFallbackSellerName(r.listingId),
                email: null,
                phone: null,
              },
        };
      }),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const authRes = await requireRoles(["buyer_investor", "admin_reviewer"]);
    if (!authRes.ok) return authRes.response;

    // ENQ-04: Rate limit enquiries per user (max 10 per 10 minutes)
    const rl = checkRateLimit(`enquiry:${authRes.auth.user.id}`, {
      maxRequests: 10,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.allowed) {
      return jsonError(
        `Too many enquiries sent. Please wait ${rl.retryAfterSeconds} seconds before trying again.`,
        429,
        { code: "RATE_LIMITED", retryAfterSeconds: rl.retryAfterSeconds }
      );
    }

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
