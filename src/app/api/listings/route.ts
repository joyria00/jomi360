import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq, gte, ilike, lte, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import {
  landListings,
  LAND_TYPES,
  PLOT_SIZE_UNITS,
  type LandType,
  type PlotSizeUnit,
} from "@/db/schema";
import { getCurrentAuth } from "@/lib/auth";
import { toSqft } from "@/lib/units";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireRoles } from "@/lib/api-helpers";
import { findNearbyPois } from "@/lib/spatial";
import { findLikelyDuplicates } from "@/lib/listings-helpers";

const createListingSchema = z.object({
  title: z.string().trim().min(5).max(140),
  areaName: z.string().trim().min(2).max(100),
  mouza: z.string().trim().min(2).max(100),
  khatianRef: z.string().trim().max(80).nullable().optional(),
  dagRef: z.string().trim().max(80).nullable().optional(),
  latitude: z.number().min(23.5).max(24.1),
  longitude: z.number().min(90.1).max(90.7),
  plotSize: z.number().positive(),
  plotSizeUnit: z.enum(PLOT_SIZE_UNITS),
  askingPriceBdt: z.number().int().positive(),
  landType: z.enum(LAND_TYPES),
  roadWidthFt: z.number().int().min(4).max(300).nullable().optional(),
  distanceToTransitKm: z.number().min(0.1).max(50).nullable().optional(),
  description: z.string().trim().min(10).max(4000),
  photos: z.array(z.string().max(3_000_000)).max(4).optional(),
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
    const sp = req.nextUrl.searchParams;
    const mine = sp.get("mine") === "true";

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

    // SRC-02: Indexed server-side filtering, sorting, and pagination
    const area = sp.get("area");
    const landType = sp.get("landType");
    const q = sp.get("q")?.trim();
    const minBudgetRaw = sp.get("minBudget");
    const maxBudgetRaw = sp.get("maxBudget");
    const minSizeRaw = sp.get("minSize");
    const maxSizeRaw = sp.get("maxSize");
    const sizeUnitRaw = sp.get("sizeUnit") ?? "katha";
    const minRoadWidthRaw = sp.get("minRoadWidth");
    const maxTransitKmRaw = sp.get("maxTransitKm");
    const roadAccessOnly = sp.get("roadAccessOnly") === "true";
    const sort = sp.get("sort") ?? "newest";
    const pageRaw = Number(sp.get("page") ?? "1");
    const limitRaw = Number(sp.get("limit") ?? "12");

    const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;
    const limit =
      Number.isFinite(limitRaw) && limitRaw >= 1 && limitRaw <= 50
        ? Math.floor(limitRaw)
        : 12;

    // VER-01: only Approved and Active listings appear in public/buyer discovery.
    const conditions: SQL[] = [
      eq(landListings.publishedStatus, "approved"),
      eq(landListings.availabilityStatus, "active"),
    ];

    if (area && area !== "all") {
      conditions.push(eq(landListings.areaName, area));
    }
    if (
      landType &&
      landType !== "all" &&
      (LAND_TYPES as readonly string[]).includes(landType)
    ) {
      conditions.push(eq(landListings.landType, landType as LandType));
    }
    if (q) {
      const pattern = `%${q}%`;
      const qCond = or(
        ilike(landListings.title, pattern),
        ilike(landListings.areaName, pattern),
        ilike(landListings.mouza, pattern),
        ilike(landListings.description, pattern)
      );
      if (qCond) conditions.push(qCond);
    }
    if (minBudgetRaw) {
      const minBudget = Number(minBudgetRaw);
      if (Number.isFinite(minBudget) && minBudget > 0) {
        conditions.push(gte(landListings.askingPriceBdt, Math.floor(minBudget)));
      }
    }
    if (maxBudgetRaw) {
      const maxBudget = Number(maxBudgetRaw);
      if (Number.isFinite(maxBudget) && maxBudget > 0) {
        conditions.push(lte(landListings.askingPriceBdt, Math.floor(maxBudget)));
      }
    }
    const validUnit: PlotSizeUnit = (PLOT_SIZE_UNITS as readonly string[]).includes(sizeUnitRaw)
      ? (sizeUnitRaw as PlotSizeUnit)
      : "katha";
    if (minSizeRaw) {
      const minSize = Number(minSizeRaw);
      if (Number.isFinite(minSize) && minSize > 0) {
        conditions.push(gte(landListings.normalizedSizeSqft, toSqft(minSize, validUnit)));
      }
    }
    if (maxSizeRaw) {
      const maxSize = Number(maxSizeRaw);
      if (Number.isFinite(maxSize) && maxSize > 0) {
        conditions.push(lte(landListings.normalizedSizeSqft, toSqft(maxSize, validUnit)));
      }
    }
    if (minRoadWidthRaw) {
      const minRoad = Number(minRoadWidthRaw);
      if (Number.isFinite(minRoad) && minRoad > 0) {
        conditions.push(gte(landListings.roadWidthFt, Math.floor(minRoad)));
      }
    }
    if (maxTransitKmRaw) {
      const maxTransit = Number(maxTransitKmRaw);
      if (Number.isFinite(maxTransit) && maxTransit > 0) {
        conditions.push(lte(landListings.distanceToTransitKm, maxTransit));
      }
    }
    if (roadAccessOnly) {
      conditions.push(gte(landListings.roadWidthFt, 1));
    }

    const orderByClause =
      sort === "price_asc"
        ? asc(landListings.askingPriceBdt)
        : sort === "price_desc"
          ? desc(landListings.askingPriceBdt)
          : sort === "size_desc"
            ? desc(landListings.normalizedSizeSqft)
            : desc(landListings.createdAt);

    const allMatching = await db
      .select()
      .from(landListings)
      .where(and(...conditions))
      .orderBy(orderByClause);

    const total = allMatching.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const listings = allMatching.slice(start, start + limit);

    return NextResponse.json({
      listings,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
        hasNext: safePage < totalPages,
        hasPrev: safePage > 1,
        sort,
      },
    });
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
    const normalizedSizeSqft = toSqft(parsed.plotSize, parsed.plotSizeUnit);

    // MAP-02: Compute nearby OSM/pilot POIs from coordinates
    const nearby = findNearbyPois(parsed.latitude, parsed.longitude, {
      maxDistanceKm: 5,
      limit: 4,
    }).map((p) => `${p.name} (${p.distanceKm} km)`);

    // LST-07: Check for likely duplicate listings (same seller, near coords, similar size/price)
    const existing = await db.select().from(landListings);
    const duplicates = findLikelyDuplicates(
      {
        sellerId: authRes.auth.user.id,
        latitude: parsed.latitude,
        longitude: parsed.longitude,
        normalizedSizeSqft,
        askingPriceBdt: parsed.askingPriceBdt,
      },
      existing
    );

    const [created] = await db
      .insert(landListings)
      .values({
        sellerId: authRes.auth.user.id,
        title: parsed.title,
        areaName: parsed.areaName,
        mouza: parsed.mouza,
        khatianRef: parsed.khatianRef ?? null,
        dagRef: parsed.dagRef ?? null,
        latitude: parsed.latitude,
        longitude: parsed.longitude,
        coordinateSource: "Seller Pin",
        coordinateConfidence: "Seller-declared",
        plotSize: parsed.plotSize,
        plotSizeUnit: parsed.plotSizeUnit,
        normalizedSizeSqft,
        askingPriceBdt: parsed.askingPriceBdt,
        priceType: "asking",
        landType: parsed.landType,
        roadWidthFt: parsed.roadWidthFt ?? null,
        distanceToTransitKm: parsed.distanceToTransitKm ?? null,
        description: parsed.description,
        photos: parsed.photos ?? [],
        nearbyFeatures: nearby,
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
      changeSummary: `Submitted listing "${created.title}" (${created.publishedStatus})${
        duplicates.length > 0 ? ` [duplicate warning: ${duplicates.length} similar]` : ""
      }`,
    });

    return NextResponse.json(
      {
        listing: created,
        duplicateWarnings: duplicates,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
