"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Edit3,
  FileText,
  Inbox,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import type {
  DocumentType,
  LandListingRecord,
  LandType,
  PlotSizeUnit,
  SellerAuthorityType,
} from "@/db/schema";
import { DHAKA_PILOT_AREAS, LAND_TYPE_LABELS } from "@/lib/dhaka-areas";
import { formatBdt, UNIT_LABELS } from "@/lib/units";
import { DhakaMap } from "@/components/DhakaMap";

interface SellerProfileView {
  authorityType: SellerAuthorityType;
  nidMasked: string | null;
  authorityNotes: string | null;
  identityStatus: string;
  authorityStatus: string;
  reviewerNote: string | null;
}

interface DocMetadata {
  id: string;
  documentType: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  signedUrl: string;
  expiresAt: string;
}

interface SellerEnquiry {
  id: string;
  listingTitle: string;
  message: string;
  replyMessage: string | null;
  status: string;
  contactReleased: boolean;
  createdAt: string;
  buyerContact: {
    name: string;
    email: string | null;
    phone: string | null;
  } | null;
}

const DOC_TYPE_LABELS: Record<DocumentType, string> = {
  deed: "Title Deed (Dalil)",
  khatian: "Khatian / CS-SA-RS-BS",
  mutation: "Mutation (Namjari)",
  khajna: "Tax Receipt (Khajna)",
  nid: "Identity Document (NID)",
  power_of_attorney: "Power of Attorney",
  other: "Other Supporting Doc",
};

export function SellerPortalClient({
  initialListings,
}: {
  initialListings: LandListingRecord[];
}) {
  const [tab, setTab] = useState<"listings" | "onboarding" | "enquiries">("listings");
  const [listings, setListings] = useState<LandListingRecord[]>(initialListings);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Listing form
  const [title, setTitle] = useState("");
  const [areaName, setAreaName] = useState(DHAKA_PILOT_AREAS[0].name);
  const [mouza, setMouza] = useState("");
  const [khatianRef, setKhatianRef] = useState("");
  const [dagRef, setDagRef] = useState("");
  const [latitude, setLatitude] = useState(23.8838);
  const [longitude, setLongitude] = useState(90.3652);
  const [plotSize, setPlotSize] = useState("5");
  const [plotSizeUnit, setPlotSizeUnit] = useState<PlotSizeUnit>("katha");
  const [askingPriceBdt, setAskingPriceBdt] = useState("15000000");
  const [landType, setLandType] = useState<LandType>("residential");
  const [roadWidthFt, setRoadWidthFt] = useState("25");
  const [facing, setFacing] = useState("South");
  const [utilitiesStatus, setUtilitiesStatus] = useState("Electricity & Water Ready");
  const [possessionStatus, setPossessionStatus] = useState("Vacant & Boundary Marked");
  const [photos, setPhotos] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [dupWarnings, setDupWarnings] = useState<
    Array<{ id: string; title: string; reason: string }>
  >([]);

  // Onboarding (SEL-01)
  const [authorityType, setAuthorityType] = useState<SellerAuthorityType>("owner");
  const [nidReference, setNidReference] = useState("");
  const [authorityNotes, setAuthorityNotes] = useState("");
  const [profile, setProfile] = useState<SellerProfileView | null>(null);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // Documents (LST-05)
  const [docsByListing, setDocsByListing] = useState<Record<string, DocMetadata[]>>({});
  const [docType, setDocType] = useState<DocumentType>("deed");
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);

  // Enquiries (ENQ-02, ENQ-03)
  const [enquiries, setEnquiries] = useState<SellerEnquiry[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    void (async () => {
      const [profRes, enqRes] = await Promise.all([
        fetch("/api/seller/profile"),
        fetch("/api/enquiries?scope=seller"),
      ]);
      if (profRes.ok) {
        const d = await profRes.json();
        if (d.profile) {
          setProfile(d.profile);
          setAuthorityType(d.profile.authorityType);
          setAuthorityNotes(d.profile.authorityNotes ?? "");
        }
      }
      if (enqRes.ok) {
        const d = await enqRes.json();
        setEnquiries(d.enquiries ?? []);
      }
    })();
  }, []);

  async function loadDocuments(listingId: string) {
    const res = await fetch(`/api/listings/${listingId}/documents`);
    if (res.ok) {
      const d = await res.json();
      setDocsByListing((prev) => ({ ...prev, [listingId]: d.documents ?? [] }));
    }
  }

  function startEdit(item: LandListingRecord) {
    setEditingId(item.id);
    setTitle(item.title);
    setAreaName(item.areaName);
    setMouza(item.mouza);
    setKhatianRef(item.khatianRef ?? "");
    setDagRef(item.dagRef ?? "");
    setLatitude(item.latitude);
    setLongitude(item.longitude);
    setPlotSize(String(item.plotSize));
    setPlotSizeUnit(item.plotSizeUnit);
    setAskingPriceBdt(String(item.askingPriceBdt));
    setLandType(item.landType);
    setRoadWidthFt(item.roadWidthFt != null ? String(item.roadWidthFt) : "");
    setPhotos(item.photos ?? []);
    setDescription(item.description);
    setError(null);
    setMsg(null);
    setTab("listings");
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setMouza("");
    setKhatianRef("");
    setDagRef("");
    setPhotos([]);
    setDescription("");
    setDupWarnings([]);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    const remaining = 4 - photos.length;
    const selected = files.slice(0, remaining);
    for (const file of selected) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setError("Land photos must be JPG, PNG, or WebP.");
        continue;
      }
      if (file.size > 2 * 1024 * 1024) {
        setError("Each land photo must be 2 MB or smaller.");
        continue;
      }
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
        reader.readAsDataURL(file);
      });
      if (dataUrl) {
        setPhotos((prev) => (prev.length < 4 ? [...prev, dataUrl] : prev));
      }
    }
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    setDupWarnings([]);
    setSubmitting(true);
    try {
      const payload = {
        title,
        areaName,
        mouza,
        khatianRef: khatianRef.trim() || null,
        dagRef: dagRef.trim() || null,
        latitude,
        longitude,
        plotSize: Number(plotSize),
        plotSizeUnit,
        askingPriceBdt: Number(askingPriceBdt),
        landType,
        roadWidthFt: roadWidthFt.trim() ? Number(roadWidthFt) : null,
        description: `${description.trim()}\n\n[Plot Profile] Facing: ${facing} | Utilities: ${utilitiesStatus} | Possession: ${possessionStatus}`,
        photos,
        submitForReview: true,
      };
      const url = editingId ? `/api/listings/${editingId}` : "/api/listings";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save listing.");
        return;
      }

      if (editingId) {
        setListings((prev) =>
          prev.map((item) => (item.id === editingId ? data.listing : item))
        );
        setMsg(
          data.returnedToReview
            ? "Listing updated. Material changes returned this published listing to Pending review (LST-06)."
            : "Listing updated."
        );
      } else {
        setListings((prev) => [data.listing, ...prev]);
        setDupWarnings(data.duplicateWarnings ?? []);
        setMsg("Listing submitted as Pending for reviewer inspection.");
      }
      resetForm();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRenew(listingId: string) {
    const res = await fetch(`/api/listings/${listingId}/renew`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Unable to renew listing.");
      return;
    }
    setListings((prev) =>
      prev.map((l) => (l.id === listingId ? data.listing : l))
    );
    setMsg("Availability confirmed for another 60 days (LST-08).");
  }

  async function handleUploadDoc(listingId: string, file: File | null) {
    if (!file) return;
    setError(null);
    setMsg(null);
    setUploadingFor(listingId);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("documentType", docType);
      const res = await fetch(`/api/listings/${listingId}/documents`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to upload document.");
        return;
      }
      await loadDocuments(listingId);
      setMsg("Private document uploaded with short-lived signed URL (LST-05, NFR-06).");
    } finally {
      setUploadingFor(null);
    }
  }

  async function handleSaveOnboarding(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setError(null);
    const res = await fetch("/api/seller/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        authorityType,
        nidReference: nidReference.trim() || undefined,
        authorityNotes: authorityNotes.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to save onboarding details.");
      return;
    }
    setProfile(data.profile);
    setNidReference("");
    setProfileMsg("Seller identity & authority information saved (SEL-01).");
  }

  async function handleReplyEnquiry(
    enquiryId: string,
    contactReleased: boolean,
    nextStatus?: "seen" | "closed"
  ) {
    const replyMessage = replyDrafts[enquiryId]?.trim();
    const res = await fetch(`/api/enquiries/${enquiryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(replyMessage ? { replyMessage } : {}),
        ...(nextStatus ? { status: nextStatus } : {}),
        contactReleased,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Unable to update enquiry.");
      return;
    }
    setEnquiries((prev) =>
      prev.map((eq) => (eq.id === enquiryId ? { ...eq, ...data.enquiry } : eq))
    );
    setReplyDrafts((prev) => ({ ...prev, [enquiryId]: "" }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1714]">Seller Portal</h1>
          <p className="text-xs text-[#7a847f] mt-1">
            Authority onboarding, private documents, structured listings, 60-day renewal,
            and direct buyer enquiries (`SEL-01`, `LST-01`–`08`, `ENQ-02`–`03`).
          </p>
        </div>
        <div className="inline-flex rounded-xl bg-white border border-[#d0d4ce] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab("listings")}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              tab === "listings"
                ? "bg-[#0b1714] text-[#d4f36a]"
                : "text-[#0b1714] hover:bg-[#f4f5ef]"
            }`}
          >
            Listings ({listings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("onboarding")}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg cursor-pointer ${
              tab === "onboarding"
                ? "bg-[#0b1714] text-[#d4f36a]"
                : "text-[#0b1714] hover:bg-[#f4f5ef]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Onboarding
          </button>
          <button
            type="button"
            onClick={() => setTab("enquiries")}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg cursor-pointer ${
              tab === "enquiries"
                ? "bg-[#0b1714] text-[#d4f36a]"
                : "text-[#0b1714] hover:bg-[#f4f5ef]"
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            Inbox ({enquiries.length})
          </button>
        </div>
      </div>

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
      {dupWarnings.length > 0 ? (
        <div className="rounded-lg bg-[#f8e6db] border border-amber-300 p-3 text-xs text-[#0b1714] space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            Possible Duplicate Listing Detected (LST-07)
          </div>
          {dupWarnings.map((d) => (
            <div key={d.id}>
              • Similar to <strong>{d.title}</strong> ({d.reason})
            </div>
          ))}
        </div>
      ) : null}

      {tab === "onboarding" ? (
        <form
          onSubmit={handleSaveOnboarding}
          className="max-w-2xl rounded-2xl bg-white border border-[#d0d4ce] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0b1714]">
              Identity &amp; Seller Authority (SEL-01)
            </h2>
            {profile ? (
              <span className="px-2.5 py-0.5 rounded-full bg-[#e8f1e9] text-[11px] font-semibold text-[#0b1714]">
                Identity: {profile.identityStatus} · Authority: {profile.authorityStatus}
              </span>
            ) : null}
          </div>
          {profileMsg ? (
            <p className="rounded-lg bg-[#e8f1e9] p-2.5 text-xs font-semibold text-[#0b1714]">
              {profileMsg}
            </p>
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-[#0b1714] mb-1">
              Seller authority type
            </label>
            <select
              value={authorityType}
              onChange={(e) => setAuthorityType(e.target.value as SellerAuthorityType)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
            >
              <option value="owner">Sole Landowner</option>
              <option value="co_owner">Co-Owner (requires co-owner consent check)</option>
              <option value="representative">
                Authorized Representative / Power of Attorney
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0b1714] mb-1">
              NID reference number (stored privately, masked on display — TRU-03)
            </label>
            <input
              type="text"
              value={nidReference}
              onChange={(e) => setNidReference(e.target.value)}
              placeholder={profile?.nidMasked ?? "Enter NID reference for reviewer check"}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0b1714] mb-1">
              Authority notes
            </label>
            <textarea
              rows={3}
              value={authorityNotes}
              onChange={(e) => setAuthorityNotes(e.target.value)}
              placeholder="Explain ownership share, power-of-attorney deed reference, or co-owner contact..."
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
            />
          </div>

          <p className="text-[11px] text-[#7a847f]">
            Identity verification does not prove legal land ownership (`TRU-02`). Unclear
            ownership or representative cases escalate to a supervisor (`TRU-07`).
          </p>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#0b1714] text-[#d4f36a] text-xs font-bold cursor-pointer"
          >
            Save Seller Onboarding Details
          </button>
        </form>
      ) : null}

      {tab === "enquiries" ? (
        <div className="space-y-3">
          {enquiries.length === 0 ? (
            <div className="rounded-2xl bg-white border border-dashed border-[#d0d4ce] p-8 text-center text-xs text-[#7a847f]">
              No buyer enquiries received yet.
            </div>
          ) : (
            enquiries.map((enq) => (
              <div
                key={enq.id}
                className="rounded-2xl bg-white border border-[#d0d4ce] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#0b1714]">
                      {enq.listingTitle}
                    </div>
                    <div className="text-[11px] text-[#7a847f]">
                      From: {enq.buyerContact?.name ?? "Buyer"} ·{" "}
                      {new Date(enq.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0b1714] text-[#d4f36a] text-[10px] font-bold uppercase">
                    {enq.status}
                  </span>
                </div>
                <p className="text-xs text-[#0b1714] bg-[#f9faf7] p-3 rounded-xl border border-[#dde7d8]">
                  {enq.message}
                </p>
                {enq.replyMessage ? (
                  <p className="text-xs text-[#0b1714] bg-[#e8f1e9] p-3 rounded-xl">
                    <strong>Your reply:</strong> {enq.replyMessage}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={replyDrafts[enq.id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))
                    }
                    placeholder="Write a direct reply (no broker needed)..."
                    className="flex-1 min-w-[200px] rounded-lg border border-[#d0d4ce] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleReplyEnquiry(enq.id, enq.contactReleased)}
                    className="px-3 py-1.5 rounded-lg bg-[#0b1714] text-[#d4f36a] text-xs font-bold cursor-pointer"
                  >
                    Send Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReplyEnquiry(enq.id, !enq.contactReleased)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      enq.contactReleased
                        ? "bg-[#e8f1e9] border-[#70853f] text-[#0b1714]"
                        : "bg-white border-[#d0d4ce] text-[#0b1714]"
                    }`}
                  >
                    {enq.contactReleased ? "Contact Released" : "Release Contact (ENQ-03)"}
                  </button>
                  {enq.status === "sent" ? (
                    <button
                      type="button"
                      onClick={() => handleReplyEnquiry(enq.id, enq.contactReleased, "seen")}
                      className="px-2.5 py-1.5 rounded-lg border border-[#d0d4ce] text-xs cursor-pointer"
                    >
                      Mark Seen
                    </button>
                  ) : null}
                  {enq.status !== "closed" ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleReplyEnquiry(enq.id, enq.contactReleased, "closed")
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-[#d0d4ce] text-xs text-rose-700 cursor-pointer"
                    >
                      Close
                    </button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      ) : null}

      {tab === "listings" ? (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-6 rounded-2xl bg-white border border-[#d0d4ce] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0b1714]">
                {editingId ? "Edit Land Listing" : "Submit Land Listing"}
              </h2>
              {editingId ? (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-[#7a847f] hover:underline cursor-pointer"
                >
                  Cancel edit
                </button>
              ) : null}
            </div>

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

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#0b1714] mb-1">
                  Khatian ref (optional)
                </label>
                <input
                  type="text"
                  value={khatianRef}
                  onChange={(e) => setKhatianRef(e.target.value)}
                  placeholder="e.g. RS-412 / BS-890"
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0b1714] mb-1">
                  Dag / Plot no. (optional)
                </label>
                <input
                  type="text"
                  value={dagRef}
                  onChange={(e) => setDagRef(e.target.value)}
                  placeholder="e.g. Dag 142"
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
                  step={1}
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
                  Pin Location (click map or search)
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
                heightClass="h-52"
                onPickLocation={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }}
              />
            </div>

            <div className="space-y-2 rounded-xl border border-[#dde7d8] bg-[#f9faf7] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-[#0b1714]">
                  Land Photos (up to 4 · JPG, PNG, WebP, max 2 MB each)
                </label>
                <span className="text-[11px] text-[#7a847f]">{photos.length}/4 added</span>
              </div>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                disabled={photos.length >= 4}
                className="w-full rounded-lg border border-[#d0d4ce] bg-white px-2.5 py-1.5 text-xs text-[#0b1714] file:mr-2 file:rounded-md file:border-0 file:bg-[#0b1714] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#d4f36a] cursor-pointer"
              />
              {photos.length > 0 ? (
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {photos.map((src, idx) => (
                    <div key={idx} className="relative rounded-lg overflow-hidden border border-[#d0d4ce] h-16 bg-white">
                      <img src={src} alt={`Land photo ${idx + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-[#0b1714]/85 text-[#d4f36a] text-[10px] font-bold cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#0b1714] mb-1">
                  Plot Facing
                </label>
                <select
                  value={facing}
                  onChange={(e) => setFacing(e.target.value)}
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
                >
                  <option value="South">South-Facing</option>
                  <option value="North">North-Facing</option>
                  <option value="East">East-Facing</option>
                  <option value="West">West-Facing</option>
                  <option value="Corner">Corner (Two-Side Road)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0b1714] mb-1">
                  Utilities
                </label>
                <select
                  value={utilitiesStatus}
                  onChange={(e) => setUtilitiesStatus(e.target.value)}
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
                >
                  <option value="Electricity & Water Ready">Electricity &amp; Water Ready</option>
                  <option value="Electricity Ready">Electricity Ready</option>
                  <option value="Utilities Nearby">Utilities Nearby</option>
                  <option value="Developing / Raw Land">Developing / Raw Land</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0b1714] mb-1">
                  Possession &amp; Boundary
                </label>
                <select
                  value={possessionStatus}
                  onChange={(e) => setPossessionStatus(e.target.value)}
                  className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs bg-[#f9faf7]"
                >
                  <option value="Vacant & Boundary Marked">Vacant &amp; Boundary Marked</option>
                  <option value="Boundary Wall Built">Boundary Wall Built</option>
                  <option value="Filled & Ready to Build">Filled &amp; Ready to Build</option>
                  <option value="Agricultural / Open">Agricultural / Open</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0b1714] mb-1">
                Detailed Land Description &amp; Road Access
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide in-depth details: exact road connection, soil/fill level, nearby landmarks, mutation/khajna status, and any encumbrance notes..."
                className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1714] px-4 py-2.5 text-xs font-bold text-[#d4f36a] hover:bg-[#142520] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {submitting
                ? "Saving..."
                : editingId
                  ? "Save Listing Changes"
                  : "Submit Listing for Review"}
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            <h2 className="text-base font-bold text-[#0b1714]">
              Your Submissions ({listings.length})
            </h2>
            {listings.length === 0 ? (
              <div className="rounded-2xl bg-white border border-dashed border-[#d0d4ce] p-6 text-xs text-[#7a847f]">
                No seller listings submitted yet.
              </div>
            ) : (
              listings.map((item) => {
                const docs = docsByListing[item.id];
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white border border-[#d0d4ce] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#0b1714]">{item.title}</div>
                        <div className="text-xs text-[#7a847f] mt-0.5">
                          {item.areaName} · {item.plotSize} {UNIT_LABELS[item.plotSizeUnit]}{" "}
                          · {formatBdt(item.askingPriceBdt)}
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#0b1714] text-[#d4f36a] text-[10px] font-bold uppercase shrink-0">
                        {item.publishedStatus}
                      </span>
                    </div>

                    {item.reviewerNote ? (
                      <p className="text-[11px] bg-[#f9faf7] border border-[#dde7d8] rounded-lg p-2 text-[#0b1714]">
                        <strong>Reviewer note:</strong> {item.reviewerNote}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#d0d4ce] hover:bg-[#f4f5ef] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRenew(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#d0d4ce] hover:bg-[#f4f5ef] cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Confirm Availability (60d)
                      </button>
                      <button
                        type="button"
                        onClick={() => void loadDocuments(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#d0d4ce] hover:bg-[#f4f5ef] cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Private Docs
                      </button>
                    </div>

                    {/* Private Document Upload (LST-05, NFR-03, NFR-06) */}
                    <div className="rounded-xl bg-[#f9faf7] border border-[#dde7d8] p-3 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <select
                          value={docType}
                          onChange={(e) => setDocType(e.target.value as DocumentType)}
                          className="rounded-lg border border-[#d0d4ce] px-2 py-1 bg-white text-[11px]"
                        >
                          {Object.entries(DOC_TYPE_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0b1714] text-[#d4f36a] text-[11px] font-bold cursor-pointer">
                          <Upload className="h-3 w-3" />
                          {uploadingFor === item.id ? "Uploading..." : "Upload PDF/JPG/PNG"}
                          <input
                            type="file"
                            accept="application/pdf,image/jpeg,image/png"
                            className="hidden"
                            onChange={(e) =>
                              void handleUploadDoc(item.id, e.target.files?.[0] ?? null)
                            }
                          />
                        </label>
                      </div>
                      {docs && docs.length > 0 ? (
                        <div className="space-y-1 text-[11px]">
                          {docs.map((doc) => (
                            <div
                              key={doc.id}
                              className="flex items-center justify-between bg-white rounded-lg px-2.5 py-1.5 border border-[#d0d4ce]"
                            >
                              <span>
                                <strong>{doc.documentType}:</strong> {doc.fileName} (
                                {Math.ceil(doc.sizeBytes / 1024)} KB)
                              </span>
                              <a
                                href={doc.signedUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="font-bold text-[#70853f] hover:underline"
                              >
                                View (signed)
                              </a>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
