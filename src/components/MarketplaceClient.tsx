"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  List,
  Map as MapIcon,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type {
  BuyerRequirementRecord,
  LandListingRecord,
  PlotSizeUnit,
} from "@/db/schema";
import { DHAKA_PILOT_AREAS, LAND_TYPE_LABELS } from "@/lib/dhaka-areas";
import { EXTRA_DHAKA_REGIONS } from "@/db/dhaka-bulk-seed";
import { matchListingsToRequirement } from "@/lib/engines";
import { findNearbyPois } from "@/lib/spatial";
import { formatBdt, fromSqft, toSqft, UNIT_LABELS } from "@/lib/units";
import { DhakaMap } from "@/components/DhakaMap";

type SortOption = "newest" | "price_asc" | "price_desc" | "size_desc" | "match_desc";

const PAGE_SIZE = 4;

export function MarketplaceClient({
  initialListings,
  activeRequirement,
}: {
  initialListings: LandListingRecord[];
  activeRequirement: BuyerRequirementRecord | null;
}) {
  const [selectedArea, setSelectedArea] = useState<string>("all");
  const [landType, setLandType] = useState<string>("all");
  const [keyword, setKeyword] = useState<string>("");
  const [minBudgetBdt, setMinBudgetBdt] = useState<string>("");
  const [maxBudgetBdt, setMaxBudgetBdt] = useState<string>("");
  const [minSize, setMinSize] = useState<string>("");
  const [maxSize, setMaxSize] = useState<string>("");
  const [sizeUnit, setSizeUnit] = useState<PlotSizeUnit>("katha");
  const [minRoadWidthFt, setMinRoadWidthFt] = useState<string>("");
  const [maxTransitKm, setMaxTransitKm] = useState<string>("");
  const [roadAccessOnly, setRoadAccessOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>(
    activeRequirement ? "match_desc" : "newest"
  );
  const [page, setPage] = useState<number>(1);
  const [clusterEnabled, setClusterEnabled] = useState<boolean>(true);
  const [useActiveReq, setUseActiveReq] = useState<boolean>(Boolean(activeRequirement));
  const [viewMode, setViewMode] = useState<"split" | "list" | "map">("split");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialListings[0]?.id ?? null
  );

  const results = useMemo(() => {
    let base: Array<{
      listing: LandListingRecord;
      score: number;
      reasons: string[];
      toleranceApplied: boolean;
    }>;

    if (useActiveReq && activeRequirement) {
      base = matchListingsToRequirement(initialListings, activeRequirement);
    } else {
      const qLower = keyword.trim().toLowerCase();
      const minB = Number(minBudgetBdt);
      const maxB = Number(maxBudgetBdt);
      const minS = Number(minSize);
      const maxS = Number(maxSize);
      const minSqft = minS > 0 ? toSqft(minS, sizeUnit) : 0;
      const maxSqft = maxS > 0 ? toSqft(maxS, sizeUnit) : 0;
      const minRoad = Number(minRoadWidthFt);
      const maxTransit = Number(maxTransitKm);

      const filtered = initialListings.filter((l) => {
        if (selectedArea !== "all" && l.areaName !== selectedArea) return false;
        if (landType !== "all" && l.landType !== landType) return false;
        if (qLower) {
          const haystack = `${l.title} ${l.areaName} ${l.mouza} ${l.description ?? ""}`.toLowerCase();
          if (!haystack.includes(qLower)) return false;
        }
        if (minB > 0 && l.askingPriceBdt < minB) return false;
        if (maxB > 0 && l.askingPriceBdt > maxB) return false;
        if (minSqft > 0 && l.normalizedSizeSqft < minSqft) return false;
        if (maxSqft > 0 && l.normalizedSizeSqft > maxSqft) return false;
        if (roadAccessOnly && (l.roadWidthFt ?? 0) <= 0) return false;
        if (minRoad > 0 && (l.roadWidthFt ?? 0) < minRoad) return false;
        if (
          maxTransit > 0 &&
          (l.distanceToTransitKm == null || l.distanceToTransitKm > maxTransit)
        ) {
          return false;
        }
        return true;
      });

      base = filtered.map((listing) => {
        let score = listing.coordinateConfidence === "Reviewed" ? 84 : 74;
        const reasons: string[] = [
          `${listing.areaName} · ${LAND_TYPE_LABELS[listing.landType] ?? listing.landType}`,
        ];
        if (maxB > 0 && listing.askingPriceBdt <= maxB) {
          score += 6;
          reasons.push("Within max budget");
        }
        if (listing.roadWidthFt && listing.roadWidthFt >= 30) {
          score += 5;
          reasons.push(`${listing.roadWidthFt} ft front road`);
        }
        if (listing.distanceToTransitKm != null && listing.distanceToTransitKm <= 1.2) {
          score += 5;
          reasons.push(`${listing.distanceToTransitKm} km to transit`);
        }
        reasons.push(`Coordinate confidence: ${listing.coordinateConfidence}`);
        return {
          listing,
          score: Math.min(100, score),
          reasons,
          toleranceApplied: false,
        };
      });
    }

    const sorted = [...base].sort((a, b) => {
      if (sortBy === "price_asc") return a.listing.askingPriceBdt - b.listing.askingPriceBdt;
      if (sortBy === "price_desc") return b.listing.askingPriceBdt - a.listing.askingPriceBdt;
      if (sortBy === "size_desc") return b.listing.normalizedSizeSqft - a.listing.normalizedSizeSqft;
      if (sortBy === "match_desc") return b.score - a.score;
      return new Date(b.listing.createdAt).getTime() - new Date(a.listing.createdAt).getTime();
    });

    return sorted;
  }, [
    initialListings,
    useActiveReq,
    activeRequirement,
    selectedArea,
    landType,
    keyword,
    minBudgetBdt,
    maxBudgetBdt,
    minSize,
    maxSize,
    sizeUnit,
    minRoadWidthFt,
    maxTransitKm,
    roadAccessOnly,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageResults = results.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // GMAP-07: Load markers only for the current page of results
  const mapMarkers = pageResults.map(({ listing }) => ({
    id: listing.id,
    lat: listing.latitude,
    lng: listing.longitude,
    label: formatBdt(listing.askingPriceBdt).split(" ")[0],
    sublabel: `${listing.title} (${listing.plotSize} ${UNIT_LABELS[listing.plotSizeUnit]})`,
    active: listing.id === selectedId,
  }));

  const activeListing =
    pageResults.find((r) => r.listing.id === selectedId)?.listing ??
    pageResults[0]?.listing ??
    null;

  const computedNearby = useMemo(() => {
    if (!activeListing) return [];
    return findNearbyPois(activeListing.latitude, activeListing.longitude, {
      maxDistanceKm: 6,
      limit: 4,
    });
  }, [activeListing]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1714]">
            Marketplace &amp; Dhaka Map
          </h1>
          <p className="text-xs text-[#7a847f] mt-0.5">
            Only Approved &amp; Active listings appear here (`VER-01`). All prices are
            seller asking prices, never market value.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setClusterEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
              clusterEnabled
                ? "bg-[#e8f1e9] border-[#70853f] text-[#0b1714]"
                : "bg-white border-[#d0d4ce] text-[#7a847f]"
            }`}
            title="Toggle marker clustering (GMAP-07)"
          >
            <Layers className="h-3.5 w-3.5" />
            Cluster {clusterEnabled ? "On" : "Off"}
          </button>

          <div className="inline-flex rounded-xl bg-white border border-[#d0d4ce] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                viewMode === "split"
                  ? "bg-[#0b1714] text-[#d4f36a]"
                  : "text-[#0b1714] hover:bg-[#f4f5ef]"
              }`}
            >
              Split
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg cursor-pointer ${
                viewMode === "list"
                  ? "bg-[#0b1714] text-[#d4f36a]"
                  : "text-[#0b1714] hover:bg-[#f4f5ef]"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg cursor-pointer ${
                viewMode === "map"
                  ? "bg-[#0b1714] text-[#d4f36a]"
                  : "text-[#0b1714] hover:bg-[#f4f5ef]"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>

      {/* Hard Filter & Sort Bar */}
      <div className="rounded-2xl bg-white border border-[#d0d4ce] p-4 space-y-3">
        {activeRequirement ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#dde7d8]">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0b1714] cursor-pointer">
              <input
                type="checkbox"
                checked={useActiveReq}
                onChange={(e) => {
                  setUseActiveReq(e.target.checked);
                  setPage(1);
                }}
                className="rounded border-[#d0d4ce]"
              />
              <Sparkles className="h-3.5 w-3.5 text-[#70853f]" />
              Apply active requirement: &ldquo;{activeRequirement.title}&rdquo;
            </label>
            <Link
              href="/requirements"
              className="text-xs font-bold text-[#0b1714] underline"
            >
              Edit requirements
            </Link>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {!useActiveReq ? (
            <>
              <div>
                <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
                  Preferred Area
                </label>
                <select
                  value={selectedArea}
                  onChange={(e) => {
                    setSelectedArea(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
                >
                  <option value="all">All Dhaka Pilot Areas</option>
                  {DHAKA_PILOT_AREAS.map((a) => (
                    <option key={a.id} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                  {EXTRA_DHAKA_REGIONS.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
                  Land Type
                </label>
                <select
                  value={landType}
                  onChange={(e) => {
                    setLandType(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
                >
                  <option value="all">All Types</option>
                  {Object.entries(LAND_TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
                  Min Asking Budget (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500000}
                  value={minBudgetBdt}
                  onChange={(e) => {
                    setMinBudgetBdt(e.target.value);
                    setPage(1);
                  }}
                  placeholder="e.g. 10000000"
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
                  Max Asking Budget (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500000}
                  value={maxBudgetBdt}
                  onChange={(e) => {
                    setMaxBudgetBdt(e.target.value);
                    setPage(1);
                  }}
                  placeholder="e.g. 50000000"
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
                  Min Plot Size
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={minSize}
                  onChange={(e) => {
                    setMinSize(e.target.value);
                    setPage(1);
                  }}
                  placeholder="e.g. 3"
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
                  Max Plot Size
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={maxSize}
                  onChange={(e) => {
                    setMaxSize(e.target.value);
                    setPage(1);
                  }}
                  placeholder="e.g. 10"
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
                  Size Unit
                </label>
                <select
                  value={sizeUnit}
                  onChange={(e) => {
                    setSizeUnit(e.target.value as PlotSizeUnit);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
                >
                  {Object.entries(UNIT_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div className="sm:col-span-3 flex flex-wrap items-center gap-2 text-xs text-[#0b1714]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#70853f]" />
              <span>
                Hard filters active: Max{" "}
                <strong>{formatBdt(activeRequirement!.budgetMaxBdt)}</strong> ·{" "}
                <strong>
                  {activeRequirement!.plotSizeMin}–{activeRequirement!.plotSizeMax}{" "}
                  {UNIT_LABELS[activeRequirement!.plotSizeUnit]}
                </strong>{" "}
                · <strong>{activeRequirement!.preferredAreas.join(", ")}</strong>
              </span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
              Sort By (SRC-02)
            </label>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
            >
              <option value="newest">Newest First</option>
              <option value="match_desc">Best Match Score</option>
              <option value="price_asc">Asking Price: Low → High</option>
              <option value="price_desc">Asking Price: High → Low</option>
              <option value="size_desc">Normalized Size: Largest</option>
            </select>
          </div>
        </div>

        {!useActiveReq ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-2 border-t border-[#dde7d8] items-end">
            <div>
              <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
                Block / Mouza / Keyword
              </label>
              <input
                type="text"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g. Sector 15, DOHS, Lake..."
                className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
                Min Road Width (ft)
              </label>
              <input
                type="number"
                min={0}
                step={5}
                value={minRoadWidthFt}
                onChange={(e) => {
                  setMinRoadWidthFt(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g. 25"
                className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
                Max Transit Distance (km)
              </label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={maxTransitKm}
                onChange={(e) => {
                  setMaxTransitKm(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g. 1.5"
                className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
              />
            </div>
            <div className="flex items-center justify-between gap-2 pb-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0b1714] cursor-pointer">
                <input
                  type="checkbox"
                  checked={roadAccessOnly}
                  onChange={(e) => {
                    setRoadAccessOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="rounded border-[#d0d4ce]"
                />
                Road Access Only
              </label>
              <button
                type="button"
                onClick={() => {
                  setSelectedArea("all");
                  setLandType("all");
                  setKeyword("");
                  setMinBudgetBdt("");
                  setMaxBudgetBdt("");
                  setMinSize("");
                  setMaxSize("");
                  setSizeUnit("katha");
                  setMinRoadWidthFt("");
                  setMaxTransitKm("");
                  setRoadAccessOnly(false);
                  setPage(1);
                }}
                className="text-xs font-bold text-[#70853f] hover:text-[#0b1714] underline cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {results.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#d0d4ce] p-8 text-center space-y-2">
          <p className="text-sm font-bold text-[#0b1714]">
            No approved plots match these hard filters
          </p>
          <p className="text-xs text-[#7a847f]">
            Hard filters are never overridden silently (`SRC-04`). Try widening your budget,
            plot size, or preferred area.
          </p>
          {useActiveReq ? (
            <button
              type="button"
              onClick={() => {
                setUseActiveReq(false);
                setPage(1);
              }}
              className="mt-2 px-4 py-2 rounded-xl bg-[#0b1714] text-[#d4f36a] text-xs font-bold cursor-pointer"
            >
              Show All Pilot Plots
            </button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-5 lg:grid-cols-12 items-start">
            {viewMode !== "map" ? (
              <div
                className={`${
                  viewMode === "split" ? "lg:col-span-6" : "lg:col-span-12"
                } space-y-3`}
              >
                {pageResults.map(({ listing, score, reasons, toleranceApplied }) => {
                  const isSelected = listing.id === activeListing?.id;
                  return (
                    <div
                      key={listing.id}
                      onClick={() => setSelectedId(listing.id)}
                      className={`rounded-2xl bg-white border p-4 transition-all cursor-pointer space-y-2.5 ${
                        isSelected
                          ? "border-[#0b1714] ring-2 ring-[#d4f36a]"
                          : "border-[#d0d4ce] hover:border-[#0b1714]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-[#0b1714] text-[#d4f36a] text-[10px] font-bold">
                              Match {score}
                            </span>
                            {listing.isPilotDemo ? (
                              <span className="px-2 py-0.5 rounded bg-[#e8f1e9] text-[#0b1714] text-[10px] font-semibold">
                                Pilot Sample
                              </span>
                            ) : null}
                            {toleranceApplied ? (
                              <span className="px-2 py-0.5 rounded bg-[#f8e6db] text-[#0b1714] text-[10px] font-semibold">
                                Tolerance Applied
                              </span>
                            ) : null}
                          </div>
                          <h3 className="text-base font-bold text-[#0b1714] mt-1">
                            {listing.title}
                          </h3>
                          <p className="text-xs text-[#7a847f]">
                            {listing.areaName} · Mouza: {listing.mouza}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-extrabold text-[#0b1714]">
                            {formatBdt(listing.askingPriceBdt).split(" ")[0]}{" "}
                            {formatBdt(listing.askingPriceBdt).split(" ")[1]}
                          </div>
                          <div className="text-[10px] text-[#7a847f]">Asking price</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#0b1714] bg-[#f9faf7] rounded-xl px-3 py-2 border border-[#dde7d8]">
                        <span>
                          <strong>
                            {listing.plotSize} {UNIT_LABELS[listing.plotSizeUnit]}
                          </strong>{" "}
                          ({fromSqft(listing.normalizedSizeSqft, "sqft").toLocaleString()} sq ft)
                        </span>
                        <span>·</span>
                        <span>{LAND_TYPE_LABELS[listing.landType]}</span>
                        {listing.roadWidthFt ? (
                          <>
                            <span>·</span>
                            <span>{listing.roadWidthFt}ft road</span>
                          </>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-1.5 text-[11px] text-[#0b1714]">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e8f1e9]">
                            <CheckCircle2 className="h-3 w-3 text-[#70853f]" />
                            {listing.propertyReviewStatus}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#f4f5ef] border border-[#d0d4ce]">
                            {listing.documentReviewStatus}
                          </span>
                        </div>
                        <Link
                          href={`/listings/${listing.id}`}
                          className="px-3 py-1.5 rounded-lg bg-[#0b1714] text-[#d4f36a] text-xs font-bold hover:bg-[#142520]"
                        >
                          Inspect Plot →
                        </Link>
                      </div>

                      <p className="text-[11px] text-[#7a847f]">
                        Why matched: {reasons.join(" · ")}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : null}

            {viewMode !== "list" ? (
              <div
                className={`${
                  viewMode === "split" ? "lg:col-span-6 lg:sticky lg:top-6" : "lg:col-span-12"
                } space-y-3`}
              >
                <DhakaMap
                  markers={mapMarkers}
                  center={
                    activeListing
                      ? [activeListing.latitude, activeListing.longitude]
                      : [23.8103, 90.4125]
                  }
                  zoom={12}
                  heightClass="h-[460px]"
                  enableClustering={clusterEnabled}
                  onSelectMarker={(id) => setSelectedId(id)}
                />

                {activeListing ? (
                  <div className="rounded-2xl bg-[#0b1714] text-white p-4 border border-[#263d35] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#d4f36a]">
                        Selected Pin · {activeListing.coordinateConfidence} coordinates
                      </span>
                      <Link
                        href={`/listings/${activeListing.id}`}
                        className="text-xs font-bold text-[#d4f36a] underline"
                      >
                        Open Detail
                      </Link>
                    </div>
                    <div className="text-sm font-bold">{activeListing.title}</div>
                    <div className="text-xs text-[#e8f1e9]/80 space-y-1">
                      <div className="text-[10px] uppercase tracking-wider text-[#d4f36a]">
                        Nearby Facilities (OSM / Pilot Spatial Layer · straight-line)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {computedNearby.length > 0
                          ? computedNearby.map((p) => (
                              <span
                                key={p.id}
                                className="px-2 py-0.5 rounded-full bg-[#142520] border border-[#263d35] text-[11px]"
                              >
                                {p.name} ({p.distanceKm} km)
                              </span>
                            ))
                          : activeListing.nearbyFeatures.join(" · ") || "No nearby POIs indexed"}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Pagination Controls (SRC-02) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-[#d0d4ce] px-4 py-3 text-xs">
            <span className="text-[#7a847f]">
              Showing{" "}
              <strong className="text-[#0b1714]">
                {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, results.length)}
              </strong>{" "}
              of <strong className="text-[#0b1714]">{results.length}</strong> approved
              plot(s) · Page <strong className="text-[#0b1714]">{safePage}</strong> of{" "}
              <strong className="text-[#0b1714]">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#d0d4ce] font-semibold text-[#0b1714] hover:bg-[#f4f5ef] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0b1714] text-[#d4f36a] font-semibold disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
