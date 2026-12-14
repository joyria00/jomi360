import { and, desc, eq } from "drizzle-orm";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { buyerRequirements, landListings } from "@/db/schema";
import { getCurrentAuth } from "@/lib/auth";
import { MarketplaceClient } from "@/components/MarketplaceClient";

export const dynamic = "force-dynamic";

export default async function MarketplacePage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="rounded-2xl border border-[#d0d4ce] bg-white p-6 text-sm">
        Database is not configured yet. Connect Neon Postgres in Vercel Integrations.
      </div>
    );
  }

  await ensureSchema();
  const db = getDb();
  const auth = await getCurrentAuth().catch(() => null);

  const [listings, reqRows] = await Promise.all([
    db
      .select()
      .from(landListings)
      .where(
        and(
          eq(landListings.publishedStatus, "approved"),
          eq(landListings.availabilityStatus, "active")
        )
      )
      .orderBy(desc(landListings.createdAt)),
    auth
      ? db
          .select()
          .from(buyerRequirements)
          .where(
            and(
              eq(buyerRequirements.buyerId, auth.user.id),
              eq(buyerRequirements.isActive, true)
            )
          )
          .limit(1)
      : Promise.resolve([]),
  ]);

  return (
    <MarketplaceClient
      initialListings={listings}
      activeRequirement={reqRows[0] ?? null}
    />
  );
}
