"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Camera,
  CheckCircle2,
  Compass,
  FileText,
  Flag,
  MapPin,
  Send,
  Sparkles,
  UserCheck,
} from "lucide-react";
import type { EnquiryRecord, LandListingRecord } from "@/db/schema";
import type { DocHealthReport } from "@/lib/doc-health";
import { LAND_TYPE_LABELS } from "@/lib/dhaka-areas";
import type { NearbyPoiResult } from "@/lib/spatial";
import { formatBdt, fromSqft, UNIT_LABELS } from "@/lib/units";
import { DhakaMap } from "@/components/DhakaMap";

const DUE_DILIGENCE_CHECKLIST = [
  "Original title deed (Dalil) chain & bia deeds",
  "Encumbrance / non-encumbrance (NEC) check",
  "Up-to-date Mutation (Namjari) & Khatian",
  "Land development tax (Khajna) receipts",
  "Physical possession & boundary demarcation",
  "Verified road access & right of way",
  "RAJUK DAP / zoning & flood-zone check",
  "Co-owner or power-of-attorney authority",
];

interface SellerInfo {
  name: string;
  roleLabel: string;
  authorityType: string;
  identityStatus: string;
  authorityStatus: string;
  contactVisibility: string;
  email: string | null;
  phone: string | null;
  isPilotReference: boolean;
}

interface DocMeta {
  id: string;
  documentType: string;
  fileName: string;
  sizeBytes: number;
  createdAt: string;
}

export function ListingDetailClient({
  listing,
  sellerInfo,
  documents,
  initialDocHealth,
  nearbyPois,
  initialEnquiries,
  isSignedIn,
}: {
  listing: LandListingRecord;
  sellerInfo: SellerInfo;
  documents: DocMeta[];
  initialDocHealth: DocHealthReport;
  nearbyPois: NearbyPoiResult[];
  initialEnquiries: EnquiryRecord[];
  isSignedIn: boolean;
}) {
  const [visualMode, setVisualMode] = useState<"photo" | "map">("photo");
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>(initialEnquiries);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [enquiryErr, setEnquiryErr] = useState<string | null>(null);

  const [docHealth, setDocHealth] = useState<DocHealthReport>(initialDocHealth);
  const [runningAiCheck, setRunningAiCheck] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const satelliteImgUrl = mapsKey
    ? `https://maps.googleapis.com/maps/api/staticmap?center=${listing.latitude},${listing.longitude}&zoom=17&size=960x500&maptype=hybrid&markers=color:0xd4f36a|${listing.latitude},${listing.longitude}&key=${mapsKey}`
    : "/images/hero-dhaka-aerial.jpg";

  const kathaCount = Math.max(0.1, listing.normalizedSizeSqft / 720);
  const pricePerKathaBdt = Math.round(listing.askingPriceBdt / kathaCount);

  async function handleRunAiHealthCheck() {
    setRunningAiCheck(true);
    try {
      const res = await fetch(`/api/listings/${listing.id}/doc-health`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.health) setDocHealth(data.health);
      }
    } finally {
      setRunningAiCheck(false);
    }
  }

  async function handleSendEnquiry(e: React.FormEvent) {
    e.preventDefault();
    setEnquiryErr(null);
    setSending(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId: listing.id, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEnquiryErr(data.error ?? "Unable to send enquiry.");
        return;
      }
      setEnquiries((prev) => [data.enquiry, ...prev]);
      setMessage("");
    } finally {
      setSending(false);
    }
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    setReportStatus(null);
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId: listing.id, reason: reportReason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setReportStatus(data.error ?? "Failed to submit report.");
      return;
    }
    setReportStatus("Report recorded for admin inspection.");
    setReportReason("");
    setReportOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0b1714] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Marketplace
        </Link>
        {listing.isPilotDemo ? (
          <span className="px-2.5 py-1 rounded-full bg-[#e8f1e9] border border-[#dde7d8] text-xs font-semibold text-[#0b1714]">
            Pilot Sample Listing
          </span>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Real Plot Picture, In-Depth Land Profile, Description & Surroundings */}
        <div className="lg:col-span-7 space-y-5">
          {/* Plot Visual (Aerial/Satellite Photo + Interactive Map Toggle) */}
          <div className="rounded-2xl bg-white border border-[#d0d4ce] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#dde7d8] flex flex-wrap items-center justify-between gap-2 bg-[#f9faf7]">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0b1714]">
                <Camera className="h-4 w-4 text-[#70853f]" />
                Plot Aerial View &amp; Location
              </div>
              <div className="inline-flex rounded-lg bg-white border border-[#d0d4ce] p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setVisualMode("photo")}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    visualMode === "photo"
                      ? "bg-[#0b1714] text-[#d4f36a]"
                      : "text-[#0b1714]"
                  }`}
                >
                  Satellite / Plot View
                </button>
                <button
                  type="button"
                  onClick={() => setVisualMode("map")}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    visualMode === "map"
                      ? "bg-[#0b1714] text-[#d4f36a]"
                      : "text-[#0b1714]"
                  }`}
                >
                  Interactive Map
                </button>
              </div>
            </div>

            {visualMode === "photo" ? (
              <div className="relative h-72 sm:h-80 w-full bg-[#0b1714]">
                <img
                  src={satelliteImgUrl}
                  alt={`${listing.title} aerial view`}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0b1714]/85 via-[#0b1714]/35 to-transparent p-4 flex flex-wrap items-end justify-between gap-2 text-white">
                  <div>
                    <div className="text-[11px] font-semibold text-[#d4f36a]">
                      {listing.areaName} · Mouza {listing.mouza}
                    </div>
                    <div className="text-xs font-medium text-white/90">
                      {listing.latitude.toFixed(4)}° N, {listing.longitude.toFixed(4)}° E (
                      {listing.coordinateConfidence})
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-semibold">
                    {mapsKey ? "Google Satellite Hybrid" : "Dhaka Aerial Reference"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4">
                <DhakaMap
                  markers={[
                    {
                      id: listing.id,
                      lat: listing.latitude,
                      lng: listing.longitude,
                      label: listing.areaName.split(" ")[0],
                      active: true,
                    },
                  ]}
                  center={[listing.latitude, listing.longitude]}
                  zoom={15}
                  heightClass="h-72"
                />
              </div>
            )}
          </div>

          {/* In-Depth Land Specifications & Full Description */}
          <div className="rounded-2xl bg-white border border-[#d0d4ce] p-6 space-y-5">
            <div>
              <span className="text-xs font-semibold text-[#70853f]">
                {listing.areaName} · Mouza: {listing.mouza}
              </span>
              <h1 className="text-2xl font-bold text-[#0b1714] mt-1">{listing.title}</h1>
            </div>

            <div className="grid gap-3 sm:grid-cols-4 bg-[#f9faf7] border border-[#dde7d8] rounded-xl p-4">
              <div>
                <div className="text-[11px] text-[#7a847f]">Asking Price</div>
                <div className="text-base font-extrabold text-[#0b1714] mt-0.5">
                  {formatBdt(listing.askingPriceBdt)}
                </div>
                <div className="text-[11px] text-[#7a847f]">
                  ~{formatBdt(pricePerKathaBdt)} / katha
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#7a847f]">Plot Size</div>
                <div className="text-base font-bold text-[#0b1714] mt-0.5">
                  {listing.plotSize} {UNIT_LABELS[listing.plotSizeUnit]}
                </div>
                <div className="text-[11px] text-[#7a847f]">
                  {fromSqft(listing.normalizedSizeSqft, "sqft").toLocaleString()} sq ft ·{" "}
                  {fromSqft(listing.normalizedSizeSqft, "decimal")} dec
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#7a847f]">Land Type</div>
                <div className="text-base font-bold text-[#0b1714] mt-0.5">
                  {LAND_TYPE_LABELS[listing.landType]}
                </div>
                <div className="text-[11px] text-[#7a847f]">
                  {listing.roadWidthFt ? `${listing.roadWidthFt} ft front road` : "Road width N/A"}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#7a847f]">Transit Access</div>
                <div className="text-base font-bold text-[#0b1714] mt-0.5">
                  {listing.distanceToTransitKm != null
                    ? `${listing.distanceToTransitKm} km`
                    : "Not scored"}
                </div>
                <div className="text-[11px] text-[#7a847f]">
                  {listing.khatianRef ? `Khatian: ${listing.khatianRef}` : "Khatian on request"}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#70853f]">
                In-Depth Land Description
              </h2>
              <p className="text-sm text-[#0b1714] leading-relaxed">{listing.description}</p>
            </div>

            {/* Land & Record Metadata Grid */}
            <dl className="grid gap-2 sm:grid-cols-2 text-xs pt-2 border-t border-[#dde7d8]">
              <div className="flex justify-between py-1">
                <dt className="text-[#7a847f]">Mouza / Block</dt>
                <dd className="font-semibold text-[#0b1714]">{listing.mouza}</dd>
              </div>
              <div className="flex justify-between py-1">
                <dt className="text-[#7a847f]">Khatian / Dag Ref</dt>
                <dd className="font-semibold text-[#0b1714]">
                  {listing.khatianRef || listing.dagRef
                    ? `${listing.khatianRef ?? "—"} / ${listing.dagRef ?? "—"}`
                    : "Provided on enquiry"}
                </dd>
              </div>
              <div className="flex justify-between py-1">
                <dt className="text-[#7a847f]">Coordinate Confidence</dt>
                <dd className="font-semibold text-[#0b1714]">
                  {listing.coordinateConfidence} ({listing.coordinateSource})
                </dd>
              </div>
              <div className="flex justify-between py-1">
                <dt className="text-[#7a847f]">Last Confirmed</dt>
                <dd className="font-semibold text-[#0b1714]">
                  {new Date(listing.lastConfirmedAt).toLocaleDateString()}
                </dd>
              </div>
            </dl>
          </div>

          {/* Surrounding Roads, Transit & Facilities */}
          <div className="rounded-2xl bg-white border border-[#d0d4ce] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0b1714] flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-[#70853f]" />
                Surrounding Area &amp; Nearby Infrastructure
              </h2>
              <span className="text-[11px] text-[#7a847f]">Straight-line distance</span>
            </div>

            {listing.nearbyFeatures.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {listing.nearbyFeatures.map((f) => (
                  <span
                    key={f}
                    className="px-2.5 py-1 rounded-full bg-[#e8f1e9] text-[#0b1714] text-xs font-medium"
                  >
                    {f}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="grid gap-2 sm:grid-cols-2">
              {nearbyPois.map((poi) => (
                <div
                  key={poi.name}
                  className="rounded-xl bg-[#f9faf7] border border-[#dde7d8] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0b1714] truncate">{poi.name}</div>
                    <div className="text-[10px] uppercase tracking-wider text-[#70853f]">
                      {poi.category}
                    </div>
                  </div>
                  <span className="shrink-0 font-bold text-[#0b1714] flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-[#70853f]" />
                    {poi.distanceKm.toFixed(1)} km
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Seller Info + Linked Direct Message, AI Paper Health Check, Checklist, Report */}
        <div className="lg:col-span-5 space-y-5">
          {/* Seller Information & Linked Direct Message Card */}
          <div className="rounded-2xl bg-[#0b1714] text-white border border-[#263d35] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[#d4f36a] font-bold text-xs uppercase tracking-wider">
                  <UserCheck className="h-4 w-4" />
                  Listed By · Seller Information
                </div>
                <h2 className="text-lg font-bold text-white mt-1">{sellerInfo.name}</h2>
                <p className="text-xs text-[#c5d1ca]">{sellerInfo.roleLabel}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#142520] border border-[#263d35] text-[11px] font-semibold text-[#d4f36a] capitalize">
                {sellerInfo.authorityType.replace("_", " ")}
              </span>
            </div>

            <dl className="space-y-1.5 text-xs border-t border-[#263d35] pt-3">
              <div className="flex justify-between">
                <dt className="text-[#808681]">Identity / Authority</dt>
                <dd className="font-semibold text-[#e8f1e9]">
                  {sellerInfo.identityStatus} · {sellerInfo.authorityStatus}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#808681]">Direct Contact Policy</dt>
                <dd className="font-semibold text-[#e8f1e9] capitalize">
                  {sellerInfo.contactVisibility.replace("_", " ")}
                </dd>
              </div>
              {sellerInfo.phone || sellerInfo.email ? (
                <div className="flex justify-between">
                  <dt className="text-[#808681]">Released Contact</dt>
                  <dd className="font-semibold text-[#d4f36a]">
                    {[sellerInfo.phone, sellerInfo.email].filter(Boolean).join(" · ")}
                  </dd>
                </div>
              ) : null}
            </dl>

            {/* Direct Message linked straight to this seller */}
            <div className="pt-3 border-t border-[#263d35] space-y-2.5">
              <div className="text-xs font-bold text-white">
                Direct Message to {sellerInfo.name}
              </div>
              {isSignedIn ? (
                <form onSubmit={handleSendEnquiry} className="space-y-2.5">
                  {enquiryErr ? (
                    <p className="text-xs text-rose-200 bg-rose-950/60 border border-rose-700 p-2 rounded-lg">
                      {enquiryErr}
                    </p>
                  ) : null}
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={`Message ${sellerInfo.name} about site visit, Dalil/Khatian copies, or pricing...`}
                    className="w-full rounded-xl bg-[#142520] border border-[#263d35] px-3 py-2 text-xs text-white placeholder-[#808681]"
                  />
                  <button
                    type="submit"
                    disabled={sending}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#d4f36a] px-4 py-2.5 text-xs font-bold text-[#0b1714] hover:bg-[#c5e852] cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sending ? "Sending..." : `Send Direct Message to ${sellerInfo.name}`}
                  </button>
                </form>
              ) : (
                <div className="rounded-xl bg-[#142520] border border-[#263d35] p-3 text-xs text-[#c5d1ca]">
                  <Link href="/login" className="font-bold text-[#d4f36a] underline">
                    Sign in
                  </Link>{" "}
                  to message <strong>{sellerInfo.name}</strong> directly without broker intermediaries.
                </div>
              )}

              {enquiries.length > 0 ? (
                <div className="pt-2 space-y-1.5">
                  <div className="text-[11px] font-bold text-[#d4f36a]">
                    Your Messages to This Seller
                  </div>
                  {enquiries.map((enq) => (
                    <div
                      key={enq.id}
                      className="rounded-lg bg-[#142520] border border-[#263d35] p-2.5 text-xs space-y-1"
                    >
                      <div className="flex justify-between text-[10px] text-[#808681]">
                        <span>Status: {enq.status}</span>
                        <span>{new Date(enq.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-[#e8f1e9]">{enq.message}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {/* AI Document Health Checkup Assistant */}
          <div className="rounded-2xl bg-white border border-[#d0d4ce] p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0b1714] flex items-center gap-1.5">
                  <Bot className="h-4 w-4 text-[#70853f]" />
                  AI Paper Health Checkup
                </h2>
                <p className="text-[11px] text-[#7a847f] mt-0.5">
                  Checks submitted land papers &amp; plot records for completeness.
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  docHealth.overallStatus === "Healthy"
                    ? "bg-[#e8f1e9] text-[#0b1714]"
                    : docHealth.overallStatus === "Needs Attention"
                      ? "bg-amber-100 text-amber-900"
                      : "bg-rose-100 text-rose-800"
                }`}
              >
                {docHealth.overallStatus} · {docHealth.score}/100
              </span>
            </div>

            {documents.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {documents.map((doc) => (
                  <span
                    key={doc.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#f4f5ef] border border-[#d0d4ce] text-[11px] font-medium text-[#0b1714]"
                  >
                    <FileText className="h-3 w-3 text-[#70853f]" />
                    {doc.documentType}: {doc.fileName}
                  </span>
                ))}
              </div>
            ) : null}

            <p className="text-xs text-[#0b1714] bg-[#f9faf7] border border-[#dde7d8] rounded-xl p-3 leading-relaxed">
              {docHealth.summary}
            </p>

            <div className="space-y-1.5">
              {docHealth.checks.map((item) => (
                <div
                  key={item.label}
                  className="flex items-start justify-between gap-2 text-xs py-1 border-b border-[#f0f2ed] last:border-0"
                >
                  <div>
                    <div className="font-semibold text-[#0b1714]">{item.label}</div>
                    <div className="text-[11px] text-[#7a847f]">{item.detail}</div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      item.status === "pass"
                        ? "bg-[#e8f1e9] text-[#0b1714]"
                        : item.status === "warn"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void handleRunAiHealthCheck()}
              disabled={runningAiCheck}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#e8f1e9] border border-[#70853f]/40 px-3 py-2 text-xs font-bold text-[#0b1714] hover:bg-[#dde7d8] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#70853f]" />
              {runningAiCheck ? "Checking Papers..." : "Re-run AI Paper Health Checkup"}
            </button>

            <p className="text-[10px] text-[#7a847f] leading-relaxed">
              {docHealth.disclaimer}
            </p>
          </div>

          {/* 8-Point Due Diligence Checklist (EXP-05) */}
          <div className="rounded-2xl bg-[#e8f1e9] border border-[#dde7d8] p-5 space-y-2.5">
            <h2 className="text-sm font-bold text-[#0b1714] flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-[#70853f]" />
              Buyer Due-Diligence Checklist (EXP-05)
            </h2>
            <ul className="space-y-1.5 text-xs text-[#0b1714]">
              {DUE_DILIGENCE_CHECKLIST.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#70853f] mt-0.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Report Listing (TRU-04) */}
          <div className="rounded-2xl bg-white border border-[#d0d4ce] p-4 space-y-2">
            {reportStatus ? (
              <p className="text-xs text-[#0b1714] bg-[#e8f1e9] p-2 rounded-lg">
                {reportStatus}
              </p>
            ) : null}
            {!reportOpen ? (
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5" />
                Report or flag suspicious listing
              </button>
            ) : (
              <form onSubmit={handleReport} className="space-y-2">
                <input
                  type="text"
                  required
                  minLength={5}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Describe duplicate, misleading price, or wrong pin..."
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-1.5 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Submit Flag
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="px-3 py-1.5 rounded-lg border border-[#d0d4ce] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
