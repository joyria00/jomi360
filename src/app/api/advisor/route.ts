import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { landListings, LAND_TYPES, PLOT_SIZE_UNITS } from "@/db/schema";
import { rankAreasForInvestor } from "@/lib/engines";
import { toSqft } from "@/lib/units";
import { handleApiError, jsonError } from "@/lib/api-helpers";

const advisorSchema = z.object({
  budgetMaxBdt: z.number().int().positive(),
  plotSizeMin: z.number().positive(),
  plotSizeMax: z.number().positive(),
  plotSizeUnit: z.enum(PLOT_SIZE_UNITS),
  landType: z.enum(LAND_TYPES),
  priorities: z
    .array(z.enum(["affordability", "accessibility", "environment"]))
    .default([]),
});

export async function POST(req: NextRequest) {
  try {
    if (!isDatabaseConfigured()) {
      return jsonError("Database is not configured yet.", 503);
    }

    const body = await req.json();
    const parsed = advisorSchema.parse(body);

    await ensureSchema();
    const db = getDb();
    const activeListings = await db
      .select()
      .from(landListings)
      .where(
        and(
          eq(landListings.publishedStatus, "approved"),
          eq(landListings.availabilityStatus, "active")
        )
      );

    const minSqft = toSqft(parsed.plotSizeMin, parsed.plotSizeUnit);
    const maxSqft = toSqft(parsed.plotSizeMax, parsed.plotSizeUnit);

    const areas = rankAreasForInvestor(activeListings, {
      budgetMaxBdt: parsed.budgetMaxBdt,
      normalizedSizeMinSqft: minSqft,
      normalizedSizeMaxSqft: maxSqft,
      landType: parsed.landType,
      priorities: parsed.priorities,
    });

    return NextResponse.json({
      modelVersion: "jomi360-rules-v1.0",
      weightsVersion: "proposal-defaults-v1",
      snapshotDate: new Date().toISOString().slice(0, 10),
      areas,
      matchingListings: activeListings.filter(
        (l) =>
          l.askingPriceBdt <= parsed.budgetMaxBdt &&
          l.normalizedSizeSqft >= minSqft &&
          l.normalizedSizeSqft <= maxSqft &&
          l.landType === parsed.landType
      ),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
