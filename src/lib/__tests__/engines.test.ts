import { describe, expect, it } from "vitest";
import { matchListingsToRequirement, rankAreasForInvestor } from "@/lib/engines";
import type { LandListingRecord } from "@/db/schema";

const BASE_LISTING: LandListingRecord = {
  id: "l-1",
  sellerId: null,
  title: "Uttara Plot",
  areaName: "Uttara (Sectors 10–18)",
  mouza: "Sector 15",
  latitude: 23.88,
  longitude: 90.36,
  coordinateSource: "OSM",
  coordinateConfidence: "Reviewed",
  plotSize: 5,
  plotSizeUnit: "katha",
  normalizedSizeSqft: 3600,
  askingPriceBdt: 16_000_000,
  priceType: "asking",
  landType: "residential",
  roadWidthFt: 30,
  distanceToTransitKm: 1.2,
  description: "Test plot",
  photos: [],
  nearbyFeatures: [],
  khatianRef: null,
  dagRef: null,
  fieldProvenance: {},
  duplicateFlag: false,
  escalated: false,
  escalationReason: null,
  lastConfirmedAt: new Date(),
  expiresAt: null,
  accountReviewStatus: "Reviewed",
  authorityReviewStatus: "Reviewed",
  propertyReviewStatus: "Details reviewed",
  documentReviewStatus: "Preliminary review",
  publishedStatus: "approved",
  availabilityStatus: "active",
  isPilotDemo: true,
  reviewerNote: null,
  reviewedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("Engine 1: Buyer-Seller Matching (VER-01, SRC-04)", () => {
  it("never returns non-approved or inactive listings", () => {
    const pending = { ...BASE_LISTING, id: "l-2", publishedStatus: "pending" as const };
    const matched = matchListingsToRequirement([BASE_LISTING, pending], {
      budgetMinBdt: null,
      budgetMaxBdt: 20_000_000,
      budgetToleranceEnabled: false,
      budgetTolerancePct: 0,
      preferredAreas: ["Uttara (Sectors 10–18)"],
      normalizedSizeMinSqft: 2880,
      normalizedSizeMaxSqft: 4320,
      landType: "residential",
      roadAccessRequired: true,
      minRoadWidthFt: 20,
      maxDistanceToTransportKm: 2,
    });
    expect(matched).toHaveLength(1);
    expect(matched[0].listing.id).toBe("l-1");
  });
});

describe("Engine 2: Area Recommendation (INV-05, EXP-02)", () => {
  it("marks missing factors as not scored and empty inventory as I=0", () => {
    const areas = rankAreasForInvestor([BASE_LISTING], {
      budgetMaxBdt: 18_000_000,
      normalizedSizeMinSqft: 2880,
      normalizedSizeMaxSqft: 4320,
      landType: "residential",
      priorities: ["affordability"],
    });
    const uttara = areas.find((a) => a.areaName === "Uttara (Sectors 10–18)");
    const keraniganj = areas.find((a) => a.areaName === "Keraniganj / Jhilmil");
    expect(uttara?.matchingPlotCount).toBe(1);
    expect(keraniganj?.confidence).toBe("Low");
    expect(keraniganj?.missingFactors.length).toBeGreaterThan(0);
    expect(keraniganj?.matchingPlotCount).toBe(0);
  });
});
