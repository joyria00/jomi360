"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  BuyerRequirementRecord,
  IntendedUse,
  LandType,
  PlotSizeUnit,
} from "@/db/schema";
import {
  DHAKA_PILOT_AREAS,
  INTENDED_USE_LABELS,
  LAND_TYPE_LABELS,
} from "@/lib/dhaka-areas";
import {
  computeEffectiveBudgetMax,
  formatBdt,
  fromSqft,
  toSqft,
  UNIT_LABELS,
} from "@/lib/units";

interface FormState {
  title: string;
  budgetMinBdt: string;
  budgetMaxBdt: string;
  budgetToleranceEnabled: boolean;
  budgetTolerancePct: number;
  preferredAreas: string[];
  plotSizeMin: string;
  plotSizeMax: string;
  plotSizeUnit: PlotSizeUnit;
  landType: LandType;
  intendedUse: IntendedUse;
  roadAccessRequired: boolean;
  minRoadWidthFt: string;
  maxDistanceToTransportKm: string;
  notes: string;
  isActive: boolean;
}

const DEFAULT_FORM: FormState = {
  title: "",
  budgetMinBdt: "",
  budgetMaxBdt: "15000000",
  budgetToleranceEnabled: false,
  budgetTolerancePct: 10,
  preferredAreas: ["Uttara (Sectors 10–18)"],
  plotSizeMin: "3",
  plotSizeMax: "5",
  plotSizeUnit: "katha",
  landType: "residential",
  intendedUse: "self_home",
  roadAccessRequired: true,
  minRoadWidthFt: "20",
  maxDistanceToTransportKm: "2",
  notes: "",
  isActive: true,
};

function recordToForm(req: BuyerRequirementRecord): FormState {
  return {
    title: req.title,
    budgetMinBdt: req.budgetMinBdt != null ? String(req.budgetMinBdt) : "",
    budgetMaxBdt: String(req.budgetMaxBdt),
    budgetToleranceEnabled: req.budgetToleranceEnabled,
    budgetTolerancePct: req.budgetTolerancePct || 10,
    preferredAreas: req.preferredAreas,
    plotSizeMin: String(req.plotSizeMin),
    plotSizeMax: String(req.plotSizeMax),
    plotSizeUnit: req.plotSizeUnit,
    landType: req.landType,
    intendedUse: req.intendedUse,
    roadAccessRequired: req.roadAccessRequired,
    minRoadWidthFt: req.minRoadWidthFt != null ? String(req.minRoadWidthFt) : "",
    maxDistanceToTransportKm:
      req.maxDistanceToTransportKm != null
        ? String(req.maxDistanceToTransportKm)
        : "",
    notes: req.notes ?? "",
    isActive: req.isActive,
  };
}

export function RequirementsClient({
  initialRequirements,
}: {
  initialRequirements: BuyerRequirementRecord[];
}) {
  const [requirements, setRequirements] =
    useState<BuyerRequirementRecord[]>(initialRequirements);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [customAreaInput, setCustomAreaInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const parsedBudgetMax = Number(form.budgetMaxBdt) || 0;
  const parsedSizeMin = Number(form.plotSizeMin) || 0;
  const parsedSizeMax = Number(form.plotSizeMax) || 0;

  const previewMinSqft = parsedSizeMin > 0 ? toSqft(parsedSizeMin, form.plotSizeUnit) : 0;
  const previewMaxSqft = parsedSizeMax > 0 ? toSqft(parsedSizeMax, form.plotSizeUnit) : 0;
  const effectiveMaxBdt = computeEffectiveBudgetMax(
    parsedBudgetMax,
    form.budgetToleranceEnabled,
    form.budgetTolerancePct
  );

  function toggleArea(areaName: string) {
    setForm((prev) => {
      const exists = prev.preferredAreas.includes(areaName);
      return {
        ...prev,
        preferredAreas: exists
          ? prev.preferredAreas.filter((a) => a !== areaName)
          : [...prev.preferredAreas, areaName],
      };
    });
  }

  function addCustomArea() {
    const trimmed = customAreaInput.trim();
    if (!trimmed) return;
    if (!form.preferredAreas.includes(trimmed)) {
      setForm((prev) => ({
        ...prev,
        preferredAreas: [...prev.preferredAreas, trimmed],
      }));
    }
    setCustomAreaInput("");
  }

  function startEdit(req: BuyerRequirementRecord) {
    setEditingId(req.id);
    setForm(recordToForm(req));
    setError(null);
    setFeedback(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(DEFAULT_FORM);
    setError(null);
  }

  async function refreshRequirements() {
    const res = await fetch("/api/requirements");
    if (res.ok) {
      const data = await res.json();
      setRequirements(data.requirements);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmitting(true);

    const payload = {
      title: form.title,
      budgetMinBdt: form.budgetMinBdt.trim() ? Number(form.budgetMinBdt) : null,
      budgetMaxBdt: Number(form.budgetMaxBdt),
      budgetToleranceEnabled: form.budgetToleranceEnabled,
      budgetTolerancePct: form.budgetToleranceEnabled ? form.budgetTolerancePct : 0,
      preferredAreas: form.preferredAreas,
      plotSizeMin: Number(form.plotSizeMin),
      plotSizeMax: Number(form.plotSizeMax),
      plotSizeUnit: form.plotSizeUnit,
      landType: form.landType,
      intendedUse: form.intendedUse,
      roadAccessRequired: form.roadAccessRequired,
      minRoadWidthFt:
        form.roadAccessRequired && form.minRoadWidthFt.trim()
          ? Number(form.minRoadWidthFt)
          : null,
      maxDistanceToTransportKm: form.maxDistanceToTransportKm.trim()
        ? Number(form.maxDistanceToTransportKm)
        : null,
      notes: form.notes.trim() || null,
      isActive: form.isActive,
    };

    try {
      const url = editingId ? `/api/requirements/${editingId}` : "/api/requirements";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save requirement.");
        return;
      }

      await refreshRequirements();
      setFeedback(
        editingId
          ? `Updated requirement "${data.requirement.title}".`
          : `Saved requirement "${data.requirement.title}".`
      );
      setEditingId(null);
      setForm({ ...DEFAULT_FORM, isActive: false });
    } catch {
      setError("Network error while saving requirement.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleActivate(id: string) {
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/requirements/${id}/activate`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Unable to activate requirement.");
      return;
    }
    await refreshRequirements();
    setFeedback("Active buyer requirement updated.");
  }

  async function handleDelete(id: string) {
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/requirements/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Unable to delete requirement.");
      return;
    }
    if (editingId === id) {
      cancelEdit();
    }
    await refreshRequirements();
    setFeedback("Requirement deleted.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Buyer Requirements</h1>
        <p className="text-sm text-slate-600 mt-1">
          Save your BDT budget, preferred Dhaka areas, normalized plot size, land type,
          and accessibility preferences (`BUY-01`–`BUY-04`).
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      ) : null}
      {feedback ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {feedback}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? "Edit Requirement" : "New Requirement"}
            </h2>
            {editingId ? (
              <button
                type="button"
                onClick={cancelEdit}
                className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
              >
                Cancel edit
              </button>
            ) : null}
          </div>

          <div>
            <label htmlFor="req-title" className="block text-sm font-medium text-slate-800 mb-1">
              Requirement label
            </label>
            <input
              id="req-title"
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Uttara Residential Plot for Family Home"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="req-bmin" className="block text-sm font-medium text-slate-800 mb-1">
                Min budget (BDT, optional)
              </label>
              <input
                id="req-bmin"
                type="number"
                min={0}
                step={100000}
                value={form.budgetMinBdt}
                onChange={(e) => setForm((p) => ({ ...p, budgetMinBdt: e.target.value }))}
                placeholder="e.g. 8000000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="req-bmax" className="block text-sm font-medium text-slate-800 mb-1">
                Max budget (BDT)
              </label>
              <input
                id="req-bmax"
                type="number"
                required
                min={1}
                step={100000}
                value={form.budgetMaxBdt}
                onChange={(e) => setForm((p) => ({ ...p, budgetMaxBdt: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              {parsedBudgetMax > 0 ? (
                <p className="text-xs text-slate-500 mt-1">{formatBdt(parsedBudgetMax)}</p>
              ) : null}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={form.budgetToleranceEnabled}
                onChange={(e) =>
                  setForm((p) => ({ ...p, budgetToleranceEnabled: e.target.checked }))
                }
                className="rounded border-slate-300 text-emerald-700"
              />
              Enable opt-in budget tolerance (BUY-04)
            </label>
            {form.budgetToleranceEnabled ? (
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                <label htmlFor="req-tol">Tolerance % (up to 25%):</label>
                <input
                  id="req-tol"
                  type="number"
                  min={1}
                  max={25}
                  value={form.budgetTolerancePct}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      budgetTolerancePct: Number(e.target.value) || 0,
                    }))
                  }
                  className="w-20 rounded border border-slate-300 px-2 py-1 bg-white"
                />
                <span>
                  Effective ceiling: <strong>{formatBdt(effectiveMaxBdt)}</strong>
                </span>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Strict hard filter at max budget unless you explicitly enable tolerance.
              </p>
            )}
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">
              Preferred Dhaka areas / mouzas
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DHAKA_PILOT_AREAS.map((area) => {
                const selected = form.preferredAreas.includes(area.name);
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => toggleArea(area.name)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      selected
                        ? "bg-emerald-700 text-white border-emerald-700"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {area.name}
                  </button>
                );
              })}
              {form.preferredAreas
                .filter((a) => !DHAKA_PILOT_AREAS.some((d) => d.name === a))
                .map((custom) => (
                  <button
                    key={custom}
                    type="button"
                    onClick={() => toggleArea(custom)}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-700 text-white border border-emerald-700 cursor-pointer"
                  >
                    {custom} ×
                  </button>
                ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={customAreaInput}
                onChange={(e) => setCustomAreaInput(e.target.value)}
                placeholder="Add custom mouza or neighbourhood..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={addCustomArea}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="req-smin" className="block text-sm font-medium text-slate-800 mb-1">
                Min size
              </label>
              <input
                id="req-smin"
                type="number"
                required
                min={0.1}
                step="any"
                value={form.plotSizeMin}
                onChange={(e) => setForm((p) => ({ ...p, plotSizeMin: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="req-smax" className="block text-sm font-medium text-slate-800 mb-1">
                Max size
              </label>
              <input
                id="req-smax"
                type="number"
                required
                min={0.1}
                step="any"
                value={form.plotSizeMax}
                onChange={(e) => setForm((p) => ({ ...p, plotSizeMax: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="req-unit" className="block text-sm font-medium text-slate-800 mb-1">
                Unit
              </label>
              <select
                id="req-unit"
                value={form.plotSizeUnit}
                onChange={(e) =>
                  setForm((p) => ({ ...p, plotSizeUnit: e.target.value as PlotSizeUnit }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {Object.entries(UNIT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {previewMinSqft > 0 && previewMaxSqft >= previewMinSqft ? (
            <p className="text-xs text-slate-500">
              Normalized range for comparison:{" "}
              <strong>
                {previewMinSqft.toLocaleString()} – {previewMaxSqft.toLocaleString()} sq ft
              </strong>{" "}
              ({fromSqft(previewMinSqft, "katha")} – {fromSqft(previewMaxSqft, "katha")} Katha)
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="req-type" className="block text-sm font-medium text-slate-800 mb-1">
                Land type
              </label>
              <select
                id="req-type"
                value={form.landType}
                onChange={(e) =>
                  setForm((p) => ({ ...p, landType: e.target.value as LandType }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {Object.entries(LAND_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="req-use" className="block text-sm font-medium text-slate-800 mb-1">
                Intended use
              </label>
              <select
                id="req-use"
                value={form.intendedUse}
                onChange={(e) =>
                  setForm((p) => ({ ...p, intendedUse: e.target.value as IntendedUse }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {Object.entries(INTENDED_USE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5 space-y-3">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Optional Accessibility Preferences (BUY-03)
            </span>
            <label className="inline-flex items-center gap-2 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={form.roadAccessRequired}
                onChange={(e) =>
                  setForm((p) => ({ ...p, roadAccessRequired: e.target.checked }))
                }
                className="rounded border-slate-300 text-emerald-700"
              />
              Direct paved/motorable road access required
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              {form.roadAccessRequired ? (
                <div>
                  <label htmlFor="req-road" className="block text-xs font-medium text-slate-700 mb-1">
                    Min road width (ft)
                  </label>
                  <input
                    id="req-road"
                    type="number"
                    min={4}
                    max={300}
                    value={form.minRoadWidthFt}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, minRoadWidthFt: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
              ) : null}
              <div>
                <label htmlFor="req-transit" className="block text-xs font-medium text-slate-700 mb-1">
                  Max distance to transit (km)
                </label>
                <input
                  id="req-transit"
                  type="number"
                  min={0.1}
                  max={50}
                  step="0.1"
                  value={form.maxDistanceToTransportKm}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      maxDistanceToTransportKm: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="req-notes" className="block text-sm font-medium text-slate-800 mb-1">
              Notes (optional)
            </label>
            <textarea
              id="req-notes"
              rows={2}
              maxLength={1000}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="e.g. Corner plot preferred, north/south facing"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
              className="rounded border-slate-300 text-emerald-700"
            />
            Mark as active requirement (BUY-02)
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {submitting
              ? "Saving..."
              : editingId
                ? "Update Requirement"
                : "Save Buyer Requirement"}
          </button>
        </form>

        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Saved Requirements ({requirements.length})
            </h2>
            <span className="text-xs text-slate-500">One active profile used for matching</span>
          </div>

          {requirements.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-2">
              <Sparkles className="h-6 w-6 text-emerald-700 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">
                No saved buyer requirements yet
              </p>
              <p className="text-xs text-slate-600">
                Create your first land requirement on the left. Your first requirement is
                automatically marked active.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {requirements.map((req) => {
                const effMax = computeEffectiveBudgetMax(
                  req.budgetMaxBdt,
                  req.budgetToleranceEnabled,
                  req.budgetTolerancePct
                );
                return (
                  <div
                    key={req.id}
                    className={`rounded-2xl bg-white border p-5 shadow-sm space-y-3 ${
                      req.isActive
                        ? "border-emerald-600 ring-1 ring-emerald-600"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">{req.title}</h3>
                          {req.isActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Active
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {LAND_TYPE_LABELS[req.landType] ?? req.landType} ·{" "}
                          {INTENDED_USE_LABELS[req.intendedUse] ?? req.intendedUse}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!req.isActive ? (
                          <button
                            type="button"
                            onClick={() => handleActivate(req.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
                          >
                            Set Active
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => startEdit(req)}
                          aria-label={`Edit ${req.title}`}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(req.id)}
                          aria-label={`Delete ${req.title}`}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <dl className="grid gap-2 sm:grid-cols-2 text-xs text-slate-700 bg-slate-50 rounded-xl p-3">
                      <div>
                        <dt className="text-slate-500">Budget (BDT)</dt>
                        <dd className="font-semibold text-slate-900">
                          {req.budgetMinBdt != null
                            ? `${formatBdt(req.budgetMinBdt)} – `
                            : "Up to "}
                          {formatBdt(req.budgetMaxBdt)}
                        </dd>
                        {req.budgetToleranceEnabled ? (
                          <dd className="text-emerald-700 mt-0.5">
                            +{req.budgetTolerancePct}% tolerance enabled (up to{" "}
                            {formatBdt(effMax)})
                          </dd>
                        ) : null}
                      </div>
                      <div>
                        <dt className="text-slate-500">Plot size</dt>
                        <dd className="font-semibold text-slate-900">
                          {req.plotSizeMin} – {req.plotSizeMax} {UNIT_LABELS[req.plotSizeUnit]}
                        </dd>
                        <dd className="text-slate-500 mt-0.5">
                          Normalized: {req.normalizedSizeMinSqft.toLocaleString()} –{" "}
                          {req.normalizedSizeMaxSqft.toLocaleString()} sq ft
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-slate-500">Preferred areas</dt>
                        <dd className="font-medium text-slate-900 mt-0.5">
                          {req.preferredAreas.join(", ")}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-slate-500">Accessibility preferences</dt>
                        <dd className="text-slate-800 mt-0.5">
                          {req.roadAccessRequired
                            ? `Road access required${req.minRoadWidthFt ? ` (min ${req.minRoadWidthFt} ft)` : ""}`
                            : "Road access optional"}
                          {req.maxDistanceToTransportKm != null
                            ? ` · Max ${req.maxDistanceToTransportKm} km to transit`
                            : ""}
                        </dd>
                      </div>
                      {req.notes ? (
                        <div className="sm:col-span-2">
                          <dt className="text-slate-500">Notes</dt>
                          <dd className="text-slate-800 mt-0.5">{req.notes}</dd>
                        </div>
                      ) : null}
                    </dl>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
