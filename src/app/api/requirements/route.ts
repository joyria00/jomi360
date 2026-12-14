import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { buyerRequirements } from "@/db/schema";
import { toSqft } from "@/lib/units";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, requireRoles } from "@/lib/api-helpers";
import { buyerRequirementSchema } from "@/lib/validation";

const REQUIREMENT_ALLOWED_ROLES = ["buyer_investor", "admin_reviewer"] as const;

export async function GET() {
  try {
    const authRes = await requireRoles(REQUIREMENT_ALLOWED_ROLES);
    if (!authRes.ok) return authRes.response;

    const db = getDb();
    const items = await db
      .select()
      .from(buyerRequirements)
      .where(eq(buyerRequirements.buyerId, authRes.auth.user.id))
      .orderBy(desc(buyerRequirements.isActive), desc(buyerRequirements.updatedAt));

    return NextResponse.json({ requirements: items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const authRes = await requireRoles(REQUIREMENT_ALLOWED_ROLES);
    if (!authRes.ok) return authRes.response;

    const body = await req.json();
    const parsed = buyerRequirementSchema.parse(body);

    const db = getDb();
    const buyerId = authRes.auth.user.id;

    const existing = await db
      .select({ id: buyerRequirements.id })
      .from(buyerRequirements)
      .where(eq(buyerRequirements.buyerId, buyerId));

    // BUY-02: first requirement automatically becomes active; otherwise honor isActive flag.
    const shouldActivate = existing.length === 0 ? true : Boolean(parsed.isActive);

    if (shouldActivate && existing.length > 0) {
      await db
        .update(buyerRequirements)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(buyerRequirements.buyerId, buyerId));
    }

    const tolerancePct = parsed.budgetToleranceEnabled
      ? parsed.budgetTolerancePct
      : 0;

    const [created] = await db
      .insert(buyerRequirements)
      .values({
        buyerId,
        title: parsed.title,
        budgetMinBdt: parsed.budgetMinBdt ?? null,
        budgetMaxBdt: parsed.budgetMaxBdt,
        budgetToleranceEnabled: parsed.budgetToleranceEnabled,
        budgetTolerancePct: tolerancePct,
        preferredAreas: parsed.preferredAreas,
        plotSizeMin: parsed.plotSizeMin,
        plotSizeMax: parsed.plotSizeMax,
        plotSizeUnit: parsed.plotSizeUnit,
        normalizedSizeMinSqft: toSqft(parsed.plotSizeMin, parsed.plotSizeUnit),
        normalizedSizeMaxSqft: toSqft(parsed.plotSizeMax, parsed.plotSizeUnit),
        landType: parsed.landType,
        intendedUse: parsed.intendedUse,
        roadAccessRequired: parsed.roadAccessRequired,
        minRoadWidthFt: parsed.roadAccessRequired
          ? (parsed.minRoadWidthFt ?? null)
          : null,
        maxDistanceToTransportKm: parsed.maxDistanceToTransportKm ?? null,
        notes: parsed.notes ?? null,
        isActive: shouldActivate,
      })
      .returning();

    await recordAuditLog({
      actorId: buyerId,
      actorRole: authRes.auth.user.role,
      action: "buyer_requirement.created",
      entityType: "buyer_requirement",
      entityId: created.id,
      changeSummary: `Created requirement "${created.title}" (${created.plotSizeMin}-${created.plotSizeMax} ${created.plotSizeUnit}, max ${created.budgetMaxBdt} BDT, active=${created.isActive})`,
    });

    return NextResponse.json({ requirement: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
