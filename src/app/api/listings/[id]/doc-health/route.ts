import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { ensureSchema, getDb } from "@/db";
import { landListings, listingDocuments } from "@/db/schema";
import { getCurrentAuth } from "@/lib/auth";
import { evaluateDocumentHealth } from "@/lib/doc-health";
import { handleApiError, jsonError } from "@/lib/api-helpers";

const uuidSchema = z.string().uuid();

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return jsonError("Invalid listing ID.", 400);
    }

    await ensureSchema();
    const db = getDb();
    const auth = await getCurrentAuth().catch(() => null);

    const [listing] = await db
      .select()
      .from(landListings)
      .where(eq(landListings.id, id))
      .limit(1);

    if (!listing) {
      return jsonError("Listing not found.", 404);
    }

    const isOwnerOrAdmin =
      auth?.user.role === "admin_reviewer" || auth?.user.id === listing.sellerId;
    if (
      !isOwnerOrAdmin &&
      (listing.publishedStatus !== "approved" ||
        listing.availabilityStatus !== "active")
    ) {
      return jsonError("Listing not found.", 404);
    }

    const docs = await db
      .select({
        documentType: listingDocuments.documentType,
        fileName: listingDocuments.fileName,
        sizeBytes: listingDocuments.sizeBytes,
      })
      .from(listingDocuments)
      .where(eq(listingDocuments.listingId, id));

    const health = evaluateDocumentHealth(listing, docs);

    return NextResponse.json({ health, documentCount: docs.length });
  } catch (err) {
    return handleApiError(err);
  }
}
