import { NextResponse } from "next/server";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { sql } from "drizzle-orm";

export async function GET() {
  const dbConfigured = isDatabaseConfigured();
  if (!dbConfigured) {
    return NextResponse.json({
      ok: true,
      dbConfigured: false,
      dbConnected: false,
    });
  }

  try {
    await ensureSchema();
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({
      ok: true,
      dbConfigured: true,
      dbConnected: true,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        dbConfigured: true,
        dbConnected: false,
        error: err instanceof Error ? err.message : "Database check failed",
      },
      { status: 503 }
    );
  }
}
