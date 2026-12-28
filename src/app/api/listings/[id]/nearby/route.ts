import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { landListings } from "@/db/schema";
import { findNearbyPois } from "@/lib/spatial";
import { handleApiError, jsonError } from "@/lib/api-helpers";

const uuidSchema = z.string().uuid();

/**
 * MAP-02: Returns nearby roads and key facilities computed via spatial distance
 * from the OpenStreetMap / Dhaka pilot POI reference layer.
 */
export async function GET(
  req: NextRequest,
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
    const [listing] = await db
      .select({
        id: landListings.id,
        latitude: landListings.latitude,
        longitude: landListings.longitude,
        coordinateSource: landListings.coordinateSource,
        coordinateConfidence: landListings.coordinateConfidence,
      })
      .from(landListings)
      .where(eq(landListings.id, id))
      .limit(1);

    if (!listing) {
      return jsonError("Listing not found.", 404);
    }

    const radiusRaw = Number(req.nextUrl.searchParams.get("radiusKm") ?? "8");
    const maxDistanceKm =
      Number.isFinite(radiusRaw) && radiusRaw > 0 && radiusRaw <= 30 ? radiusRaw : 8;

    const nearby = findNearbyPois(listing.latitude, listing.longitude, {
      maxDistanceKm,
      limit: 8,
    });

    return NextResponse.json({
      listingId: listing.id,
      crs: "EPSG:4326",
      method: "haversine_great_circle",
      source: "OpenStreetMap / Dhaka Pilot POI Layer",
      note: "Straight-line distance is not travel time; verify access roads locally.",
      nearby,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
