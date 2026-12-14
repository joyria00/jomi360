import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { enquiries, landListings } from "@/db/schema";
import { getCurrentAuth } from "@/lib/auth";
import { ListingDetailClient } from "@/components/ListingDetailClient";

export const dynamic = "force-dynamic";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isDatabaseConfigured()) {
    return (
      <div className="rounded-2xl border border-[#d0d4ce] bg-white p-6 text-sm">
        Database is not configured yet.
      </div>
    );
  }

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    notFound();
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
    notFound();
  }

  const isOwnerOrAdmin =
    auth?.user.role === "admin_reviewer" || auth?.user.id === listing.sellerId;
  if (
    !isOwnerOrAdmin &&
    (listing.publishedStatus !== "approved" || listing.availabilityStatus !== "active")
  ) {
    notFound();
  }

  const userEnquiries = auth
    ? await db
        .select()
        .from(enquiries)
        .where(
          and(
            eq(enquiries.listingId, listing.id),
            eq(enquiries.buyerId, auth.user.id)
          )
        )
        .orderBy(desc(enquiries.createdAt))
    : [];

  return (
    <ListingDetailClient
      listing={listing}
      initialEnquiries={userEnquiries}
      isSignedIn={Boolean(auth)}
    />
  );
}
