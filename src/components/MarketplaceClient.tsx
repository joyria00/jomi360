"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  List,
  Map as MapIcon,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type { BuyerRequirementRecord, LandListingRecord } from "@/db/schema";
import { DHAKA_PILOT_AREAS, LAND_TYPE_LABELS } from "@/lib/dhaka-areas";
import { matchListingsToRequirement } from "@/lib/engines";
import { formatBdt, fromSqft, UNIT_LABELS } from "@/lib/units";
import { DhakaMap } from "@/components/DhakaMap";

export function MarketplaceClient({
  initialListings,
  activeRequirement,
}: {
  initialListings: LandListingRecord[];
  activeRequirement: BuyerRequirementRecord | null;
}) {
  const [selectedArea, setSelectedArea] = useState<string>("all");
  const [landType, setLandType] = useState<string>("all");
  const [maxBudgetBdt, setMaxBudgetBdt] = useState<string>("");
  const [useActiveReq, setUseActiveReq] = useState<boolean>(Boolean(activeRequirement));
  const [viewMode, setViewMode] = useState<"split" | "list" | "map">("split");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialListings[0]?.id ?? null
  );

  const results = useMemo(() => {
    if (useActiveReq && activeRequirement) {
      return matchListingsToRequirement(initialListings, activeRequirement);
    }

    const filtered = initialListings.filter((l) => {
      if (selectedArea !== "all" && l.areaName !== selectedArea) return false;
      if (landType !== "all" && l.landType !== landType) return false;
      const maxB = Number(maxBudgetBdt);
      if (maxB > 0 && l.askingPriceBdt > maxB) return false;
      return true;
    });

    return filtered.map((listing) => ({
      listing,
      score: listing.coordinateConfidence === "Reviewed" ? 90 : 75,
      reasons: [
        `${listing.areaName} · ${LAND_TYPE_LABELS[listing.landType] ?? listing.landType}`,
        `Coordinate confidence: ${listing.coordinateConfidence}`,
      ],
      toleranceApplied: false,
    }));
  }, [
    initialListings,
    useActiveReq,
    activeRequirement,
    selectedArea,
    landType,
    maxBudgetBdt,
  ]);

  const mapMarkers = results.map(({ listing }) => ({
    id: listing.id,
    lat: listing.latitude,
    lng: listing.longitude,
    label: formatBdt(listing.askingPriceBdt).split(" ")[0],
    sublabel: `${listing.title} (${listing.plotSize} ${UNIT_LABELS[listing.plotSizeUnit]})`,
    active: listing.id === selectedId,
  }));

  const activeListing =
    results.find((r) => r.listing.id === selectedId)?.listing ??
    results[0]?.listing ??
    null;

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

      {/* Hard Filter Bar matching Screen 1 wireframe */}
      <div className="rounded-2xl bg-white border border-[#d0d4ce] p-4 space-y-3">
        {activeRequirement ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#dde7d8]">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0b1714] cursor-pointer">
              <input
                type="checkbox"
                checked={useActiveReq}
                onChange={(e) => setUseActiveReq(e.target.checked)}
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

        {!useActiveReq ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#7a847f] mb-1">
                Preferred Area
              </label>
              <select
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
              >
                <option value="all">All Dhaka Pilot Areas</option>
                {DHAKA_PILOT_AREAS.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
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
                onChange={(e) => setLandType(e.target.value)}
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
                Max Asking Budget (BDT)
              </label>
              <input
                type="number"
                min={0}
                step={500000}
                value={maxBudgetBdt}
                onChange={(e) => setMaxBudgetBdt(e.target.value)}
                placeholder="e.g. 20000000"
                className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#0b1714]">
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
              onClick={() => setUseActiveReq(false)}
              className="mt-2 px-4 py-2 rounded-xl bg-[#0b1714] text-[#d4f36a] text-xs font-bold cursor-pointer"
            >
              Show All Pilot Plots
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {viewMode !== "map" ? (
            <div
              className={`${
                viewMode === "split" ? "lg:col-span-6" : "lg:col-span-12"
              } space-y-3`}
            >
              {results.map(({ listing, score, reasons, toleranceApplied }) => {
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
                  <div className="text-xs text-[#e8f1e9]/80">
                    Nearby: {activeListing.nearbyFeatures.join(" · ") || "OSM layer pending"}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
