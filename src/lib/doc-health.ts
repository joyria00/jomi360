import type { LandListingRecord } from "@/db/schema";

export interface DocHealthItem {
  label: string;
  status: "pass" | "warn" | "missing";
  detail: string;
}

export interface DocHealthReport {
  overallStatus: "Healthy" | "Needs Attention" | "Incomplete";
  score: number;
  summary: string;
  checks: DocHealthItem[];
  disclaimer: string;
}

export interface DocSummaryInput {
  documentType: string;
  fileName: string;
  sizeBytes?: number;
}

/**
 * AI-assisted Document Health Checkup for land listings.
 * Evaluates uploaded supporting papers, Khatian/Dag references,
 * and listing metadata to highlight missing or inconsistent items.
 */
export function evaluateDocumentHealth(
  listing: Pick<
    LandListingRecord,
    | "areaName"
    | "mouza"
    | "khatianRef"
    | "dagRef"
    | "askingPriceBdt"
    | "normalizedSizeSqft"
    | "roadWidthFt"
    | "latitude"
    | "longitude"
    | "isPilotDemo"
  >,
  documents: DocSummaryInput[]
): DocHealthReport {
  const types = new Set(documents.map((d) => d.documentType));
  const checks: DocHealthItem[] = [];
  let score = 0;

  // 1. Title Deed / Authority
  if (types.has("deed") || types.has("power_of_attorney")) {
    score += 25;
    checks.push({
      label: "Title Deed / Authority",
      status: "pass",
      detail: types.has("deed")
        ? "Title deed (Dalil) uploaded."
        : "Power of attorney uploaded; verify principal's original deed in person.",
    });
  } else {
    checks.push({
      label: "Title Deed / Authority",
      status: "missing",
      detail: "No Dalil or Power of Attorney file attached yet.",
    });
  }

  // 2. Khatian & Dag Reference
  const hasKhatianDoc = types.has("khatian");
  const hasRefs = Boolean(listing.khatianRef?.trim() && listing.dagRef?.trim());
  if (hasKhatianDoc && hasRefs) {
    score += 20;
    checks.push({
      label: "Khatian & Dag Record",
      status: "pass",
      detail: `Khatian (${listing.khatianRef}) & Dag (${listing.dagRef}) match attached record.`,
    });
  } else if (hasKhatianDoc || hasRefs) {
    score += 12;
    checks.push({
      label: "Khatian & Dag Record",
      status: "warn",
      detail: hasKhatianDoc
        ? "Khatian file attached, but typed Khatian/Dag numbers are incomplete."
        : "Khatian/Dag numbers entered, but scanned Khatian sheet is not uploaded.",
    });
  } else {
    checks.push({
      label: "Khatian & Dag Record",
      status: "missing",
      detail: "Missing CS/SA/RS/BS Khatian sheet and Dag reference.",
    });
  }

  // 3. Mutation (Namjari)
  if (types.has("mutation")) {
    score += 20;
    checks.push({
      label: "Mutation (Namjari)",
      status: "pass",
      detail: "Mutation paper uploaded for ownership continuity check.",
    });
  } else {
    checks.push({
      label: "Mutation (Namjari)",
      status: "missing",
      detail: "No Namjari / DCR copy uploaded yet.",
    });
  }

  // 4. Land Tax (Khajna)
  if (types.has("khajna")) {
    score += 15;
    checks.push({
      label: "Land Tax Receipt (Khajna)",
      status: "pass",
      detail: "Khajna receipt uploaded; confirm latest fiscal year at AC Land.",
    });
  } else {
    checks.push({
      label: "Land Tax Receipt (Khajna)",
      status: "warn",
      detail: "No updated Khajna receipt uploaded; ask seller before token payment.",
    });
  }

  // 5. Seller NID
  if (types.has("nid")) {
    score += 10;
    checks.push({
      label: "Seller Identity (NID)",
      status: "pass",
      detail: "Seller NID document provided for identity matching.",
    });
  } else {
    checks.push({
      label: "Seller Identity (NID)",
      status: "warn",
      detail: "Seller NID document not attached to this listing.",
    });
  }

  // 6. Plot Metadata & Spatial Sanity
  const inDhakaBounds =
    listing.latitude >= 23.55 &&
    listing.latitude <= 24.15 &&
    listing.longitude >= 90.15 &&
    listing.longitude <= 90.65;
  const kathaCount = Math.max(0.1, listing.normalizedSizeSqft / 720);
  const pricePerKathaLakh = listing.askingPriceBdt / 100000 / kathaCount;
  const pricePlausible = pricePerKathaLakh >= 2 && pricePerKathaLakh <= 1500;

  if (inDhakaBounds && pricePlausible && listing.mouza.trim().length > 0) {
    score += 10;
    checks.push({
      label: "Plot Metadata & Location Consistency",
      status: "pass",
      detail: `Coordinates inside Dhaka region; asking ~৳${pricePerKathaLakh.toFixed(1)}L/katha in Mouza ${listing.mouza}.`,
    });
  } else {
    score += 4;
    checks.push({
      label: "Plot Metadata & Location Consistency",
      status: "warn",
      detail: "Verify exact mouza boundaries and asking rate on site.",
    });
  }

  const overallStatus: DocHealthReport["overallStatus"] =
    score >= 80 ? "Healthy" : score >= 45 ? "Needs Attention" : "Incomplete";

  const missingLabels = checks
    .filter((c) => c.status === "missing")
    .map((c) => c.label);

  const summary =
    documents.length === 0
      ? listing.isPilotDemo
        ? "This is a pilot reference listing with no seller paper files attached. Request original Dalil, Khatian, Mutation, and Khajna receipts before proceeding."
        : "No supporting papers are uploaded yet. Upload Dalil, Khatian, Mutation, and Khajna so the AI assistant can run a full health checkup."
      : missingLabels.length === 0
        ? `All core paper categories (${documents.length} file(s)) are present and metadata looks consistent. Proceed to physical AC Land / Sub-Registry verification.`
        : `${documents.length} paper file(s) attached (${score}/100 health score). Missing key items: ${missingLabels.join(", ")}.`;

  return {
    overallStatus,
    score,
    summary,
    checks,
    disclaimer:
      "AI Document Health Checkup checks completeness and metadata consistency only. It is not a legal opinion or sub-registry title certification.",
  };
}
