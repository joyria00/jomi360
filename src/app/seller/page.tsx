import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { landListings } from "@/db/schema";
import { getCurrentAuth } from "@/lib/auth";
import { SellerPortalClient } from "@/components/SellerPortalClient";

export const dynamic = "force-dynamic";

export default async function SellerPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="rounded-2xl border border-[#d0d4ce] bg-white p-6 text-sm">
        Database is not configured yet.
      </div>
    );
  }

  const auth = await getCurrentAuth().catch(() => null);
  if (!auth) {
    redirect("/login?next=/seller");
  }

  if (auth.user.role !== "seller" && auth.user.role !== "admin_reviewer") {
    return (
      <div className="max-w-xl mx-auto rounded-2xl bg-white border border-[#d0d4ce] p-6 space-y-3">
        <div className="text-base font-bold text-[#0b1714]">Seller Role Required</div>
        <p className="text-xs text-[#7a847f]">
          Only Seller or Reviewer/Admin accounts can submit land listings.
        </p>
        <Link href="/marketplace" className="text-xs font-bold text-[#0b1714] underline">
          Return to Marketplace →
        </Link>
      </div>
    );
  }

  await ensureSchema();
  const db = getDb();
  const mine = await db
    .select()
    .from(landListings)
    .where(eq(landListings.sellerId, auth.user.id))
    .orderBy(desc(landListings.createdAt));

  return <SellerPortalClient initialListings={mine} />;
}
