import { describe, expect, it } from "vitest";
import { clusterMarkers, findNearbyPois, haversineDistanceKm } from "@/lib/spatial";
import { computeExpiryDate, findLikelyDuplicates, isListingExpired } from "@/lib/listings-helpers";

describe("Spatial proximity & clustering (MAP-02, GMAP-07)", () => {
  it("computes realistic Haversine distances in Dhaka", () => {
    // Uttara Sector 15 to Uttara North Metro (~1.6 km)
    const d = haversineDistanceKm(23.8838, 90.3652, 23.8691, 90.3676);
    expect(d).toBeGreaterThan(1.0);
    expect(d).toBeLessThan(2.5);
  });

  it("finds sorted nearby Dhaka POIs within radius", () => {
    const nearby = findNearbyPois(23.8838, 90.3652, { maxDistanceKm: 5, limit: 3 });
    expect(nearby.length).toBeGreaterThan(0);
    for (let i = 1; i < nearby.length; i++) {
      expect(nearby[i].distanceKm).toBeGreaterThanOrEqual(nearby[i - 1].distanceKm);
    }
  });

  it("clusters markers that are close together at lower zoom levels", () => {
    const markers = [
      { id: "1", lat: 23.8223, lng: 90.4446, label: "৳2.1 Cr" },
      { id: "2", lat: 23.823, lng: 90.445, label: "৳1.9 Cr" },
      { id: "3", lat: 23.7512, lng: 90.3442, label: "৳92 Lakh" },
    ];
    const clustered = clusterMarkers(markers, 11, true);
    expect(clustered.length).toBe(2);
    expect(clustered.some((c) => c.count === 2)).toBe(true);

    const unclustered = clusterMarkers(markers, 15, true);
    expect(unclustered.length).toBe(3);
  });
});

describe("Duplicate detection & 60-day expiry (LST-07, LST-08)", () => {
  it("flags likely duplicate listings from the same seller or near coordinates", () => {
    const existing = [
      {
        id: "existing-1",
        sellerId: "seller-a",
        title: "Uttara Plot",
        areaName: "Uttara (Sectors 10–18)",
        latitude: 23.8838,
        longitude: 90.3652,
        normalizedSizeSqft: 3600,
        askingPriceBdt: 16_000_000,
        publishedStatus: "approved" as const,
      },
    ];

    const dups = findLikelyDuplicates(
      {
        sellerId: "seller-a",
        latitude: 23.8842,
        longitude: 90.3655,
        normalizedSizeSqft: 3600,
        askingPriceBdt: 16_200_000,
      },
      existing
    );
    expect(dups).toHaveLength(1);
    expect(dups[0].reason).toContain("same seller");
  });

  it("computes 60-day expiry correctly", () => {
    const start = new Date("2026-01-01T00:00:00Z");
    const expiry = computeExpiryDate(start);
    expect(isListingExpired(expiry, new Date("2026-02-15T00:00:00Z"))).toBe(false);
    expect(isListingExpired(expiry, new Date("2026-03-10T00:00:00Z"))).toBe(true);
  });
});
