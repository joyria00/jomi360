"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertCircle, Compass, Info, MapPin } from "lucide-react";
import type { LandListingRecord, LandType, PlotSizeUnit } from "@/db/schema";
import { LAND_TYPE_LABELS } from "@/lib/dhaka-areas";
import type { AreaRecommendation, InvestorPriority } from "@/lib/engines";
import { formatBdt, UNIT_LABELS } from "@/lib/units";
import { DhakaMap } from "@/components/DhakaMap";

interface AdvisorResponse {
  modelVersion: string;
  weightsVersion: string;
  snapshotDate: string;
  areas: AreaRecommendation[];
  matchingListings: LandListingRecord[];
}

export function AdvisorClient() {
  const [budgetMaxBdt, setBudgetMaxBdt] = useState("18000000");
  const [plotSizeMin, setPlotSizeMin] = useState("3");
  const [plotSizeMax, setPlotSizeMax] = useState("6");
  const [plotSizeUnit, setPlotSizeUnit] = useState<PlotSizeUnit>("katha");
  const [landType, setLandType] = useState<LandType>("residential");
  const [priorities, setPriorities] = useState<InvestorPriority[]>(["affordability"]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AdvisorResponse | null>(null);
  const [selectedAreaName, setSelectedAreaName] = useState<string | null>(null);

  function togglePriority(p: InvestorPriority) {
    setPriorities((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  }

  async function handleRunAdvisor(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budgetMaxBdt: Number(budgetMaxBdt),
          plotSizeMin: Number(plotSizeMin),
          plotSizeMax: Number(plotSizeMax),
          plotSizeUnit,
          landType,
          priorities,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to run advisor.");
        return;
      }
      setResult(data);
      setSelectedAreaName(data.areas[0]?.areaName ?? null);
    } finally {
      setLoading(false);
    }
  }

  const activeArea =
    result?.areas.find((a) => a.areaName === selectedAreaName) ??
    result?.areas[0] ??
    null;

  const plotsInSelectedArea =
    result?.matchingListings.filter((l) => l.areaName === activeArea?.areaName) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0b1714]">
          Intelligent Investment Advisor (Option C)
        </h1>
        <p className="text-xs text-[#7a847f] mt-1">
          Step 1 ranks Dhaka pilot areas using transparent weighted rules (`AreaScore`),
          then Step 2 shows verified plots inside your chosen area (`INV-01`–`INV-07`).
        </p>
      </div>

      {/* Screen 4: Investor Questionnaire */}
      <form
        onSubmit={handleRunAdvisor}
        className="rounded-2xl bg-white border border-[#d0d4ce] p-5 space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-xs font-semibold text-[#0b1714] mb-1">
              Max Budget (BDT)
            </label>
            <input
              type="number"
              required
              min={1}
              step={500000}
              value={budgetMaxBdt}
              onChange={(e) => setBudgetMaxBdt(e.target.value)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0b1714] mb-1">
              Min Size
            </label>
            <input
              type="number"
              required
              min={0.1}
              step="any"
              value={plotSizeMin}
              onChange={(e) => setPlotSizeMin(e.target.value)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0b1714] mb-1">
              Max Size
            </label>
            <input
              type="number"
              required
              min={0.1}
              step="any"
              value={plotSizeMax}
              onChange={(e) => setPlotSizeMax(e.target.value)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0b1714] mb-1">
              Unit
            </label>
            <select
              value={plotSizeUnit}
              onChange={(e) => setPlotSizeUnit(e.target.value as PlotSizeUnit)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
            >
              {Object.entries(UNIT_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0b1714] mb-1">
              Land Type
            </label>
            <select
              value={landType}
              onChange={(e) => setLandType(e.target.value as LandType)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
            >
              {Object.entries(LAND_TYPE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#7a847f]">Priorities:</span>
            {(
              [
                ["affordability", "Affordability"],
                ["accessibility", "Accessibility"],
                ["environment", "Lower Environmental Risk"],
              ] as const
            ).map(([key, label]) => {
              const active = priorities.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => togglePriority(key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                    active
                      ? "bg-[#0b1714] text-[#d4f36a] border-[#0b1714]"
                      : "bg-white text-[#0b1714] border-[#d0d4ce]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b1714] text-[#d4f36a] text-xs font-bold hover:bg-[#142520] cursor-pointer"
          >
            <Compass className="h-4 w-4" />
            {loading ? "Scoring areas..." : "Show Recommended Areas"}
          </button>
        </div>

        <p className="text-[11px] text-[#7a847f]">
          <strong>Decision support only (`EXP-04`):</strong> Scores estimate suitability
          and match quality, never future appreciation, resale value, or guaranteed profit.
        </p>
      </form>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Screen 5: Area Shortlist */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#7a847f]">
              <span className="font-bold text-[#0b1714]">
                Step 1 · Ranked Dhaka Areas ({result.areas.length})
              </span>
              <span>
                {result.modelVersion} · Snapshot {result.snapshotDate}
              </span>
            </div>

            {result.areas.map((area, idx) => {
              const selected = area.areaName === activeArea?.areaName;
              return (
                <div
                  key={area.areaId}
                  onClick={() => setSelectedAreaName(area.areaName)}
                  className={`rounded-2xl bg-white border p-4 cursor-pointer space-y-3 ${
                    selected
                      ? "border-[#0b1714] ring-2 ring-[#d4f36a]"
                      : "border-[#d0d4ce] hover:border-[#0b1714]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#0b1714] text-[#d4f36a] text-xs font-bold">
                          #{idx + 1} · {area.totalScore}/100
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            area.confidence === "High"
                              ? "bg-[#e8f1e9] text-[#0b1714]"
                              : area.confidence === "Medium"
                                ? "bg-[#f8e6db] text-[#0b1714]"
                                : "bg-rose-50 text-rose-800"
                          }`}
                        >
                          Confidence: {area.confidence}
                        </span>
                        {area.isStale ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#f8e6db] text-[#0b1714] text-[10px] font-semibold">
                            Stale indicator
                          </span>
                        ) : null}
                      </div>
                      <h3 className="text-base font-bold text-[#0b1714] mt-1">
                        {area.areaName}
                      </h3>
                      <p className="text-xs text-[#7a847f]">
                        {area.zone} · Asking samples: {area.sampleSize} · Fitting plots:{" "}
                        {area.matchingPlotCount}
                      </p>
                    </div>
                  </div>

                  {/* Factor bars */}
                  <div className="grid gap-2 sm:grid-cols-3">
                    {area.factors.map((f) => (
                      <div
                        key={f.key}
                        className="rounded-lg bg-[#f9faf7] border border-[#dde7d8] p-2 text-[11px]"
                      >
                        <div className="flex justify-between font-semibold text-[#0b1714]">
                          <span>{f.label}</span>
                          <span>{f.score != null ? `${f.score}` : "Not scored"}</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-[#dde7d8] overflow-hidden">
                          {f.score != null ? (
                            <div
                              className="h-full bg-[#0b1714]"
                              style={{ width: `${f.score}%` }}
                            />
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>

                  {area.matchingPlotCount === 0 ? (
                    <div className="rounded-lg bg-[#f8e6db] px-3 py-1.5 text-xs text-[#0b1714] font-medium">
                      No matching verified plots currently (`I = 0`)
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Dark Explanation Panel + Map + Step 2 Plots */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-6">
            <DhakaMap
              markers={result.areas.map((a) => ({
                id: a.areaName,
                lat: a.lat,
                lng: a.lng,
                label: `${a.totalScore}`,
                sublabel: `${a.areaName} (${a.confidence} confidence)`,
                active: a.areaName === activeArea?.areaName,
              }))}
              center={
                activeArea ? [activeArea.lat, activeArea.lng] : [23.8103, 90.4125]
              }
              zoom={11}
              heightClass="h-60"
              onSelectMarker={(name) => setSelectedAreaName(name)}
            />

            {activeArea ? (
              <div className="rounded-2xl bg-[#0b1714] text-white border border-[#263d35] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#d4f36a] flex items-center gap-1.5">
                    <Info className="h-4 w-4" />
                    Explanation Panel ({activeArea.areaName})
                  </span>
                  <span className="text-[11px] text-[#808681]">
                    {activeArea.sourceDate}
                  </span>
                </div>
                <p className="text-xs text-[#e8f1e9]/85">{activeArea.caveat}</p>
                <div className="space-y-1.5 text-xs">
                  {activeArea.factors.map((f) => (
                    <div
                      key={f.key}
                      className="flex items-center justify-between py-1 border-b border-[#263d35]"
                    >
                      <span className="text-[#e8f1e9]">
                        {f.label} ({f.weightPct}%)
                      </span>
                      <span className="font-mono text-[#d4f36a]">
                        {f.score != null ? `${f.score}/100` : "Not scored"}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-[#808681]">
                  Source: {activeArea.source} · Weights rescaled automatically when factors
                  are missing (`EXP-02`).
                </p>
              </div>
            ) : null}

            {/* Step 2: Plots inside selected area */}
            <div className="rounded-2xl bg-white border border-[#d0d4ce] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0b1714] flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#70853f]" />
                  Step 2 · Matching Plots in {activeArea?.areaName}
                </h2>
                <span className="text-xs font-bold text-[#0b1714]">
                  {plotsInSelectedArea.length}
                </span>
              </div>

              {plotsInSelectedArea.length === 0 ? (
                <div className="rounded-xl bg-[#f9faf7] border border-[#dde7d8] p-4 text-xs text-[#7a847f] flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-[#70853f] shrink-0 mt-0.5" />
                  <span>
                    No Approved, Active plots in this area match your current budget and
                    normalized size range (`INV-05`).
                  </span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {plotsInSelectedArea.map((plot) => (
                    <Link
                      key={plot.id}
                      href={`/listings/${plot.id}`}
                      className="block rounded-xl border border-[#d0d4ce] p-3 hover:border-[#0b1714] transition-colors"
                    >
                      <div className="flex justify-between gap-2">
                        <span className="text-xs font-bold text-[#0b1714]">
                          {plot.title}
                        </span>
                        <span className="text-xs font-extrabold text-[#0b1714]">
                          {formatBdt(plot.askingPriceBdt).split(" ")[0]}{" "}
                          {formatBdt(plot.askingPriceBdt).split(" ")[1]}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#7a847f] mt-1">
                        {plot.plotSize} {UNIT_LABELS[plot.plotSizeUnit]} ·{" "}
                        {plot.propertyReviewStatus}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
