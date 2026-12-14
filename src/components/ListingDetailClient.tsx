"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Flag,
  Send,
  ShieldCheck,
} from "lucide-react";
import type { EnquiryRecord, LandListingRecord } from "@/db/schema";
import { LAND_TYPE_LABELS } from "@/lib/dhaka-areas";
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

export function ListingDetailClient({
  listing,
  initialEnquiries,
  isSignedIn,
}: {
  listing: LandListingRecord;
  initialEnquiries: EnquiryRecord[];
  isSignedIn: boolean;
}) {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>(initialEnquiries);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [enquiryErr, setEnquiryErr] = useState<string | null>(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportStatus, setReportStatus] = useState<string | null>(null);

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
    setReportStatus("Report recorded for reviewer inspection.");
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
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl bg-white border border-[#d0d4ce] p-6 space-y-4">
            <div>
              <span className="text-xs font-semibold text-[#70853f]">
                {listing.areaName} · Mouza: {listing.mouza}
              </span>
              <h1 className="text-2xl font-bold text-[#0b1714] mt-1">{listing.title}</h1>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 bg-[#f9faf7] border border-[#dde7d8] rounded-xl p-4">
              <div>
                <div className="text-[11px] text-[#7a847f]">Asking Price (not market value)</div>
                <div className="text-base font-extrabold text-[#0b1714] mt-0.5">
                  {formatBdt(listing.askingPriceBdt)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#7a847f]">Plot Size</div>
                <div className="text-base font-bold text-[#0b1714] mt-0.5">
                  {listing.plotSize} {UNIT_LABELS[listing.plotSizeUnit]}
                </div>
                <div className="text-[11px] text-[#7a847f]">
                  {fromSqft(listing.normalizedSizeSqft, "sqft").toLocaleString()} sq ft
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#7a847f]">Land Type</div>
                <div className="text-base font-bold text-[#0b1714] mt-0.5">
                  {LAND_TYPE_LABELS[listing.landType]}
                </div>
                <div className="text-[11px] text-[#7a847f]">
                  {listing.roadWidthFt ? `${listing.roadWidthFt}ft road` : "Road width N/A"}
                </div>
              </div>
            </div>

            <p className="text-sm text-[#0b1714] leading-relaxed">{listing.description}</p>

            {listing.nearbyFeatures.length > 0 ? (
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-[#0b1714]">
                  Nearby Roads &amp; Facilities (OSM / Pilot Layer)
                </div>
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
              </div>
            ) : null}
          </div>

          <div className="rounded-2xl bg-white border border-[#d0d4ce] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0b1714]">
                Plot Location ({listing.coordinateConfidence} · {listing.coordinateSource})
              </h2>
              <span className="text-[11px] text-[#7a847f]">
                {listing.latitude.toFixed(4)}, {listing.longitude.toFixed(4)}
              </span>
            </div>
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
              zoom={14}
              heightClass="h-72"
            />
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {/* Dark #0B1714 Review Layers Card */}
          <div className="rounded-2xl bg-[#0b1714] text-white border border-[#263d35] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#d4f36a] font-bold text-sm">
              <ShieldCheck className="h-4 w-4" />
              Review Layers (TRU-01, TRU-02)
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-[#263d35]">
                <dt className="text-[#808681]">Account / identity</dt>
                <dd className="font-semibold text-[#d4f36a]">{listing.accountReviewStatus}</dd>
              </div>
              <div className="flex justify-between py-1 border-b border-[#263d35]">
                <dt className="text-[#808681]">Seller authority</dt>
                <dd className="font-semibold text-[#d4f36a]">{listing.authorityReviewStatus}</dd>
              </div>
              <div className="flex justify-between py-1 border-b border-[#263d35]">
                <dt className="text-[#808681]">Property details</dt>
                <dd className="font-semibold text-white">{listing.propertyReviewStatus}</dd>
              </div>
              <div className="flex justify-between py-1 border-b border-[#263d35]">
                <dt className="text-[#808681]">Document review</dt>
                <dd className="font-semibold text-white">{listing.documentReviewStatus}</dd>
              </div>
            </dl>
            <p className="text-[11px] text-[#808681]">
              Review status describes what Jomi360 checked and when. It is not a legal
              opinion or title certification.
            </p>
          </div>

          {/* Direct Enquiry Form (ENQ-01) */}
          <div className="rounded-2xl bg-white border border-[#d0d4ce] p-5 space-y-3">
            <h2 className="text-base font-bold text-[#0b1714]">Direct Seller Enquiry</h2>
            {isSignedIn ? (
              <form onSubmit={handleSendEnquiry} className="space-y-2.5">
                {enquiryErr ? (
                  <p className="text-xs text-rose-700 bg-rose-50 p-2 rounded-lg">
                    {enquiryErr}
                  </p>
                ) : null}
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask about site visit availability, mouza/dag reference, or documents..."
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b1714] px-4 py-2.5 text-xs font-bold text-[#d4f36a] hover:bg-[#142520] cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  {sending ? "Sending..." : "Send Direct Enquiry"}
                </button>
              </form>
            ) : (
              <p className="text-xs text-[#7a847f]">
                <Link href="/login" className="font-bold text-[#0b1714] underline">
                  Sign in
                </Link>{" "}
                to send a direct enquiry without broker intermediaries.
              </p>
            )}

            {enquiries.length > 0 ? (
              <div className="pt-2 border-t border-[#dde7d8] space-y-2">
                <div className="text-xs font-bold text-[#0b1714]">Your Sent Enquiries</div>
                {enquiries.map((enq) => (
                  <div
                    key={enq.id}
                    className="rounded-lg bg-[#f9faf7] border border-[#dde7d8] p-2.5 text-xs space-y-1"
                  >
                    <div className="flex justify-between text-[10px] text-[#7a847f]">
                      <span>Status: {enq.status}</span>
                      <span>{new Date(enq.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-[#0b1714]">{enq.message}</p>
                  </div>
                ))}
              </div>
            ) : null}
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
