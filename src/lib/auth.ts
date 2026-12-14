import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { ensureSchema, getDb, isDatabaseConfigured } from "@/db";
import { sessions, users, type ContactVisibility, type UserRecord, type UserRole } from "@/db/schema";

export const SESSION_COOKIE_NAME = "jomi360_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const REAUTH_TTL_MS = 15 * 60 * 1000; // 15 minutes for sensitive/admin actions

function getAuthSecret(): string {
  const envSecret = process.env.AUTH_SECRET;
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  // Derive a deterministic secret across all serverless instances when AUTH_SECRET is unset
  const dbUrl = process.env.DATABASE_URL;
  if (dbUrl) {
    return crypto
      .createHash("sha256")
      .update(`jomi360-session-v1:${dbUrl}`)
      .digest("hex");
  }
  return "jomi360-local-dev-secret-change-in-prod";
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export function hashOpaqueToken(token: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(token)
    .digest("hex");
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function generateSixDigitCode(): string {
  const num = crypto.randomInt(100000, 1000000);
  return String(num);
}

export function isReauthFresh(lastReauthAt: Date, now: Date = new Date()): boolean {
  return now.getTime() - lastReauthAt.getTime() <= REAUTH_TTL_MS;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: UserRole;
  activeMode: "buyer" | "investor";
  accountStatus: "active" | "pending_review" | "suspended" | "deleted";
  contactVisibility: ContactVisibility;
  showPhoneInEnquiries: boolean;
  showEmailInEnquiries: boolean;
  createdAt: string;
}

export function sanitizeUser(user: UserRecord): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    role: user.role,
    activeMode: user.activeMode,
    accountStatus: user.accountStatus,
    contactVisibility: user.contactVisibility,
    showPhoneInEnquiries: user.showPhoneInEnquiries,
    showEmailInEnquiries: user.showEmailInEnquiries,
    createdAt: user.createdAt.toISOString(),
  };
}

/**
 * Enforces AUTH-04 privacy rules for viewing another user's contact details.
 */
export function filterPublicContact(
  viewer: { id: string; role: UserRole } | null,
  target: UserRecord,
  context: { hasApprovedEnquiry?: boolean; hasAnyEnquiry?: boolean } = {}
): { name: string; email: string | null; phone: string | null; visibility: ContactVisibility } {
  const isSelf = viewer?.id === target.id;
  const isReviewer = viewer?.role === "admin_reviewer";
  if (isSelf || isReviewer) {
    return {
      name: target.name,
      email: target.email,
      phone: target.phone,
      visibility: target.contactVisibility,
    };
  }

  if (target.contactVisibility === "private") {
    return {
      name: target.name,
      email: null,
      phone: null,
      visibility: target.contactVisibility,
    };
  }

  const allowedByContext =
    (target.contactVisibility === "enquiries_only" && Boolean(context.hasAnyEnquiry)) ||
    (target.contactVisibility === "approved_buyers" && Boolean(context.hasApprovedEnquiry));

  if (!allowedByContext) {
    return {
      name: target.name,
      email: null,
      phone: null,
      visibility: target.contactVisibility,
    };
  }

  return {
    name: target.name,
    email: target.showEmailInEnquiries ? target.email : null,
    phone: target.showPhoneInEnquiries ? target.phone : null,
    visibility: target.contactVisibility,
  };
}

export function hasRoleAccess(userRole: UserRole, allowedRoles: readonly UserRole[]): boolean {
  return allowedRoles.includes(userRole);
}

export interface AuthContext {
  user: SafeUser;
  session: {
    id: string;
    expiresAt: string;
    lastReauthAt: string;
    isReauthFresh: boolean;
  };
}

export async function createUserSession(
  userId: string,
  userAgent: string | null = null
): Promise<{ token: string; expiresAt: Date }> {
  await ensureSchema();
  const db = getDb();
  const token = generateSessionToken();
  const tokenHash = hashOpaqueToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    userId,
    tokenHash,
    expiresAt,
    lastReauthAt: new Date(),
    userAgent,
  });

  return { token, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentAuth(): Promise<AuthContext | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  await ensureSchema();
  const db = getDb();
  const tokenHash = hashOpaqueToken(token);
  const now = new Date();

  const rows = await db
    .select({
      user: users,
      session: sessions,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .limit(1);

  if (rows.length === 0) {
    return null;
  }

  const { user, session } = rows[0];
  if (user.accountStatus === "deleted" || user.accountStatus === "suspended") {
    return null;
  }

  return {
    user: sanitizeUser(user),
    session: {
      id: session.id,
      expiresAt: session.expiresAt.toISOString(),
      lastReauthAt: session.lastReauthAt.toISOString(),
      isReauthFresh: isReauthFresh(session.lastReauthAt, now),
    },
  };
}

export function isDemoVerificationEnabled(): boolean {
  return process.env.DEMO_VERIFICATION_MODE !== "false";
}
