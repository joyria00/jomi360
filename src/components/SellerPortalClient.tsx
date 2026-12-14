"use client";

import { useState } from "react";
import { MapPin, Plus } from "lucide-react";
import type { LandListingRecord, LandType, PlotSizeUnit } from "@/db/schema";
import { DHAKA_PILOT_AREAS, LAND_TYPE_LABELS } from "@/lib/dhaka-areas";
import { formatBdt, UNIT_LABELS } from "@/lib/units";
import { DhakaMap } from "@/components/DhakaMap";

export function SellerPortalClient({
  initialListings,
}: {
  initialListings: LandListingRecord[];
}) {
  const [listings, setListings] = useState<LandListingRecord[]>(initialListings);
  const [title, setTitle] = useState("");
  const [areaName, setAreaName] = useState(DHAKA_PILOT_AREAS[0].name);
  const [mouza, setMouza] = useState("");
  const [latitude, setLatitude] = useState(23.8838);
  const [longitude, setLongitude] = useState(90.3652);
  const [plotSize, setPlotSize] = useState("5");
  const [plotSizeUnit, setPlotSizeUnit] = useState<PlotSizeUnit>("katha");
  const [askingPriceBdt, setAskingPriceBdt] = useState("15000000");
  const [landType, setLandType] = useState<LandType>("residential");
  const [roadWidthFt, setRoadWidthFt] = useState("25");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          areaName,
          mouza,
          latitude,
          longitude,
          plotSize: Number(plotSize),
          plotSizeUnit,
          askingPriceBdt: Number(askingPriceBdt),
          landType,
          roadWidthFt: roadWidthFt.trim() ? Number(roadWidthFt) : null,
          description,
          submitForReview: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to submit listing.");
        return;
      }
      setListings((prev) => [data.listing, ...prev]);
      setTitle("");
      setMouza("");
      setDescription("");
      setMsg("Listing submitted as Pending for reviewer inspection.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0b1714]">Seller Listing Portal</h1>
        <p className="text-xs text-[#7a847f] mt-1">
          Drop a pin on the Dhaka map, enter structured size and asking price in BDT, and
          track reviewer status (`SEL-01`, `LST-01`–`LST-04`).
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl bg-white border border-[#d0d4ce] p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#0b1714]">Submit Land Listing</h2>
          {error ? (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
              {error}
            </div>
          ) : null}
          {msg ? (
            <div className="rounded-lg bg-[#e8f1e9] border border-[#dde7d8] p-3 text-xs text-[#0b1714] font-semibold">
              {msg}
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-[#0b1714] mb-1">
              Listing title
            </label>
            <input
              type="text"
              required
              minLength={5}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 5 Katha South-Facing Plot — Uttara Sector 15"
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#0b1714] mb-1">
                Pilot area
              </label>
              <select
                value={areaName}
                onChange={(e) => setAreaName(e.target.value)}
                className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
              >
                {DHAKA_PILOT_AREAS.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0b1714] mb-1">
                Mouza / Sector
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={mouza}
                onChange={(e) => setMouza(e.target.value)}
                placeholder="e.g. Dhour / Sector 15"
                className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#0b1714] mb-1">
                Size
              </label>
              <input
                type="number"
                required
                min={0.1}
                step="any"
                value={plotSize}
                onChange={(e) => setPlotSize(e.target.value)}
                className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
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
                Asking price (BDT)
              </label>
              <input
                type="number"
                required
                min={1}
                step={100000}
                value={askingPriceBdt}
                onChange={(e) => setAskingPriceBdt(e.target.value)}
                className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#0b1714] mb-1">
                Land type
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
            <div>
              <label className="block text-xs font-semibold text-[#0b1714] mb-1">
                Road width (ft)
              </label>
              <input
                type="number"
                min={4}
                max={300}
                value={roadWidthFt}
                onChange={(e) => setRoadWidthFt(e.target.value)}
                className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0b1714] flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#70853f]" />
                Pin Location (click map to adjust)
              </span>
              <span className="font-mono text-[11px] text-[#7a847f]">
                {latitude.toFixed(4)}, {longitude.toFixed(4)}
              </span>
            </div>
            <DhakaMap
              markers={[
                {
                  id: "seller-pin",
                  lat: latitude,
                  lng: longitude,
                  label: "Plot Pin",
                  active: true,
                },
              ]}
              center={[latitude, longitude]}
              zoom={12}
              heightClass="h-56"
              onPickLocation={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0b1714] mb-1">
              Description &amp; road access notes
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe facing, road access, utility status, and document availability..."
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1714] px-4 py-2.5 text-xs font-bold text-[#d4f36a] hover:bg-[#142520] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {submitting ? "Submitting..." : "Submit Listing for Review"}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-base font-bold text-[#0b1714]">
            Your Submissions ({listings.length})
          </h2>
          {listings.length === 0 ? (
            <div className="rounded-2xl bg-white border border-dashed border-[#d0d4ce] p-6 text-xs text-[#7a847f]">
              No seller listings submitted yet.
            </div>
          ) : (
            listings.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-[#d0d4ce] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-bold text-[#0b1714]">{item.title}</div>
                  <span className="px-2 py-0.5 rounded-full bg-[#0b1714] text-[#d4f36a] text-[10px] font-bold uppercase">
                    {item.publishedStatus}
                  </span>
                </div>
                <div className="text-xs text-[#7a847f]">
                  {item.areaName} · {item.plotSize} {UNIT_LABELS[item.plotSizeUnit]} ·{" "}
                  {formatBdt(item.askingPriceBdt)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
