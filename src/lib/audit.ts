import { ensureSchema, getDb } from "@/db";
import { auditLogs } from "@/db/schema";

export async function recordAuditLog(params: {
  actorId: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  changeSummary: string;
}): Promise<void> {
  await ensureSchema();
  const db = getDb();
  await db.insert(auditLogs).values({
    actorId: params.actorId,
    actorRole: params.actorRole,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    changeSummary: params.changeSummary,
  });
}
