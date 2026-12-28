import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { landListings, listingDocuments } from "@/db/schema";
import { verifyDocumentSignature } from "@/lib/signed-urls";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireDbAndAuth } from "@/lib/api-helpers";

const uuidSchema = z.string().uuid();

/**
 * ADM-04 / NFR-06: Serves private supporting documents only via valid
 * short-lived HMAC-signed URLs to the listing owner or an authorized reviewer.
 * Every access is written to the immutable audit log.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ docId: string }> }
) {
  try {
    const authRes = await requireDbAndAuth();
    if (!authRes.ok) return authRes.response;

    const { docId } = await context.params;
    if (!uuidSchema.safeParse(docId).success) {
      return jsonError("Invalid document ID.", 400);
    }

    const exp = req.nextUrl.searchParams.get("exp");
    const sig = req.nextUrl.searchParams.get("sig");

    if (!verifyDocumentSignature(docId, authRes.auth.user.id, exp, sig)) {
      return jsonError("Signed document link is invalid or expired.", 403, {
        code: "INVALID_SIGNED_URL",
      });
    }

    const db = getDb();
    const [doc] = await db
      .select()
      .from(listingDocuments)
      .where(eq(listingDocuments.id, docId))
      .limit(1);

    if (!doc) {
      return jsonError("Document not found.", 404);
    }

    const [listing] = await db
      .select({ sellerId: landListings.sellerId })
      .from(landListings)
      .where(eq(landListings.id, doc.listingId))
      .limit(1);

    const isAdmin = authRes.auth.user.role === "admin_reviewer";
    const isOwner = listing?.sellerId === authRes.auth.user.id;
    if (!isAdmin && !isOwner) {
      return jsonError("Forbidden: unauthorized document access.", 403);
    }

    await recordAuditLog({
      actorId: authRes.auth.user.id,
      actorRole: authRes.auth.user.role,
      action: "document.viewed",
      entityType: "listing_document",
      entityId: doc.id,
      changeSummary: `Accessed private ${doc.documentType} document (${doc.fileName}) via signed URL`,
    });

    const buffer = Buffer.from(doc.contentBase64, "base64");
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType,
        "Content-Disposition": `inline; filename="${doc.fileName}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
