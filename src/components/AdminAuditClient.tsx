"use client";

import { useEffect, useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import type { AuditLogRecord } from "@/db/schema";
import type { SafeUser } from "@/lib/auth";

interface AdminPayload {
  auditLogs: AuditLogRecord[];
  users: SafeUser[];
  summary: {
    totalUsers: number;
    totalRequirements: number;
    activeRequirements: number;
  };
}

export function AdminAuditClient({ initialFresh }: { initialFresh: boolean }) {
  const [isFresh, setIsFresh] = useState(initialFresh);
  const [password, setPassword] = useState("");
  const [data, setData] = useState<AdminPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(initialFresh);

  async function loadAdminData() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/audit");
      const body = await res.json();
      if (res.status === 403 && body.code === "REAUTH_REQUIRED") {
        setIsFresh(false);
        setData(null);
        return;
      }
      if (!res.ok) {
        setError(body.error ?? "Failed to load audit log.");
        return;
      }
      setData(body);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isFresh) {
      void loadAdminData();
    }
  }, [isFresh]);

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

  if (!isFresh) {
    return (
      <div className="max-w-md mx-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
          <Lock className="h-5 w-5 text-emerald-700" />
          Admin Re-authentication Required (AUTH-05)
        </div>
        <p className="text-sm text-slate-600">
          Confirm your password to view the immutable audit log and account directory.
        </p>
        {error ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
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
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer"
          >
            Unlock Admin Route
          </button>
        </form>
      </div>
    );
  }

  if (loading || !data) {
    return <p className="text-sm text-slate-600">Loading audit records...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-emerald-700" />
            Admin Audit Log &amp; Accounts
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Immutable activity trail (`US-12`, `NFR-16`). Records cannot be edited.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Registered / anonymized accounts</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {data.summary.totalUsers}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Saved buyer requirements</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {data.summary.totalRequirements}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Active buyer requirements</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {data.summary.activeRequirements}
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 border-b border-slate-200 font-semibold text-sm text-slate-900">
          Recent Immutable Audit Events
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                <th className="px-4 py-2.5 font-semibold">Actor Role</th>
                <th className="px-4 py-2.5 font-semibold">Action</th>
                <th className="px-4 py-2.5 font-semibold">Entity</th>
                <th className="px-4 py-2.5 font-semibold">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-800">
                    {log.actorRole}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-emerald-800">{log.action}</td>
                  <td className="px-4 py-2.5 text-slate-600">
                    {log.entityType}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{log.changeSummary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
