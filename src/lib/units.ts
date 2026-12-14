import type { PlotSizeUnit } from "@/db/schema";

/**
 * Standard Bangladesh / Dhaka land area conversions to canonical square feet.
 * 1 katha = 720 sq ft (RAJUK / Dhaka standard)
 * 1 bigha = 20 katha = 14,400 sq ft
 * 1 decimal (shotok) = 435.6 sq ft (1/100 acre)
 * 1 acre = 43,560 sq ft
 */
export const SQFT_PER_UNIT: Record<PlotSizeUnit, number> = {
  sqft: 1,
  decimal: 435.6,
  katha: 720,
  bigha: 14400,
  acre: 43560,
};

export const UNIT_LABELS: Record<PlotSizeUnit, string> = {
  katha: "Katha",
  bigha: "Bigha",
  decimal: "Decimal (Shotok)",
  sqft: "Sq Ft",
  acre: "Acre",
};

export function toSqft(value: number, unit: PlotSizeUnit): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("Land size must be a valid non-negative number.");
  }
  return Math.round(value * SQFT_PER_UNIT[unit] * 100) / 100;
}

export function fromSqft(sqft: number, unit: PlotSizeUnit): number {
  return Math.round((sqft / SQFT_PER_UNIT[unit]) * 100) / 100;
}

export function formatBdt(amount: number): string {
  if (!Number.isFinite(amount)) return "৳0";
  if (amount >= 10_000_000) {
    const crore = amount / 10_000_000;
    return `৳${crore.toFixed(2).replace(/\.00$/, "")} Cr (৳${amount.toLocaleString("en-BD")})`;
  }
  if (amount >= 100_000) {
    const lakh = amount / 100_000;
    return `৳${lakh.toFixed(2).replace(/\.00$/, "")} Lakh (৳${amount.toLocaleString("en-BD")})`;
  }
  return `৳${amount.toLocaleString("en-BD")}`;
}

export function computeEffectiveBudgetMax(
  budgetMaxBdt: number,
  toleranceEnabled: boolean,
  tolerancePct: number
): number {
  if (!toleranceEnabled || tolerancePct <= 0) {
    return budgetMaxBdt;
  }
  return Math.round(budgetMaxBdt * (1 + tolerancePct / 100));
}
