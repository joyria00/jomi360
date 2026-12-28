import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  DOCUMENT_TYPES,
  landListings,
  listingDocuments,
  listingStatusHistory,
  type DocumentType,
} from "@/db/schema";
import { signDocumentAccess } from "@/lib/signed-urls";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, jsonError, requireDbAndAuth } from "@/lib/api-helpers";

const uuidSchema = z.string().uuid();
const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB [Default] per NFR-03
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
]);

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authRes = await requireDbAndAuth();
    if (!authRes.ok) return authRes.response;

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return jsonError("Invalid listing ID.", 400);
    }

    const db = getDb();
    const [listing] = await db
      .select({ id: landListings.id, sellerId: landListings.sellerId })
      .from(landListings)
      .where(eq(landListings.id, id))
      .limit(1);

    if (!listing) {
      return jsonError("Listing not found.", 404);
    }

    // NFR-04 / NFR-05: Only owner and authorized reviewers can view document metadata
    const isAdmin = authRes.auth.user.role === "admin_reviewer";
    const isOwner = listing.sellerId === authRes.auth.user.id;
    if (!isAdmin && !isOwner) {
      return jsonError("Private documents are restricted to owner and reviewers.", 403);
    }

    const rows = await db
      .select({
        id: listingDocuments.id,
        listingId: listingDocuments.listingId,
        documentType: listingDocuments.documentType,
        fileName: listingDocuments.fileName,
        mimeType: listingDocuments.mimeType,
        sizeBytes: listingDocuments.sizeBytes,
        createdAt: listingDocuments.createdAt,
      })
      .from(listingDocuments)
      .where(eq(listingDocuments.listingId, id))
      .orderBy(desc(listingDocuments.createdAt));

    const documents = rows.map((doc) => {
      const signed = signDocumentAccess(doc.id, authRes.auth.user.id);
      return {
        ...doc,
        signedUrl: signed.url,
        expiresAt: new Date(signed.exp * 1000).toISOString(),
      };
    });

    return NextResponse.json({ documents });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authRes = await requireDbAndAuth();
    if (!authRes.ok) return authRes.response;

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return jsonError("Invalid listing ID.", 400);
    }

    const db = getDb();
    const [listing] = await db
      .select()
      .from(landListings)
      .where(eq(landListings.id, id))
      .limit(1);

    if (!listing) {
      return jsonError("Listing not found.", 404);
    }

    const isAdmin = authRes.auth.user.role === "admin_reviewer";
    if (!isAdmin && listing.sellerId !== authRes.auth.user.id) {
      return jsonError("Only the listing owner can upload supporting documents.", 403);
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const docTypeRaw = String(formData.get("documentType") ?? "other");
    const documentType = (DOCUMENT_TYPES as readonly string[]).includes(docTypeRaw)
      ? (docTypeRaw as DocumentType)
      : "other";

    if (!(file instanceof File)) {
      return jsonError("Attach a PDF, JPG, or PNG file.", 400);
    }
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return jsonError(
        "Unsupported file type. Allowed formats: PDF, JPG, PNG (NFR-03).",
        400
      );
    }
    if (file.size === 0 || file.size > MAX_DOC_BYTES) {
      return jsonError("File size must be between 1 byte and 10 MB (NFR-03).", 400);
    }

    const bytes = await file.arrayBuffer();
    const contentBase64 = Buffer.from(bytes).toString("base64");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);

    const [created] = await db
      .insert(listingDocuments)
      .values({
        listingId: id,
        uploaderId: authRes.auth.user.id,
        documentType,
        fileName: safeName,
        mimeType: file.type,
        sizeBytes: file.size,
        contentBase64,
      })
      .returning({
        id: listingDocuments.id,
        listingId: listingDocuments.listingId,
        documentType: listingDocuments.documentType,
        fileName: listingDocuments.fileName,
        mimeType: listingDocuments.mimeType,
        sizeBytes: listingDocuments.sizeBytes,
        createdAt: listingDocuments.createdAt,
      });

    // LST-06: Uploading new documents on a published listing flags it back to review
    if (!isAdmin && listing.publishedStatus === "approved") {
      await db
        .update(landListings)
        .set({ publishedStatus: "pending", updatedAt: new Date() })
        .where(eq(landListings.id, id));
      await db.insert(listingStatusHistory).values({
        listingId: id,
        fromStatus: "approved",
        toStatus: "pending",
        actorId: authRes.auth.user.id,
        actorRole: authRes.auth.user.role,
        note: `New document (${documentType}) uploaded; returned to pending review (LST-06).`,
      });
    }

    await recordAuditLog({
      actorId: authRes.auth.user.id,
      actorRole: authRes.auth.user.role,
      action: "document.uploaded",
      entityType: "listing_document",
      entityId: created.id,
      changeSummary: `Uploaded private ${documentType} document (${safeName}, ${file.size} bytes) for listing ${id}`,
    });

    const signed = signDocumentAccess(created.id, authRes.auth.user.id);
    return NextResponse.json(
      {
        document: {
          ...created,
          signedUrl: signed.url,
          expiresAt: new Date(signed.exp * 1000).toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
