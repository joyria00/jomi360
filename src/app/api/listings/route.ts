import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { landListings, LAND_TYPES, PLOT_SIZE_UNITS } from "@/db/schema";
import { getCurrentAuth } from "@/lib/auth";
import { toSqft } from "@/lib/units";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireRoles } from "@/lib/api-helpers";

const createListingSchema = z.object({
  title: z.string().trim().min(5).max(140),
  areaName: z.string().trim().min(2).max(100),
  mouza: z.string().trim().min(2).max(100),
  latitude: z.number().min(23.5).max(24.1),
  longitude: z.number().min(90.1).max(90.7),
  plotSize: z.number().positive(),
  plotSizeUnit: z.enum(PLOT_SIZE_UNITS),
  askingPriceBdt: z.number().int().positive(),
  landType: z.enum(LAND_TYPES),
  roadWidthFt: z.number().int().min(4).max(300).nullable().optional(),
  distanceToTransitKm: z.number().min(0.1).max(50).nullable().optional(),
  description: z.string().trim().min(10).max(2000),
  submitForReview: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  try {
    if (!isDatabaseConfigured()) {
      return jsonError("Database is not configured yet.", 503, {
        code: "DB_NOT_CONFIGURED",
      });
    }

    await ensureSchema();
    const db = getDb();
    const mine = req.nextUrl.searchParams.get("mine") === "true";

    if (mine) {
      const auth = await getCurrentAuth();
      if (!auth) {
        return jsonError("Authentication required.", 401);
      }
      const rows = await db
        .select()
        .from(landListings)
        .where(eq(landListings.sellerId, auth.user.id))
        .orderBy(desc(landListings.createdAt));
      return NextResponse.json({ listings: rows });
    }

    // VER-01: only Approved and Active listings appear in public/buyer discovery.
    const rows = await db
      .select()
      .from(landListings)
      .where(
        and(
          eq(landListings.publishedStatus, "approved"),
          eq(landListings.availabilityStatus, "active")
        )
      )
      .orderBy(desc(landListings.createdAt));

    return NextResponse.json({ listings: rows });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const authRes = await requireRoles(["seller", "admin_reviewer"]);
    if (!authRes.ok) return authRes.response;

    const body = await req.json();
    const parsed = createListingSchema.parse(body);

    const db = getDb();
    const status = parsed.submitForReview ? "pending" : "draft";

    const [created] = await db
      .insert(landListings)
      .values({
        sellerId: authRes.auth.user.id,
        title: parsed.title,
        areaName: parsed.areaName,
        mouza: parsed.mouza,
        latitude: parsed.latitude,
        longitude: parsed.longitude,
        coordinateSource: "Seller Pin",
        coordinateConfidence: "Seller-declared",
        plotSize: parsed.plotSize,
        plotSizeUnit: parsed.plotSizeUnit,
        normalizedSizeSqft: toSqft(parsed.plotSize, parsed.plotSizeUnit),
        askingPriceBdt: parsed.askingPriceBdt,
        priceType: "asking",
        landType: parsed.landType,
        roadWidthFt: parsed.roadWidthFt ?? null,
        distanceToTransitKm: parsed.distanceToTransitKm ?? null,
        description: parsed.description,
        nearbyFeatures: [],
        accountReviewStatus: "Pending",
        authorityReviewStatus: "Not reviewed",
        propertyReviewStatus: "Seller-declared",
        documentReviewStatus: "Documents submitted",
        publishedStatus: status,
        availabilityStatus: "active",
        isPilotDemo: false,
      })
      .returning();

    await recordAuditLog({
      actorId: authRes.auth.user.id,
      actorRole: authRes.auth.user.role,
      action: "listing.created",
      entityType: "land_listing",
      entityId: created.id,
      changeSummary: `Submitted listing "${created.title}" (${created.publishedStatus})`,
    });

    return NextResponse.json({ listing: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
