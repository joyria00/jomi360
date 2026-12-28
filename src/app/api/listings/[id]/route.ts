import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import {
  enquiries,
  landListings,
  listingStatusHistory,
  LAND_TYPES,
  PLOT_SIZE_UNITS,
} from "@/db/schema";
import { getCurrentAuth } from "@/lib/auth";
import { toSqft } from "@/lib/units";
import { recordAuditLog } from "@/lib/audit";
import { findNearbyPois } from "@/lib/spatial";
import { handleApiError, jsonError, requireRoles } from "@/lib/api-helpers";

const uuidSchema = z.string().uuid();

const editListingSchema = z.object({
  title: z.string().trim().min(5).max(140).optional(),
  areaName: z.string().trim().min(2).max(100).optional(),
  mouza: z.string().trim().min(2).max(100).optional(),
  khatianRef: z.string().trim().max(80).nullable().optional(),
  dagRef: z.string().trim().max(80).nullable().optional(),
  latitude: z.number().min(23.5).max(24.1).optional(),
  longitude: z.number().min(90.1).max(90.7).optional(),
  plotSize: z.number().positive().optional(),
  plotSizeUnit: z.enum(PLOT_SIZE_UNITS).optional(),
  askingPriceBdt: z.number().int().positive().optional(),
  landType: z.enum(LAND_TYPES).optional(),
  roadWidthFt: z.number().int().min(4).max(300).nullable().optional(),
  distanceToTransitKm: z.number().min(0.1).max(50).nullable().optional(),
  description: z.string().trim().min(10).max(4000).optional(),
  photos: z.array(z.string().max(3_000_000)).max(4).optional(),
  availabilityStatus: z.enum(["active", "sold", "inactive"]).optional(),
});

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

    const history = isOwnerOrAdmin
      ? await db
          .select()
          .from(listingStatusHistory)
          .where(eq(listingStatusHistory.listingId, listing.id))
          .orderBy(desc(listingStatusHistory.createdAt))
      : [];

    return NextResponse.json({ listing, enquiries: userEnquiries, history });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * LST-06: Edits to a published listing that change price, size, or location
 * automatically return it to 'pending' review and log status history.
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authRes = await requireRoles(["seller", "admin_reviewer"]);
    if (!authRes.ok) return authRes.response;

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return jsonError("Invalid listing ID.", 400);
    }

    const body = await req.json();
    const parsed = editListingSchema.parse(body);

    const db = getDb();
    const [existing] = await db
      .select()
      .from(landListings)
      .where(eq(landListings.id, id))
      .limit(1);

    if (!existing) {
      return jsonError("Listing not found.", 404);
    }

    const isAdmin = authRes.auth.user.role === "admin_reviewer";
    if (!isAdmin && existing.sellerId !== authRes.auth.user.id) {
      return jsonError("You can only edit your own listings.", 403);
    }

    const nextPlotSize = parsed.plotSize ?? existing.plotSize;
    const nextPlotUnit = parsed.plotSizeUnit ?? existing.plotSizeUnit;
    const nextLat = parsed.latitude ?? existing.latitude;
    const nextLng = parsed.longitude ?? existing.longitude;
    const nextPrice = parsed.askingPriceBdt ?? existing.askingPriceBdt;

    const materialChange =
      nextPrice !== existing.askingPriceBdt ||
      nextPlotSize !== existing.plotSize ||
      nextPlotUnit !== existing.plotSizeUnit ||
      nextLat !== existing.latitude ||
      nextLng !== existing.longitude;

    const returnedToReview =
      !isAdmin && existing.publishedStatus === "approved" && materialChange;

    const nextPublishedStatus = returnedToReview ? "pending" : existing.publishedStatus;
    const nearby =
      nextLat !== existing.latitude || nextLng !== existing.longitude
        ? findNearbyPois(nextLat, nextLng, { maxDistanceKm: 5, limit: 4 }).map(
            (p) => `${p.name} (${p.distanceKm} km)`
          )
        : existing.nearbyFeatures;

    const now = new Date();
    const [updated] = await db
      .update(landListings)
      .set({
        title: parsed.title ?? existing.title,
        areaName: parsed.areaName ?? existing.areaName,
        mouza: parsed.mouza ?? existing.mouza,
        khatianRef: parsed.khatianRef !== undefined ? parsed.khatianRef : existing.khatianRef,
        dagRef: parsed.dagRef !== undefined ? parsed.dagRef : existing.dagRef,
        latitude: nextLat,
        longitude: nextLng,
        plotSize: nextPlotSize,
        plotSizeUnit: nextPlotUnit,
        normalizedSizeSqft: toSqft(nextPlotSize, nextPlotUnit),
        askingPriceBdt: nextPrice,
        landType: parsed.landType ?? existing.landType,
        roadWidthFt: parsed.roadWidthFt !== undefined ? parsed.roadWidthFt : existing.roadWidthFt,
        distanceToTransitKm:
          parsed.distanceToTransitKm !== undefined
            ? parsed.distanceToTransitKm
            : existing.distanceToTransitKm,
        description: parsed.description ?? existing.description,
        photos: parsed.photos !== undefined ? parsed.photos : existing.photos,
        availabilityStatus: parsed.availabilityStatus ?? existing.availabilityStatus,
        publishedStatus: nextPublishedStatus,
        nearbyFeatures: nearby,
        updatedAt: now,
      })
      .where(eq(landListings.id, id))
      .returning();

    if (returnedToReview) {
      await db.insert(listingStatusHistory).values({
        listingId: id,
        fromStatus: existing.publishedStatus,
        toStatus: "pending",
        actorId: authRes.auth.user.id,
        actorRole: authRes.auth.user.role,
        note: "Material edit (price, size, or location changed) returned published listing to review (LST-06).",
      });
    }

    await recordAuditLog({
      actorId: authRes.auth.user.id,
      actorRole: authRes.auth.user.role,
      action: returnedToReview ? "listing.edit_triggered_review" : "listing.updated",
      entityType: "land_listing",
      entityId: id,
      changeSummary: returnedToReview
        ? `Edited published listing "${updated.title}"; moved back to pending review`
        : `Updated listing "${updated.title}"`,
    });

    return NextResponse.json({ listing: updated, returnedToReview });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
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

    const isAdmin = authRes.auth.user.role === "admin_reviewer";
    if (!isAdmin && existing.sellerId !== authRes.auth.user.id) {
      return jsonError("You can only delete your own listings.", 403);
    }

    await db.delete(landListings).where(eq(landListings.id, id));
    await recordAuditLog({
      actorId: authRes.auth.user.id,
      actorRole: authRes.auth.user.role,
      action: "listing.deleted",
      entityType: "land_listing",
      entityId: id,
      changeSummary: `Deleted listing "${existing.title}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
