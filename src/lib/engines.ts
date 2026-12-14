import type { BuyerRequirementRecord, LandListingRecord } from "@/db/schema";
import { DHAKA_PILOT_AREAS } from "@/lib/dhaka-areas";
import { computeEffectiveBudgetMax } from "@/lib/units";

export interface MatchedListing {
  listing: LandListingRecord;
  score: number;
  reasons: string[];
  toleranceApplied: boolean;
}

/**
 * Engine 1: Buyer-Seller Matching (Section 7.2)
 * Hard filters first: Approved + Active, Budget (with optional opt-in tolerance),
 * Plot size (normalized sq ft), Land type, Preferred area(s).
 * Soft ranking weights [Default]: size 30%, location 30%, budget headroom 20%,
 * accessibility 10%, listing confidence 10%.
 */
export function matchListingsToRequirement(
  listings: LandListingRecord[],
  req: Pick<
    BuyerRequirementRecord,
    | "budgetMinBdt"
    | "budgetMaxBdt"
    | "budgetToleranceEnabled"
    | "budgetTolerancePct"
    | "preferredAreas"
    | "normalizedSizeMinSqft"
    | "normalizedSizeMaxSqft"
    | "landType"
    | "roadAccessRequired"
    | "minRoadWidthFt"
    | "maxDistanceToTransportKm"
  >
): MatchedListing[] {
  const effectiveMax = computeEffectiveBudgetMax(
    req.budgetMaxBdt,
    req.budgetToleranceEnabled,
    req.budgetTolerancePct
  );
  const targetSqft = (req.normalizedSizeMinSqft + req.normalizedSizeMaxSqft) / 2;

  const eligible = listings.filter((l) => {
    if (l.publishedStatus !== "approved" || l.availabilityStatus !== "active") {
      return false;
    }
    if (l.askingPriceBdt > effectiveMax) return false;
    if (req.budgetMinBdt != null && l.askingPriceBdt < req.budgetMinBdt) return false;
    if (
      l.normalizedSizeSqft < req.normalizedSizeMinSqft ||
      l.normalizedSizeSqft > req.normalizedSizeMaxSqft
    ) {
      return false;
    }
    if (l.landType !== req.landType) return false;
    if (
      req.preferredAreas.length > 0 &&
      !req.preferredAreas.includes(l.areaName)
    ) {
      return false;
    }
    return true;
  });

  return eligible
    .map((listing) => {
      const reasons: string[] = [];
      const toleranceApplied =
        req.budgetToleranceEnabled && listing.askingPriceBdt > req.budgetMaxBdt;

      // Size closeness (30%)
      const sizeSpan = Math.max(
        req.normalizedSizeMaxSqft - req.normalizedSizeMinSqft,
        360
      );
      const sizeDiff = Math.abs(listing.normalizedSizeSqft - targetSqft);
      const sizeScore = Math.max(0, 100 - (sizeDiff / sizeSpan) * 100);
      reasons.push("Plot size within normalized range");

      // Location closeness (30%)
      const locationScore = req.preferredAreas.includes(listing.areaName) ? 100 : 60;
      reasons.push(`Inside preferred area (${listing.areaName})`);

      // Budget headroom (20%)
      const headroomRatio =
        effectiveMax > 0 ? Math.max(0, (effectiveMax - listing.askingPriceBdt) / effectiveMax) : 0;
      const budgetScore = Math.min(100, 50 + headroomRatio * 50);
      reasons.push(
        toleranceApplied
          ? `Within +${req.budgetTolerancePct}% opt-in budget tolerance`
          : "Within strict BDT budget"
      );

      // Accessibility (10%)
      let accessScore = 70;
      if (req.roadAccessRequired && req.minRoadWidthFt != null) {
        if ((listing.roadWidthFt ?? 0) >= req.minRoadWidthFt) {
          accessScore = 100;
          reasons.push(`Road width ${listing.roadWidthFt}ft meets ${req.minRoadWidthFt}ft min`);
        } else {
          accessScore = 30;
          reasons.push(`Road width ${listing.roadWidthFt ?? "N/A"}ft below preference`);
        }
      }
      if (
        req.maxDistanceToTransportKm != null &&
        listing.distanceToTransitKm != null &&
        listing.distanceToTransitKm <= req.maxDistanceToTransportKm
      ) {
        accessScore = Math.min(100, accessScore + 15);
        reasons.push(`Transit ${listing.distanceToTransitKm} km`);
      }

      // Listing confidence (10%)
      const confScore =
        listing.coordinateConfidence === "Reviewed"
          ? 95
          : listing.coordinateConfidence === "Moderate"
            ? 70
            : 45;

      const total = Math.round(
        0.3 * sizeScore +
          0.3 * locationScore +
          0.2 * budgetScore +
          0.1 * accessScore +
          0.1 * confScore
      );

      return { listing, score: total, reasons, toleranceApplied };
    })
    .sort((a, b) => b.score - a.score);
}

export type InvestorPriority = "affordability" | "accessibility" | "environment";

export interface AreaScoreFactor {
  key: "A" | "R" | "F" | "P" | "E" | "I";
  label: string;
  weightPct: number;
  score: number | null;
  note: string;
}

export interface AreaRecommendation {
  areaId: string;
  areaName: string;
  zone: string;
  lat: number;
  lng: number;
  totalScore: number;
  confidence: "High" | "Medium" | "Low";
  matchingPlotCount: number;
  sampleSize: number;
  factors: AreaScoreFactor[];
  missingFactors: string[];
  source: string;
  sourceDate: string;
  isStale: boolean;
  caveat: string;
}

/**
 * Engine 2: Area Recommendation (Section 7.3)
 * AreaScore = 0.25 A + 0.20 R + 0.15 F + 0.15 P + 0.15 E + 0.10 I [Default]
 * Missing factors are excluded and remaining weights rescaled to 100%; never scored favorably.
 */
export function rankAreasForInvestor(
  listings: LandListingRecord[],
  input: {
    budgetMaxBdt: number;
    normalizedSizeMinSqft: number;
    normalizedSizeMaxSqft: number;
    landType: string;
    priorities: InvestorPriority[];
  }
): AreaRecommendation[] {
  const approvedActive = listings.filter(
    (l) => l.publishedStatus === "approved" && l.availabilityStatus === "active"
  );

  const results = DHAKA_PILOT_AREAS.map((area) => {
    const areaListings = approvedActive.filter((l) => l.areaName === area.name);
    const matchingPlots = areaListings.filter(
      (l) =>
        l.askingPriceBdt <= input.budgetMaxBdt &&
        l.normalizedSizeSqft >= input.normalizedSizeMinSqft &&
        l.normalizedSizeSqft <= input.normalizedSizeMaxSqft &&
        l.landType === input.landType
    );

    // Affordability (A): based on asking prices in area vs investor budget
    let affordability: number | null = null;
    if (areaListings.length > 0) {
      const avgAsking =
        areaListings.reduce((acc, l) => acc + l.askingPriceBdt, 0) / areaListings.length;
      const ratio = avgAsking / Math.max(input.budgetMaxBdt, 1);
      affordability = Math.max(10, Math.min(100, Math.round((1.35 - ratio) * 100)));
    }

    // Inventory fit (I): 0 if no fitting plots (INV-05)
    const inventoryFit =
      matchingPlots.length === 0 ? 0 : Math.min(100, 40 + matchingPlots.length * 30);

    const baseWeights: Record<"A" | "R" | "F" | "P" | "E" | "I", number> = {
      A: 0.25 * (input.priorities.includes("affordability") ? 1.35 : 1),
      R: 0.2 * (input.priorities.includes("accessibility") ? 1.35 : 1),
      F: 0.15,
      P: 0.15,
      E: 0.15 * (input.priorities.includes("environment") ? 1.35 : 1),
      I: 0.1,
    };

    const rawScores: Record<"A" | "R" | "F" | "P" | "E" | "I", number | null> = {
      A: affordability,
      R: area.indicators.accessibility,
      F: area.indicators.facilities,
      P: area.indicators.planning,
      E: area.indicators.environment,
      I: inventoryFit,
    };

    const labels: Record<"A" | "R" | "F" | "P" | "E" | "I", string> = {
      A: "Affordability",
      R: "Accessibility",
      F: "Facilities",
      P: "Planning & Development",
      E: "Environmental Suitability",
      I: "Inventory Fit",
    };

    const missingFactors: string[] = [];
    let activeWeightSum = 0;
    for (const k of ["A", "R", "F", "P", "E", "I"] as const) {
      if (rawScores[k] == null) {
        missingFactors.push(labels[k]);
      } else {
        activeWeightSum += baseWeights[k];
      }
    }

    let weightedTotal = 0;
    const factors: AreaScoreFactor[] = (["A", "R", "F", "P", "E", "I"] as const).map(
      (k) => {
        const s = rawScores[k];
        if (s == null || activeWeightSum === 0) {
          return {
            key: k,
            label: labels[k],
            weightPct: 0,
            score: null,
            note: `${labels[k]} not scored (missing data)`,
          };
        }
        const rescaledW = baseWeights[k] / activeWeightSum;
        weightedTotal += rescaledW * s;
        return {
          key: k,
          label: labels[k],
          weightPct: Math.round(rescaledW * 100),
          score: s,
          note:
            k === "A"
              ? `Based on ${areaListings.length} asking-price sample(s)`
              : k === "I"
                ? matchingPlots.length === 0
                  ? "No matching verified plots currently"
                  : `${matchingPlots.length} matching verified plot(s)`
                : area.indicators.source,
        };
      }
    );

    const confidence: "High" | "Medium" | "Low" =
      missingFactors.length >= 2 || area.indicators.isStale || areaListings.length === 0
        ? "Low"
        : missingFactors.length === 1
          ? "Medium"
          : "High";

    return {
      areaId: area.id,
      areaName: area.name,
      zone: area.zone,
      lat: area.lat,
      lng: area.lng,
      totalScore: Math.round(weightedTotal),
      confidence,
      matchingPlotCount: matchingPlots.length,
      sampleSize: areaListings.length,
      factors,
      missingFactors,
      source: area.indicators.source,
      sourceDate: area.indicators.sourceDate,
      isStale: area.indicators.isStale,
      caveat: area.indicators.missingNote ?? area.note,
    };
  });

  // Low-confidence areas never outrank full-data areas of comparable score (Section 7.3)
  return results.sort((a, b) => {
    const rankConf = (c: "High" | "Medium" | "Low") => (c === "Low" ? 0 : 1);
    if (rankConf(a.confidence) !== rankConf(b.confidence)) {
      return rankConf(b.confidence) - rankConf(a.confidence);
    }
    return b.totalScore - a.totalScore;
  });
}
