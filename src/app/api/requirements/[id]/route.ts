import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { buyerRequirements } from "@/db/schema";
import { toSqft } from "@/lib/units";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireRoles } from "@/lib/api-helpers";
import { buyerRequirementSchema } from "@/lib/validation";

const REQUIREMENT_ALLOWED_ROLES = ["buyer_investor", "admin_reviewer"] as const;
const uuidSchema = z.string().uuid();

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authRes = await requireRoles(REQUIREMENT_ALLOWED_ROLES);
    if (!authRes.ok) return authRes.response;

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return jsonError("Invalid requirement ID.", 400);
    }

    const body = await req.json();
    const parsed = buyerRequirementSchema.parse(body);

    const db = getDb();
    const buyerId = authRes.auth.user.id;

    const [existing] = await db
      .select()
      .from(buyerRequirements)
      .where(and(eq(buyerRequirements.id, id), eq(buyerRequirements.buyerId, buyerId)))
      .limit(1);

    if (!existing) {
      return jsonError("Buyer requirement not found.", 404);
    }

    if (parsed.isActive) {
      await db
        .update(buyerRequirements)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(buyerRequirements.buyerId, buyerId));
    }

    const tolerancePct = parsed.budgetToleranceEnabled
      ? parsed.budgetTolerancePct
      : 0;

    const [updated] = await db
      .update(buyerRequirements)
      .set({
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
        isActive: parsed.isActive ?? existing.isActive,
        updatedAt: new Date(),
      })
      .where(and(eq(buyerRequirements.id, id), eq(buyerRequirements.buyerId, buyerId)))
      .returning();

    await recordAuditLog({
      actorId: buyerId,
      actorRole: authRes.auth.user.role,
      action: "buyer_requirement.updated",
      entityType: "buyer_requirement",
      entityId: updated.id,
      changeSummary: `Updated requirement "${updated.title}"`,
    });

    return NextResponse.json({ requirement: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authRes = await requireRoles(REQUIREMENT_ALLOWED_ROLES);
    if (!authRes.ok) return authRes.response;

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return jsonError("Invalid requirement ID.", 400);
    }

    const db = getDb();
    const buyerId = authRes.auth.user.id;

    const [deleted] = await db
      .delete(buyerRequirements)
      .where(and(eq(buyerRequirements.id, id), eq(buyerRequirements.buyerId, buyerId)))
      .returning();

    if (!deleted) {
      return jsonError("Buyer requirement not found.", 404);
    }

    await recordAuditLog({
      actorId: buyerId,
      actorRole: authRes.auth.user.role,
      action: "buyer_requirement.deleted",
      entityType: "buyer_requirement",
      entityId: deleted.id,
      changeSummary: `Deleted requirement "${deleted.title}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
