import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  landListings,
  listingReports,
  listingStatusHistory,
  PUBLISHED_STATUSES,
  type PublishedStatus,
} from "@/db/schema";
import { handleApiError, requireRoles } from "@/lib/api-helpers";

/**
 * ADM-01 / ADM-03 / VER-02:
 * Returns the admin review queue filtered by status and age,
 * along with counts by status, open user flags, and status history.
 */
export async function GET(req: NextRequest) {
  try {
    const authRes = await requireRoles(["admin_reviewer"], {
      requireFreshReauth: true,
    });
    if (!authRes.ok) return authRes.response;

    const db = getDb();
    const statusFilter = req.nextUrl.searchParams.get("status") ?? "all";
    const ageFilter = req.nextUrl.searchParams.get("age") ?? "newest";

    const orderExpr =
      ageFilter === "oldest"
        ? landListings.createdAt
        : desc(landListings.createdAt);

    const allListings = await db.select().from(landListings).orderBy(orderExpr);
    const reports = await db
      .select()
      .from(listingReports)
      .orderBy(desc(listingReports.createdAt))
      .limit(100);
    const history = await db
      .select()
      .from(listingStatusHistory)
      .orderBy(desc(listingStatusHistory.createdAt))
      .limit(100);

    const countsByStatus: Record<string, number> = {
      draft: 0,
      pending: 0,
      more_info_required: 0,
      approved: 0,
      rejected: 0,
      suspended: 0,
      expired: 0,
      escalated: 0,
    };

    for (const item of allListings) {
      countsByStatus[item.publishedStatus] =
        (countsByStatus[item.publishedStatus] ?? 0) + 1;
      if (item.escalated) countsByStatus.escalated += 1;
    }

    const filteredListings = allListings.filter((item) => {
      if (statusFilter === "all") return true;
      if (statusFilter === "escalated") return item.escalated;
      if ((PUBLISHED_STATUSES as readonly string[]).includes(statusFilter)) {
        return item.publishedStatus === (statusFilter as PublishedStatus);
      }
      return true;
    });

    const listingMap = new Map(
      allListings.map((l) => [
        l.id,
        {
          title: l.title,
          areaName: l.areaName,
          publishedStatus: l.publishedStatus,
          availabilityStatus: l.availabilityStatus,
        },
      ])
    );

    const enrichedReports = reports.map((rep) => ({
      ...rep,
      listing: listingMap.get(rep.listingId) ?? null,
    }));

    const openReports = reports.filter((r) => r.status === "open").length;

    return NextResponse.json({
      listings: filteredListings,
      countsByStatus,
      openReports,
      reports: enrichedReports,
      history,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
