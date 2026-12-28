"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Database,
  FileText,
  Flag,
  Lock,
  Plus,
  ShieldCheck,
} from "lucide-react";
import type {
  AuditLogRecord,
  LandListingRecord,
  ListingReportRecord,
  ListingStatusHistoryRecord,
  SourceRegisterRecord,
} from "@/db/schema";
import type { SafeUser } from "@/lib/auth";
import { formatBdt, UNIT_LABELS } from "@/lib/units";

interface AuditPayload {
  auditLogs: AuditLogRecord[];
  users: SafeUser[];
  summary: {
    totalUsers: number;
    totalRequirements: number;
    activeRequirements: number;
  };
}

interface EnrichedReport extends ListingReportRecord {
  listing?: {
    title: string;
    areaName: string;
    publishedStatus: string;
    availabilityStatus: string;
  } | null;
}

interface ReviewQueuePayload {
  listings: LandListingRecord[];
  countsByStatus: Record<string, number>;
  openReports: number;
  reports: EnrichedReport[];
  history: ListingStatusHistoryRecord[];
}

interface DocMetadata {
  id: string;
  documentType: string;
  fileName: string;
  sizeBytes: number;
  signedUrl: string;
  expiresAt: string;
}

export function AdminAuditClient({ initialFresh }: { initialFresh: boolean }) {
  const [isFresh, setIsFresh] = useState(initialFresh);
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState<"queue" | "reports" | "sources" | "audit">("queue");
  const [auditData, setAuditData] = useState<AuditPayload | null>(null);
  const [queueData, setQueueData] = useState<ReviewQueuePayload | null>(null);
  const [sources, setSources] = useState<SourceRegisterRecord[]>([]);

  const [statusFilter, setStatusFilter] = useState("all");
  const [ageFilter, setAgeFilter] = useState("newest");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [evidenceRef, setEvidenceRef] = useState("");
  const [docs, setDocs] = useState<DocMetadata[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);

  // Source register form
  const [srcName, setSrcName] = useState("");
  const [srcOwner, setSrcOwner] = useState("");
  const [srcWhat, setSrcWhat] = useState("");
  const [srcCoverage, setSrcCoverage] = useState("Dhaka Pilot Zone");
  const [srcFormat, setSrcFormat] = useState("GeoJSON / CSV");
  const [srcLicense, setSrcLicense] = useState("");
  const [srcAccuracy, setSrcAccuracy] = useState("");
  const [srcUsage, setSrcUsage] = useState("");
  const [srcRefreshOwner, setSrcRefreshOwner] = useState("Saika");
  const [srcStaleDays, setSrcStaleDays] = useState("90");

  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(initialFresh);

  async function loadAll(nextStatus = statusFilter, nextAge = ageFilter) {
    setLoading(true);
    setError(null);
    try {
      const [auditRes, queueRes, srcRes] = await Promise.all([
        fetch("/api/admin/audit"),
        fetch(`/api/admin/reviews?status=${encodeURIComponent(nextStatus)}&age=${encodeURIComponent(nextAge)}`),
        fetch("/api/admin/sources"),
      ]);

      if (auditRes.status === 403) {
        const body = await auditRes.json();
        if (body.code === "REAUTH_REQUIRED") {
          setIsFresh(false);
          return;
        }
      }

      if (auditRes.ok) {
        setAuditData(await auditRes.json());
      }
      if (queueRes.ok) {
        const q = (await queueRes.json()) as ReviewQueuePayload;
        setQueueData(q);
        if (!selectedId && q.listings[0]) {
          setSelectedId(q.listings[0].id);
        }
      }
      if (srcRes.ok) {
        const s = await srcRes.json();
        setSources(s.sources ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isFresh) {
      void loadAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFresh]);

  useEffect(() => {
    if (!isFresh || !selectedId) return;
    setDocsLoading(true);
    fetch(`/api/listings/${selectedId}/documents`)
      .then(async (res) => {
        if (res.ok) {
          const d = await res.json();
          setDocs(d.documents ?? []);
        } else {
          setDocs([]);
        }
      })
      .finally(() => setDocsLoading(false));
  }, [isFresh, selectedId]);

  async function handleReauth(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/reauth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(body.error ?? "Incorrect password.");
      return;
    }
    setPassword("");
    setIsFresh(true);
  }

  async function handleDecision(
    listingId: string,
    decision:
      | "approved"
      | "rejected"
      | "more_info_required"
      | "suspended"
      | "expired"
      | "escalate"
      | "keep",
    resolveReportId?: string
  ) {
    setError(null);
    setFeedback(null);
    const noteToSend =
      decisionNote.trim() ||
      (resolveReportId
        ? decision === "keep"
          ? "Reviewed user report and decided to keep listing active."
          : "Reviewed user report and suspended listing."
        : "");
    if (noteToSend.length < 5) {
      setError("Enter a mandatory reviewer note (min 5 characters) before recording a decision (ADM-02).");
      return;
    }

    const res = await fetch(`/api/admin/reviews/${listingId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        note: noteToSend,
        evidenceRef: evidenceRef.trim() || undefined,
        ...(resolveReportId ? { resolveReportId } : {}),
        ...(decision === "approved"
          ? {
              accountReviewStatus: "Reviewed",
              authorityReviewStatus: "Reviewed",
              propertyReviewStatus: "Details reviewed",
              documentReviewStatus: "Preliminary review",
              coordinateConfidence: "Reviewed",
            }
          : {}),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to record decision.");
      return;
    }

    setDecisionNote("");
    setEvidenceRef("");
    setFeedback(`Recorded "${decision}" decision and appended immutable status history.`);
    await loadAll();
  }

  async function handleAddSource(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/admin/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: srcName,
        owner: srcOwner,
        whatCollected: srcWhat,
        retrievedAt: new Date().toISOString().slice(0, 10),
        coverage: srcCoverage,
        crs: "EPSG:4326",
        format: srcFormat,
        license: srcLicense,
        accuracyLimits: srcAccuracy,
        bulkAccessAllowed: false,
        usageInProduct: srcUsage,
        refreshOwner: srcRefreshOwner,
        staleAfterDays: Number(srcStaleDays) || 90,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to add source.");
      return;
    }
    setSrcName("");
    setSrcOwner("");
    setSrcWhat("");
    setSrcLicense("");
    setSrcAccuracy("");
    setSrcUsage("");
    setFeedback(`Added "${data.source.name}" to Source Register.`);
    await loadAll();
  }

  if (!isFresh) {
    return (
      <div className="max-w-md mx-auto rounded-2xl bg-white border border-[#d0d4ce] p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-[#0b1714] font-bold text-lg">
          <Lock className="h-5 w-5 text-[#70853f]" />
          Admin Re-authentication Required (AUTH-05)
        </div>
        <p className="text-sm text-[#7a847f]">
          Confirm your password to access the review queue, private signed documents,
          source register, and immutable audit log.
        </p>
        {error ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            {error}
          </div>
        ) : null}
        <form onSubmit={handleReauth} className="space-y-3">
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-[#0b1714] px-4 py-2.5 text-sm font-bold text-[#d4f36a] hover:bg-[#142520] cursor-pointer"
          >
            Unlock Admin Workspace
          </button>
        </form>
      </div>
    );
  }

  const activeListing =
    queueData?.listings.find((l) => l.id === selectedId) ??
    queueData?.listings[0] ??
    null;

  const listingHistory =
    queueData?.history.filter((h) => h.listingId === activeListing?.id) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1714] flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[#70853f]" />
            Admin Review Queue &amp; Audit
          </h1>
          <p className="text-xs text-[#7a847f] mt-1">
            Moderation decisions with mandatory notes, signed private doc viewer, source
            register, and immutable audit trail (`VER-02`–`04`, `ADM-01`–`04`, `TRU-05`,
            `TRU-07`, `DAT-01`–`08`).
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl bg-white border border-[#d0d4ce] p-1 text-xs font-semibold gap-0.5">
          <button
            type="button"
            onClick={() => setTab("queue")}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              tab === "queue"
                ? "bg-[#0b1714] text-[#d4f36a]"
                : "text-[#0b1714] hover:bg-[#f4f5ef]"
            }`}
          >
            Review Queue ({queueData?.countsByStatus.pending ?? 0} pending)
          </button>
          <button
            type="button"
            onClick={() => setTab("reports")}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg cursor-pointer ${
              tab === "reports"
                ? "bg-[#0b1714] text-[#d4f36a]"
                : "text-[#0b1714] hover:bg-[#f4f5ef]"
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            Reports ({queueData?.openReports ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setTab("sources")}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg cursor-pointer ${
              tab === "sources"
                ? "bg-[#0b1714] text-[#d4f36a]"
                : "text-[#0b1714] hover:bg-[#f4f5ef]"
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            Sources ({sources.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("audit")}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${
              tab === "audit"
                ? "bg-[#0b1714] text-[#d4f36a]"
                : "text-[#0b1714] hover:bg-[#f4f5ef]"
            }`}
          >
            Audit Log
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
          {error}
        </div>
      ) : null}
      {feedback ? (
        <div className="rounded-xl bg-[#e8f1e9] border border-[#dde7d8] p-3 text-xs font-semibold text-[#0b1714]">
          {feedback}
        </div>
      ) : null}

      {/* Summary Strip */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
        {[
          ["Pending", queueData?.countsByStatus.pending ?? 0],
          ["Approved", queueData?.countsByStatus.approved ?? 0],
          ["Suspended", queueData?.countsByStatus.suspended ?? 0],
          ["Escalated", queueData?.countsByStatus.escalated ?? 0],
          ["Open Flags", queueData?.openReports ?? 0],
        ].map(([label, val]) => (
          <div
            key={String(label)}
            className="rounded-xl bg-white border border-[#d0d4ce] p-3.5"
          >
            <div className="text-[11px] text-[#7a847f]">{label}</div>
            <div className="text-xl font-extrabold text-[#0b1714] mt-0.5">{val}</div>
          </div>
        ))}
      </div>

      {loading && !queueData ? (
        <p className="text-xs text-[#7a847f]">Loading reviewer workspace...</p>
      ) : null}

      {tab === "queue" && queueData ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white border border-[#d0d4ce] p-3 text-xs">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                void loadAll(e.target.value, ageFilter);
              }}
              className="rounded-lg border border-[#d0d4ce] px-3 py-1.5 bg-[#f9faf7]"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="more_info_required">More info required</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
              <option value="expired">Expired</option>
              <option value="escalated">Escalated Ownership</option>
            </select>
            <select
              value={ageFilter}
              onChange={(e) => {
                setAgeFilter(e.target.value);
                void loadAll(statusFilter, e.target.value);
              }}
              className="rounded-lg border border-[#d0d4ce] px-3 py-1.5 bg-[#f9faf7]"
            >
              <option value="newest">Sort: Newest first</option>
              <option value="oldest">Sort: Oldest first (SLA triage)</option>
            </select>
          </div>

          <div className="grid gap-5 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 space-y-2.5">
              {queueData.listings.map((item) => {
                const selected = item.id === activeListing?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left rounded-2xl bg-white border p-4 space-y-1.5 cursor-pointer ${
                      selected
                        ? "border-[#0b1714] ring-2 ring-[#d4f36a]"
                        : "border-[#d0d4ce] hover:border-[#0b1714]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#0b1714] text-[#d4f36a] text-[10px] font-bold uppercase">
                        {item.publishedStatus}
                      </span>
                      {item.escalated ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f8e6db] text-[10px] font-bold text-[#0b1714]">
                          <AlertTriangle className="h-3 w-3 text-amber-700" />
                          Escalated
                        </span>
                      ) : null}
                    </div>
                    <div className="text-sm font-bold text-[#0b1714]">{item.title}</div>
                    <div className="text-[11px] text-[#7a847f]">
                      {item.areaName} · {item.plotSize} {UNIT_LABELS[item.plotSizeUnit]} ·{" "}
                      {formatBdt(item.askingPriceBdt).split(" ")[0]}{" "}
                      {formatBdt(item.askingPriceBdt).split(" ")[1]}
                    </div>
                  </button>
                );
              })}
            </div>

            {activeListing ? (
              <div className="lg:col-span-7 space-y-4">
                <div className="rounded-2xl bg-[#0b1714] text-white border border-[#263d35] p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-[#d4f36a] uppercase">
                        Review Detail · {activeListing.publishedStatus}
                      </span>
                      <h2 className="text-lg font-bold mt-0.5">{activeListing.title}</h2>
                      <p className="text-xs text-[#e8f1e9]/75">
                        {activeListing.areaName} · Mouza: {activeListing.mouza} · Coords:{" "}
                        {activeListing.latitude.toFixed(4)},{" "}
                        {activeListing.longitude.toFixed(4)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDecision(activeListing.id, "suspended")}
                      className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 cursor-pointer"
                    >
                      Suspend Now (TRU-05)
                    </button>
                  </div>

                  {/* Authorized, access-logged private docs (ADM-04) */}
                  <div className="rounded-xl bg-[#142520] border border-[#263d35] p-3.5 space-y-2">
                    <div className="text-xs font-bold text-[#d4f36a] flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5" />
                      Private Documents (signed 15-min URLs, access logged)
                    </div>
                    {docsLoading ? (
                      <p className="text-[11px] text-[#808681]">Loading documents...</p>
                    ) : docs.length === 0 ? (
                      <p className="text-[11px] text-[#808681]">
                        No supporting documents uploaded for this listing.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {docs.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between text-xs bg-[#0b1714] px-3 py-1.5 rounded-lg border border-[#263d35]"
                          >
                            <span>
                              {doc.documentType}: {doc.fileName} (
                              {Math.ceil(doc.sizeBytes / 1024)} KB)
                            </span>
                            <a
                              href={doc.signedUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#d4f36a] font-bold hover:underline"
                            >
                              Inspect →
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mandatory note + Decision actions */}
                  <div className="space-y-2.5">
                    <textarea
                      rows={2}
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      placeholder="Mandatory reviewer note explaining this decision (ADM-02)..."
                      className="w-full rounded-lg bg-[#142520] border border-[#263d35] px-3 py-2 text-xs text-white placeholder-[#808681]"
                    />
                    <input
                      type="text"
                      value={evidenceRef}
                      onChange={(e) => setEvidenceRef(e.target.value)}
                      placeholder="Optional evidence reference (e.g. RS-412 / field check ID)"
                      className="w-full rounded-lg bg-[#142520] border border-[#263d35] px-3 py-1.5 text-xs text-white placeholder-[#808681]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDecision(activeListing.id, "approved")}
                        className="px-3.5 py-2 rounded-lg bg-[#d4f36a] text-[#0b1714] text-xs font-bold cursor-pointer"
                      >
                        Approve &amp; Publish
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDecision(activeListing.id, "more_info_required")
                        }
                        className="px-3.5 py-2 rounded-lg bg-white/10 text-white border border-white/20 text-xs font-semibold cursor-pointer"
                      >
                        Request Info
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDecision(activeListing.id, "rejected")}
                        className="px-3.5 py-2 rounded-lg bg-rose-900/80 text-rose-100 border border-rose-700 text-xs font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDecision(activeListing.id, "expired")}
                        className="px-3.5 py-2 rounded-lg bg-white/10 text-[#e8f1e9] border border-white/20 text-xs font-semibold cursor-pointer"
                      >
                        Mark Expired
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDecision(activeListing.id, "escalate")}
                        className="px-3.5 py-2 rounded-lg bg-[#f8e6db] text-[#0b1714] text-xs font-bold cursor-pointer"
                      >
                        Escalate Ownership (TRU-07)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Immutable Status History (VER-03) */}
                <div className="rounded-2xl bg-white border border-[#d0d4ce] p-4 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#70853f]">
                    Status History (VER-03)
                  </h3>
                  {listingHistory.length === 0 ? (
                    <p className="text-xs text-[#7a847f]">
                      No reviewer transitions recorded yet for this listing.
                    </p>
                  ) : (
                    <div className="space-y-1.5 text-xs">
                      {listingHistory.map((h) => (
                        <div
                          key={h.id}
                          className="rounded-lg bg-[#f9faf7] border border-[#dde7d8] p-2.5 flex flex-wrap justify-between gap-2"
                        >
                          <div>
                            <span className="font-bold text-[#0b1714]">
                              {h.fromStatus} → {h.toStatus}
                            </span>
                            <p className="text-[#7a847f] mt-0.5">{h.note}</p>
                          </div>
                          <span className="text-[10px] text-[#7a847f]">
                            {new Date(h.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === "reports" && queueData ? (
        <div className="space-y-3">
          {queueData.reports.length === 0 ? (
            <div className="rounded-2xl bg-white border border-dashed border-[#d0d4ce] p-8 text-center text-xs text-[#7a847f]">
              No listing reports or flags submitted yet.
            </div>
          ) : (
            queueData.reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-2xl bg-white border border-[#d0d4ce] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          rep.status === "open"
                            ? "bg-rose-100 text-rose-800"
                            : rep.status === "dismissed"
                              ? "bg-[#e8f1e9] text-[#0b1714]"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {rep.status}
                      </span>
                      <span className="text-sm font-bold text-[#0b1714]">
                        {rep.listing?.title ?? `Listing ${rep.listingId.slice(0, 8)}`}
                      </span>
                      {rep.listing ? (
                        <span className="text-[11px] text-[#7a847f]">
                          ({rep.listing.areaName} · {rep.listing.publishedStatus})
                        </span>
                      ) : null}
                    </div>
                    <div className="rounded-xl bg-[#f9faf7] border border-[#dde7d8] px-3 py-2 text-xs text-[#0b1714]">
                      <strong className="text-[#70853f]">Report Reason:</strong>{" "}
                      {rep.reason}
                    </div>
                    <div className="text-[11px] text-[#7a847f]">
                      Submitted {new Date(rep.createdAt).toLocaleString()} ·{" "}
                      <a
                        href={`/listings/${rep.listingId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="underline font-semibold text-[#0b1714]"
                      >
                        View Plot →
                      </a>
                    </div>
                  </div>

                  {rep.status === "open" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void handleDecision(rep.listingId, "suspended", rep.id)
                        }
                        className="px-3.5 py-2 rounded-lg bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 cursor-pointer"
                      >
                        Suspend Listing
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDecision(rep.listingId, "keep", rep.id)
                        }
                        className="px-3.5 py-2 rounded-lg bg-[#0b1714] text-[#d4f36a] text-xs font-bold hover:bg-[#142520] cursor-pointer"
                      >
                        Keep Listing
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      ) : null}

      {tab === "sources" ? (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-3">
            {sources.map((src) => (
              <div
                key={src.id}
                className="rounded-2xl bg-white border border-[#d0d4ce] p-4 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0b1714]">{src.name}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-[#e8f1e9] text-[#0b1714] text-[10px] font-bold">
                    {src.crs} · Stale &gt; {src.staleAfterDays}d
                  </span>
                </div>
                <p className="text-[#7a847f]">
                  <strong>Owner:</strong> {src.owner} · <strong>Retrieved:</strong>{" "}
                  {src.retrievedAt} · <strong>Refresh:</strong> {src.refreshOwner}
                </p>
                <p className="text-[#0b1714]">{src.whatCollected}</p>
                <p className="text-[11px] text-[#7a847f]">
                  <strong>License:</strong> {src.license} · <strong>Limits:</strong>{" "}
                  {src.accuracyLimits}
                </p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddSource}
            className="lg:col-span-5 rounded-2xl bg-white border border-[#d0d4ce] p-5 space-y-3 text-xs"
          >
            <h2 className="text-sm font-bold text-[#0b1714]">
              Register Dataset Source (DAT-01–08)
            </h2>
            <input
              required
              placeholder="Source name (e.g. DLRS Mouza Map)"
              value={srcName}
              onChange={(e) => setSrcName(e.target.value)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2"
            />
            <input
              required
              placeholder="Owner / Agency"
              value={srcOwner}
              onChange={(e) => setSrcOwner(e.target.value)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2"
            />
            <input
              required
              placeholder="What was collected"
              value={srcWhat}
              onChange={(e) => setSrcWhat(e.target.value)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Coverage"
                value={srcCoverage}
                onChange={(e) => setSrcCoverage(e.target.value)}
                className="rounded-lg border border-[#d0d4ce] px-3 py-2"
              />
              <input
                required
                placeholder="Format"
                value={srcFormat}
                onChange={(e) => setSrcFormat(e.target.value)}
                className="rounded-lg border border-[#d0d4ce] px-3 py-2"
              />
            </div>
            <input
              required
              placeholder="License / reuse conditions"
              value={srcLicense}
              onChange={(e) => setSrcLicense(e.target.value)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2"
            />
            <input
              required
              placeholder="Accuracy limits"
              value={srcAccuracy}
              onChange={(e) => setSrcAccuracy(e.target.value)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2"
            />
            <input
              required
              placeholder="How used in product"
              value={srcUsage}
              onChange={(e) => setSrcUsage(e.target.value)}
              className="w-full rounded-lg border border-[#d0d4ce] px-3 py-2"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Refresh owner"
                value={srcRefreshOwner}
                onChange={(e) => setSrcRefreshOwner(e.target.value)}
                className="rounded-lg border border-[#d0d4ce] px-3 py-2"
              />
              <input
                type="number"
                required
                min={1}
                placeholder="Stale days"
                value={srcStaleDays}
                onChange={(e) => setSrcStaleDays(e.target.value)}
                className="rounded-lg border border-[#d0d4ce] px-3 py-2"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b1714] px-4 py-2.5 text-xs font-bold text-[#d4f36a] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add to Source Register
            </button>
          </form>
        </div>
      ) : null}

      {tab === "audit" && auditData ? (
        <div className="rounded-2xl bg-white border border-[#d0d4ce] overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-[#dde7d8] font-semibold text-sm text-[#0b1714]">
            Recent Immutable Audit Events ({auditData.auditLogs.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f9faf7] text-[#7a847f] border-b border-[#dde7d8]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                  <th className="px-4 py-2.5 font-semibold">Actor Role</th>
                  <th className="px-4 py-2.5 font-semibold">Action</th>
                  <th className="px-4 py-2.5 font-semibold">Entity</th>
                  <th className="px-4 py-2.5 font-semibold">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3ec]">
                {auditData.auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#f9faf7]">
                    <td className="px-4 py-2.5 whitespace-nowrap text-[#7a847f]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[#0b1714]">
                      {log.actorRole}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[#70853f]">{log.action}</td>
                    <td className="px-4 py-2.5 text-[#7a847f]">{log.entityType}</td>
                    <td className="px-4 py-2.5 text-[#0b1714]">{log.changeSummary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
