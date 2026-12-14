import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ShieldAlert } from "lucide-react";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { buyerRequirements } from "@/db/schema";
import { getCurrentAuth } from "@/lib/auth";
import { RequirementsClient } from "@/components/RequirementsClient";

export const dynamic = "force-dynamic";

export default async function RequirementsPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-950">
        Connect Neon Postgres in Vercel Integrations before saving buyer requirements.
      </div>
    );
  }

  const auth = await getCurrentAuth().catch(() => null);
  if (!auth) {
    redirect("/login?next=/requirements");
  }

  if (auth.user.role === "seller") {
    return (
      <div className="max-w-xl mx-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-amber-800 font-semibold">
          <ShieldAlert className="h-5 w-5" />
          Buyer / Investor Role Required
        </div>
        <p className="text-sm text-slate-600">
          Your account is registered as a <strong>Seller</strong>. Per Jomi360 role
          permissions, buyer search requirements are restricted to Buyer/Investor accounts
          (and Reviewers in testing mode).
        </p>
        <Link
          href="/profile"
          className="inline-block text-sm font-semibold text-emerald-700 hover:underline"
        >
          Back to Profile →
        </Link>
      </div>
    );
  }

  await ensureSchema();
  const db = getDb();
  const items = await db
    .select()
    .from(buyerRequirements)
    .where(eq(buyerRequirements.buyerId, auth.user.id))
    .orderBy(desc(buyerRequirements.isActive), desc(buyerRequirements.updatedAt));

  return <RequirementsClient initialRequirements={items} />;
}
