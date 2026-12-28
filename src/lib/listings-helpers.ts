import { haversineDistanceKm } from "@/lib/spatial";
import type { LandListingRecord } from "@/db/schema";

export const LISTING_EXPIRY_DAYS = 60;

export interface DuplicateCandidate {
  id: string;
  title: string;
  areaName: string;
  distanceKm: number;
  reason: string;
}

/**
 * LST-07: Flags likely duplicate listings based on same seller, near coordinates
 * (<= 0.5 km), similar normalized size (+/- 15%), and similar asking price (+/- 15%).
 */
export function findLikelyDuplicates(
  candidate: {
    id?: string;
    sellerId: string | null;
    latitude: number;
    longitude: number;
    normalizedSizeSqft: number;
    askingPriceBdt: number;
  },
  existing: Pick<
    LandListingRecord,
    | "id"
    | "sellerId"
    | "title"
    | "areaName"
    | "latitude"
    | "longitude"
    | "normalizedSizeSqft"
    | "askingPriceBdt"
    | "publishedStatus"
  >[]
): DuplicateCandidate[] {
  const matches: DuplicateCandidate[] = [];

  for (const item of existing) {
    if (candidate.id && item.id === candidate.id) continue;
    if (item.publishedStatus === "rejected") continue;

    const distanceKm = haversineDistanceKm(
      candidate.latitude,
      candidate.longitude,
      item.latitude,
      item.longitude
    );
    const sameSeller = Boolean(candidate.sellerId && item.sellerId === candidate.sellerId);
    const sizeRatio =
      item.normalizedSizeSqft > 0
        ? Math.abs(candidate.normalizedSizeSqft - item.normalizedSizeSqft) /
          item.normalizedSizeSqft
        : 1;
    const priceRatio =
      item.askingPriceBdt > 0
        ? Math.abs(candidate.askingPriceBdt - item.askingPriceBdt) / item.askingPriceBdt
        : 1;

    if (distanceKm <= 0.5 && (sameSeller || (sizeRatio <= 0.15 && priceRatio <= 0.15))) {
      const reasons: string[] = [`${distanceKm.toFixed(2)} km apart`];
      if (sameSeller) reasons.push("same seller");
      if (sizeRatio <= 0.15) reasons.push("similar size");
      if (priceRatio <= 0.15) reasons.push("similar asking price");
      matches.push({
        id: item.id,
        title: item.title,
        areaName: item.areaName,
        distanceKm,
        reason: reasons.join(", "),
      });
    }
  }

  return matches;
}

/**
 * LST-08: Checks whether a listing has passed the 60-day availability confirmation window.
 */
export function computeExpiryDate(from: Date = new Date()): Date {
  return new Date(from.getTime() + LISTING_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
}

export function isListingExpired(
  expiresAt: Date | string | null | undefined,
  now: Date = new Date()
): boolean {
  if (!expiresAt) return false;
  const d = typeof expiresAt === "string" ? new Date(expiresAt) : expiresAt;
  return d.getTime() < now.getTime();
}
