import { redirect } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { enquiries, landListings, users } from "@/db/schema";
import { filterPublicContact, getCurrentAuth } from "@/lib/auth";
import { getFallbackSellerName } from "@/lib/seller-display";
import { EnquiriesInboxClient } from "@/components/EnquiriesInboxClient";

export const dynamic = "force-dynamic";

export default async function EnquiriesPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="rounded-2xl border border-[#d0d4ce] bg-white p-6 text-sm">
        Database is not configured yet.
      </div>
    );
  }

  const auth = await getCurrentAuth().catch(() => null);
  if (!auth) {
    redirect("/login?next=/enquiries");
  }

  await ensureSchema();
  const db = getDb();
  const userId = auth.user.id;
  const role = auth.user.role;

  let formatted: Array<{
    id: string;
    listingId: string;
    listingTitle: string;
    listingArea: string;
    message: string;
    replyMessage: string | null;
    status: string;
    contactReleased: boolean;
    createdAt: string;
    repliedAt: string | null;
    counterparty: { name: string; email: string | null; phone: string | null } | null;
  }> = [];

  if (role === "seller") {
    const myListings = await db
      .select({
        id: landListings.id,
        title: landListings.title,
        areaName: landListings.areaName,
      })
      .from(landListings)
      .where(eq(landListings.sellerId, userId));
    if (myListings.length > 0) {
      const listingMap = new Map(myListings.map((l) => [l.id, l]));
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

      formatted = rows.map((r) => {
        const buyer = buyerMap.get(r.buyerId);
        const l = listingMap.get(r.listingId);
        return {
          id: r.id,
          listingId: r.listingId,
          listingTitle: l?.title ?? "Listing",
          listingArea: l?.areaName ?? "",
          message: r.message,
          replyMessage: r.replyMessage,
          status: r.status,
          contactReleased: r.contactReleased,
          createdAt: r.createdAt.toISOString(),
          repliedAt: r.repliedAt ? r.repliedAt.toISOString() : null,
          counterparty: buyer
            ? filterPublicContact(
                { id: userId, role },
                buyer,
                { hasAnyEnquiry: true, hasApprovedEnquiry: r.contactReleased }
              )
            : null,
        };
      });
    }
  } else {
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

    formatted = rows.map((r) => {
      const listing = listingMap.get(r.listingId);
      const seller = listing?.sellerId ? sellerMap.get(listing.sellerId) : undefined;
      return {
        id: r.id,
        listingId: r.listingId,
        listingTitle: listing?.title ?? "Listing",
        listingArea: listing?.areaName ?? "",
        message: r.message,
        replyMessage: r.replyMessage,
        status: r.status,
        contactReleased: r.contactReleased,
        createdAt: r.createdAt.toISOString(),
        repliedAt: r.repliedAt ? r.repliedAt.toISOString() : null,
        counterparty: seller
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
    });
  }

  return <EnquiriesInboxClient role={role} initialEnquiries={formatted} />;
}
