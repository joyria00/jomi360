import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { sourceRegister } from "@/db/schema";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, requireRoles } from "@/lib/api-helpers";

const createSourceSchema = z.object({
  name: z.string().trim().min(2).max(160),
  owner: z.string().trim().min(2).max(160),
  url: z.string().trim().max(300).optional().or(z.literal("")),
  whatCollected: z.string().trim().min(3).max(400),
  retrievedAt: z.string().trim().min(4).max(40),
  coverage: z.string().trim().min(2).max(160),
  crs: z.string().trim().min(2).max(60).default("EPSG:4326"),
  format: z.string().trim().min(2).max(80),
  license: z.string().trim().min(2).max(160),
  accuracyLimits: z.string().trim().min(2).max(300),
  bulkAccessAllowed: z.boolean().default(false),
  usageInProduct: z.string().trim().min(2).max(200),
  refreshOwner: z.string().trim().min(2).max(80),
  staleAfterDays: z.number().int().min(1).max(3650).default(90),
});

export async function GET() {
  try {
    const authRes = await requireRoles(["admin_reviewer"], {
      requireFreshReauth: true,
    });
    if (!authRes.ok) return authRes.response;

    const db = getDb();
    const sources = await db
      .select()
      .from(sourceRegister)
      .orderBy(desc(sourceRegister.createdAt));
    return NextResponse.json({ sources });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const authRes = await requireRoles(["admin_reviewer"], {
      requireFreshReauth: true,
    });
    if (!authRes.ok) return authRes.response;

    const body = await req.json();
    const parsed = createSourceSchema.parse(body);

    const db = getDb();
    const [created] = await db
      .insert(sourceRegister)
      .values({
        name: parsed.name,
        owner: parsed.owner,
        url: parsed.url?.trim() || null,
        whatCollected: parsed.whatCollected,
        retrievedAt: parsed.retrievedAt,
        coverage: parsed.coverage,
        crs: parsed.crs,
        format: parsed.format,
        license: parsed.license,
        accuracyLimits: parsed.accuracyLimits,
        bulkAccessAllowed: parsed.bulkAccessAllowed,
        usageInProduct: parsed.usageInProduct,
        refreshOwner: parsed.refreshOwner,
        staleAfterDays: parsed.staleAfterDays,
      })
      .returning();

    await recordAuditLog({
      actorId: authRes.auth.user.id,
      actorRole: authRes.auth.user.role,
      action: "source_register.created",
      entityType: "source_register",
      entityId: created.id,
      changeSummary: `Registered data source "${created.name}" (${created.crs}, stale after ${created.staleAfterDays}d)`,
    });

    return NextResponse.json({ source: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
