import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type AppDb = NeonHttpDatabase<typeof schema>;

let _sql: NeonQueryFunction<false, false> | null = null;
let _db: AppDb | null = null;
let _schemaPromise: Promise<void> | null = null;

function getSqlClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not configured. Connect Neon Postgres in your Vercel project integrations."
    );
  }
  if (!_sql) {
    _sql = neon(url);
  }
  return _sql;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Lazy-initialized Drizzle database instance (safe during Next.js build).
 */
export function getDb(): AppDb {
  if (!_db) {
    _db = drizzle(getSqlClient(), { schema });
  }
  return _db;
}

const SCHEMA_STATEMENTS = [
  `CREATE EXTENSION IF NOT EXISTS pgcrypto;`,
  `CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    email text UNIQUE,
    phone text UNIQUE,
    email_verified boolean NOT NULL DEFAULT false,
    phone_verified boolean NOT NULL DEFAULT false,
    password_hash text NOT NULL,
    role text NOT NULL DEFAULT 'buyer_investor',
    active_mode text NOT NULL DEFAULT 'buyer',
    account_status text NOT NULL DEFAULT 'active',
    contact_visibility text NOT NULL DEFAULT 'enquiries_only',
    show_phone_in_enquiries boolean NOT NULL DEFAULT false,
    show_email_in_enquiries boolean NOT NULL DEFAULT false,
    deleted_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS users_role_idx ON users (role);`,
  `CREATE INDEX IF NOT EXISTS users_status_idx ON users (account_status);`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash text NOT NULL UNIQUE,
    expires_at timestamptz NOT NULL,
    last_reauth_at timestamptz NOT NULL DEFAULT now(),
    user_agent text,
    created_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);`,
  `CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);`,
  `CREATE TABLE IF NOT EXISTS verification_codes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose text NOT NULL,
    channel text NOT NULL,
    destination text NOT NULL,
    code_hash text NOT NULL,
    expires_at timestamptz NOT NULL,
    used_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS verification_codes_user_purpose_idx ON verification_codes (user_id, purpose);`,
  `CREATE TABLE IF NOT EXISTS buyer_requirements (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title text NOT NULL,
    budget_min_bdt bigint,
    budget_max_bdt bigint NOT NULL,
    budget_tolerance_enabled boolean NOT NULL DEFAULT false,
    budget_tolerance_pct integer NOT NULL DEFAULT 0,
    preferred_areas jsonb NOT NULL,
    plot_size_min double precision NOT NULL,
    plot_size_max double precision NOT NULL,
    plot_size_unit text NOT NULL,
    normalized_size_min_sqft double precision NOT NULL,
    normalized_size_max_sqft double precision NOT NULL,
    land_type text NOT NULL,
    intended_use text NOT NULL,
    road_access_required boolean NOT NULL DEFAULT false,
    min_road_width_ft integer,
    max_distance_to_transport_km double precision,
    notes text,
    is_active boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS buyer_requirements_buyer_id_idx ON buyer_requirements (user_id);`,
  `CREATE INDEX IF NOT EXISTS buyer_requirements_active_idx ON buyer_requirements (user_id, is_active);`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id uuid,
    actor_role text NOT NULL,
    action text NOT NULL,
    entity_type text NOT NULL,
    entity_id text NOT NULL,
    change_summary text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs (created_at);`,
  `CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON audit_logs (entity_type, entity_id);`,
];

/**
 * Ensures database schema exists idempotently on cold start so newly provisioned
 * Neon databases work immediately without manual migration steps.
 */
export async function ensureSchema(): Promise<void> {
  if (!_schemaPromise) {
    const sql = getSqlClient();
    _schemaPromise = (async () => {
      for (const stmt of SCHEMA_STATEMENTS) {
        await sql.query(stmt);
      }
    })().catch((err) => {
      _schemaPromise = null;
      throw err;
    });
  }
  return _schemaPromise;
}
