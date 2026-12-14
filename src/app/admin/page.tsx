import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentAuth } from "@/lib/auth";
import { AdminAuditClient } from "@/components/AdminAuditClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const auth = await getCurrentAuth().catch(() => null);
  if (!auth) {
    redirect("/login?next=/admin");
  }

  if (auth.user.role !== "admin_reviewer") {
    return (
      <div className="max-w-xl mx-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-rose-800 font-semibold">
          <ShieldAlert className="h-5 w-5" />
          403 — Reviewer / Admin Access Only
        </div>
        <p className="text-sm text-slate-600">
          This protected route (`AUTH-03`, `AUTH-05`) is restricted to appointed Reviewer /
          Admin accounts.
        </p>
        <Link
          href="/"
          className="inline-block text-sm font-semibold text-emerald-700 hover:underline"
        >
          Return to overview →
        </Link>
      </div>
    );
  }

  return <AdminAuditClient initialFresh={auth.session.isReauthFresh} />;
}
