import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import {
  enquiries,
  landListings,
  listingDocuments,
  sellerProfiles,
  users,
} from "@/db/schema";
import { filterPublicContact, getCurrentAuth } from "@/lib/auth";
import { evaluateDocumentHealth } from "@/lib/doc-health";
import { findNearbyPois } from "@/lib/spatial";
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

  let sellerInfo: {
    name: string;
    roleLabel: string;
    authorityType: string;
    identityStatus: string;
    authorityStatus: string;
    contactVisibility: string;
    email: string | null;
    phone: string | null;
    isPilotReference: boolean;
  } = {
    name: "Jomi360 Pilot Reference Desk",
    roleLabel: "Pilot Reference Listing",
    authorityType: "Reference Dataset",
    identityStatus: listing.accountReviewStatus,
    authorityStatus: listing.authorityReviewStatus,
    contactVisibility: "enquiries_only",
    email: null,
    phone: null,
    isPilotReference: true,
  };

  if (listing.sellerId) {
    const [sellerUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, listing.sellerId))
      .limit(1);

    if (sellerUser) {
      const [sellerProf] = await db
        .select()
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, sellerUser.id))
        .limit(1);

      const safeContact = filterPublicContact(
        auth?.user ? { id: auth.user.id, role: auth.user.role } : null,
        sellerUser
      );

      sellerInfo = {
        name: sellerUser.name,
        roleLabel:
          sellerUser.role === "admin_reviewer"
            ? "Jomi360 Admin / Verified Lister"
            : "Registered Land Seller",
        authorityType: sellerProf?.authorityType ?? "owner",
        identityStatus: sellerProf?.identityStatus ?? listing.accountReviewStatus,
        authorityStatus: sellerProf?.authorityStatus ?? listing.authorityReviewStatus,
        contactVisibility: sellerUser.contactVisibility,
        email: safeContact.email,
        phone: safeContact.phone,
        isPilotReference: false,
      };
    }
  }

  const docs = await db
    .select({
      id: listingDocuments.id,
      documentType: listingDocuments.documentType,
      fileName: listingDocuments.fileName,
      sizeBytes: listingDocuments.sizeBytes,
      createdAt: listingDocuments.createdAt,
    })
    .from(listingDocuments)
    .where(eq(listingDocuments.listingId, listing.id));

  const initialDocHealth = evaluateDocumentHealth(listing, docs);
  const nearbyPois = findNearbyPois(listing.latitude, listing.longitude, {
    maxDistanceKm: 8,
    limit: 6,
  });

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
      sellerInfo={sellerInfo}
      documents={docs.map((d) => ({
        ...d,
        createdAt: d.createdAt.toISOString(),
      }))}
      initialDocHealth={initialDocHealth}
      nearbyPois={nearbyPois}
      initialEnquiries={userEnquiries}
      isSignedIn={Boolean(auth)}
    />
  );
}
