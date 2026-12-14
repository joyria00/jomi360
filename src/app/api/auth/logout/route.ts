import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { sessions } from "@/db/schema";
import {
  clearSessionCookie,
  hashOpaqueToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token && isDatabaseConfigured()) {
    try {
      await ensureSchema();
      const db = getDb();
      await db
        .delete(sessions)
        .where(eq(sessions.tokenHash, hashOpaqueToken(token)));
    } catch (err) {
      console.error("Failed to remove session row:", err);
    }
  }

  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
