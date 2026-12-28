import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { SELLER_AUTHORITY_TYPES, sellerProfiles } from "@/db/schema";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, requireRoles } from "@/lib/api-helpers";

const sellerProfileSchema = z.object({
  authorityType: z.enum(SELLER_AUTHORITY_TYPES),
  nidReference: z
    .string()
    .trim()
    .max(40, "NID reference must be 40 characters or fewer.")
    .optional()
    .or(z.literal("")),
  authorityNotes: z
    .string()
    .trim()
    .max(600, "Authority notes must be 600 characters or fewer.")
    .optional()
    .or(z.literal("")),
});

export async function GET() {
  try {
    const authRes = await requireRoles(["seller", "admin_reviewer"]);
    if (!authRes.ok) return authRes.response;

    const db = getDb();
    const [profile] = await db
      .select()
      .from(sellerProfiles)
      .where(eq(sellerProfiles.userId, authRes.auth.user.id))
      .limit(1);

    return NextResponse.json({
      profile: profile
        ? {
            ...profile,
            // TRU-03: mask NID reference except last 4 chars on read
            nidMasked: profile.nidReference
              ? `••••${profile.nidReference.slice(-4)}`
              : null,
          }
        : null,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const authRes = await requireRoles(["seller", "admin_reviewer"]);
    if (!authRes.ok) return authRes.response;

    const body = await req.json();
    const parsed = sellerProfileSchema.parse(body);

    const db = getDb();
    const userId = authRes.auth.user.id;
    const now = new Date();

    const [existing] = await db
      .select()
      .from(sellerProfiles)
      .where(eq(sellerProfiles.userId, userId))
      .limit(1);

    let saved;
    if (existing) {
      [saved] = await db
        .update(sellerProfiles)
        .set({
          authorityType: parsed.authorityType,
          nidReference: parsed.nidReference?.trim() || existing.nidReference,
          authorityNotes: parsed.authorityNotes?.trim() || null,
          identityStatus:
            parsed.nidReference?.trim() || existing.nidReference
              ? "Pending"
              : existing.identityStatus,
          authorityStatus: "Not reviewed",
          updatedAt: now,
        })
        .where(eq(sellerProfiles.userId, userId))
        .returning();
    } else {
      [saved] = await db
        .insert(sellerProfiles)
        .values({
          userId,
          authorityType: parsed.authorityType,
          nidReference: parsed.nidReference?.trim() || null,
          authorityNotes: parsed.authorityNotes?.trim() || null,
          identityStatus: parsed.nidReference?.trim() ? "Pending" : "Not submitted",
          authorityStatus: "Not reviewed",
        })
        .returning();
    }

    await recordAuditLog({
      actorId: userId,
      actorRole: authRes.auth.user.role,
      action: "seller.onboarding_submitted",
      entityType: "seller_profile",
      entityId: userId,
      changeSummary: `Updated seller authority (${saved.authorityType}); identity=${saved.identityStatus}`,
    });

    return NextResponse.json({
      profile: {
        ...saved,
        nidReference: null,
        nidMasked: saved.nidReference ? `••••${saved.nidReference.slice(-4)}` : null,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
