import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { buyerRequirements } from "@/db/schema";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireRoles } from "@/lib/api-helpers";

const REQUIREMENT_ALLOWED_ROLES = ["buyer_investor", "admin_reviewer"] as const;
const uuidSchema = z.string().uuid();

export async function POST(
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

    const [target] = await db
      .select()
      .from(buyerRequirements)
      .where(and(eq(buyerRequirements.id, id), eq(buyerRequirements.buyerId, buyerId)))
      .limit(1);

    if (!target) {
      return jsonError("Buyer requirement not found.", 404);
    }

    const now = new Date();
    await db
      .update(buyerRequirements)
      .set({ isActive: false, updatedAt: now })
      .where(eq(buyerRequirements.buyerId, buyerId));

    const [activated] = await db
      .update(buyerRequirements)
      .set({ isActive: true, updatedAt: now })
      .where(and(eq(buyerRequirements.id, id), eq(buyerRequirements.buyerId, buyerId)))
      .returning();

    await recordAuditLog({
      actorId: buyerId,
      actorRole: authRes.auth.user.role,
      action: "buyer_requirement.activated",
      entityType: "buyer_requirement",
      entityId: activated.id,
      changeSummary: `Marked "${activated.title}" as active requirement`,
    });

    return NextResponse.json({ requirement: activated });
  } catch (err) {
    return handleApiError(err);
  }
}
