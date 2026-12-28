import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { count } from "drizzle-orm";
import * as schema from "./schema";
import { DHAKA_BULK_SEED_LISTINGS } from "./dhaka-bulk-seed";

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
  `CREATE TABLE IF NOT EXISTS seller_profiles (
    user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    authority_type text NOT NULL DEFAULT 'owner',
    nid_reference text,
    authority_notes text,
    identity_status text NOT NULL DEFAULT 'Not submitted',
    authority_status text NOT NULL DEFAULT 'Not reviewed',
    reviewer_note text,
    reviewed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS seller_profiles_auth_status_idx ON seller_profiles (authority_status);`,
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
  `CREATE TABLE IF NOT EXISTS land_listings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id uuid REFERENCES users(id) ON DELETE SET NULL,
    title text NOT NULL,
    area_name text NOT NULL,
    mouza text NOT NULL,
    latitude double precision NOT NULL,
    longitude double precision NOT NULL,
    coordinate_source text NOT NULL DEFAULT 'OSM / Seller Pin',
    coordinate_confidence text NOT NULL DEFAULT 'Reviewed',
    plot_size double precision NOT NULL,
    plot_size_unit text NOT NULL,
    normalized_size_sqft double precision NOT NULL,
    asking_price_bdt bigint NOT NULL,
    price_type text NOT NULL DEFAULT 'asking',
    land_type text NOT NULL,
    road_width_ft integer,
    distance_to_transit_km double precision,
    description text NOT NULL,
    nearby_features jsonb NOT NULL DEFAULT '[]'::jsonb,
    account_review_status text NOT NULL DEFAULT 'Reviewed',
    authority_review_status text NOT NULL DEFAULT 'Reviewed',
    property_review_status text NOT NULL DEFAULT 'Location checked',
    document_review_status text NOT NULL DEFAULT 'Preliminary review',
    published_status text NOT NULL DEFAULT 'pending',
    availability_status text NOT NULL DEFAULT 'active',
    is_pilot_demo boolean NOT NULL DEFAULT false,
    reviewer_note text,
    reviewed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS land_listings_pub_idx ON land_listings (published_status, availability_status);`,
  `CREATE INDEX IF NOT EXISTS land_listings_area_idx ON land_listings (area_name);`,
  `ALTER TABLE land_listings ADD COLUMN IF NOT EXISTS khatian_ref text;`,
  `ALTER TABLE land_listings ADD COLUMN IF NOT EXISTS dag_ref text;`,
  `ALTER TABLE land_listings ADD COLUMN IF NOT EXISTS field_provenance jsonb NOT NULL DEFAULT '{}'::jsonb;`,
  `ALTER TABLE land_listings ADD COLUMN IF NOT EXISTS duplicate_flag boolean NOT NULL DEFAULT false;`,
  `ALTER TABLE land_listings ADD COLUMN IF NOT EXISTS escalated boolean NOT NULL DEFAULT false;`,
  `ALTER TABLE land_listings ADD COLUMN IF NOT EXISTS escalation_reason text;`,
  `ALTER TABLE land_listings ADD COLUMN IF NOT EXISTS last_confirmed_at timestamptz NOT NULL DEFAULT now();`,
  `ALTER TABLE land_listings ADD COLUMN IF NOT EXISTS expires_at timestamptz;`,
  `ALTER TABLE land_listings ADD COLUMN IF NOT EXISTS photos jsonb NOT NULL DEFAULT '[]'::jsonb;`,
  `CREATE TABLE IF NOT EXISTS listing_documents (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id uuid NOT NULL REFERENCES land_listings(id) ON DELETE CASCADE,
    uploader_id uuid REFERENCES users(id) ON DELETE SET NULL,
    document_type text NOT NULL DEFAULT 'other',
    file_name text NOT NULL,
    mime_type text NOT NULL,
    size_bytes integer NOT NULL,
    content_base64 text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS listing_documents_listing_idx ON listing_documents (listing_id);`,
  `CREATE TABLE IF NOT EXISTS listing_status_history (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id uuid NOT NULL REFERENCES land_listings(id) ON DELETE CASCADE,
    from_status text NOT NULL,
    to_status text NOT NULL,
    actor_id uuid,
    actor_role text NOT NULL,
    note text NOT NULL,
    evidence_ref text,
    created_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS listing_status_history_listing_idx ON listing_status_history (listing_id);`,
  `CREATE TABLE IF NOT EXISTS source_register (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL UNIQUE,
    owner text NOT NULL,
    url text,
    what_collected text NOT NULL,
    retrieved_at text NOT NULL,
    coverage text NOT NULL,
    crs text NOT NULL DEFAULT 'EPSG:4326',
    format text NOT NULL,
    license text NOT NULL,
    accuracy_limits text NOT NULL,
    bulk_access_allowed boolean NOT NULL DEFAULT false,
    usage_in_product text NOT NULL,
    refresh_owner text NOT NULL,
    stale_after_days integer NOT NULL DEFAULT 90,
    created_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE TABLE IF NOT EXISTS enquiries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id uuid NOT NULL REFERENCES land_listings(id) ON DELETE CASCADE,
    buyer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message text NOT NULL,
    reply_message text,
    status text NOT NULL DEFAULT 'sent',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS enquiries_listing_idx ON enquiries (listing_id);`,
  `ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS contact_released boolean NOT NULL DEFAULT false;`,
  `ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS seen_at timestamptz;`,
  `ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS replied_at timestamptz;`,
  `CREATE TABLE IF NOT EXISTS listing_reports (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id uuid NOT NULL REFERENCES land_listings(id) ON DELETE CASCADE,
    reporter_id uuid REFERENCES users(id) ON DELETE SET NULL,
    reason text NOT NULL,
    status text NOT NULL DEFAULT 'open',
    created_at timestamptz NOT NULL DEFAULT now()
  );`,
  `CREATE INDEX IF NOT EXISTS listing_reports_listing_idx ON listing_reports (listing_id);`,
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

const PILOT_SEED_LISTINGS = [
  {
    title: "Corner Residential Plot — Uttara Sector 15",
    areaName: "Uttara (Sectors 10–18)",
    mouza: "Dhour / Sector 15",
    latitude: 23.8838,
    longitude: 90.3652,
    coordinateSource: "OSM / Pilot Validation",
    coordinateConfidence: "Reviewed" as const,
    plotSize: 5,
    plotSizeUnit: "katha" as const,
    normalizedSizeSqft: 3600,
    askingPriceBdt: 16500000,
    landType: "residential" as const,
    roadWidthFt: 30,
    distanceToTransitKm: 1.4,
    description:
      "South-facing 5 Katha residential plot on a 30ft paved sector road, 1.4 km from Uttara North Metro Station.",
    nearbyFeatures: ["Uttara North Metro (1.4 km)", "Sector 15 Park (0.4 km)", "30ft Paved Road"],
    accountReviewStatus: "Reviewed",
    authorityReviewStatus: "Reviewed",
    propertyReviewStatus: "Details reviewed",
    documentReviewStatus: "Preliminary review",
    publishedStatus: "approved" as const,
    availabilityStatus: "active" as const,
    isPilotDemo: true,
    reviewerNote: "Pilot sample listing checked for coordinates, size unit, and asking price.",
  },
  {
    title: "Block L Residential Plot — Bashundhara R/A",
    areaName: "Bashundhara R/A",
    mouza: "Joar Sahara / Block L",
    latitude: 23.8223,
    longitude: 90.4446,
    coordinateSource: "OSM / Pilot Validation",
    coordinateConfidence: "Reviewed" as const,
    plotSize: 4,
    plotSizeUnit: "katha" as const,
    normalizedSizeSqft: 2880,
    askingPriceBdt: 21000000,
    landType: "residential" as const,
    roadWidthFt: 25,
    distanceToTransitKm: 2.1,
    description:
      "4 Katha residential plot in Bashundhara Block L with 25ft internal road access and nearby schools & hospital.",
    nearbyFeatures: ["Evercare Hospital (1.8 km)", "300ft Expressway (1.1 km)", "25ft Road"],
    accountReviewStatus: "Reviewed",
    authorityReviewStatus: "Reviewed",
    propertyReviewStatus: "Location checked",
    documentReviewStatus: "Preliminary review",
    publishedStatus: "approved" as const,
    availabilityStatus: "active" as const,
    isPilotDemo: true,
    reviewerNote: "Pilot sample listing verified for location plausibility.",
  },
  {
    title: "Sector F Residential Plot — Aftabnagar",
    areaName: "Aftabnagar",
    mouza: "Meradia / Sector F",
    latitude: 23.7655,
    longitude: 90.4408,
    coordinateSource: "OSM / Pilot Validation",
    coordinateConfidence: "Moderate" as const,
    plotSize: 3.5,
    plotSizeUnit: "katha" as const,
    normalizedSizeSqft: 2520,
    askingPriceBdt: 13800000,
    landType: "residential" as const,
    roadWidthFt: 20,
    distanceToTransitKm: 1.9,
    description:
      "3.5 Katha plot inside Aftabnagar Sector F. Environmental elevation screening recommended due to eastern wetland proximity.",
    nearbyFeatures: ["Rampura Bridge (2.1 km)", "East West University (1.0 km)", "20ft Road"],
    accountReviewStatus: "Reviewed",
    authorityReviewStatus: "Reviewed",
    propertyReviewStatus: "Location checked",
    documentReviewStatus: "Documents submitted",
    publishedStatus: "approved" as const,
    availabilityStatus: "active" as const,
    isPilotDemo: true,
    reviewerNote: "Approved for pilot discovery; buyer must check flood-zone elevation.",
  },
  {
    title: "RAJUK Sector 4 Plot — Purbachal New Town",
    areaName: "Purbachal New Town",
    mouza: "Rupganj / Sector 4",
    latitude: 23.8548,
    longitude: 90.5112,
    coordinateSource: "OSM / Pilot Validation",
    coordinateConfidence: "Reviewed" as const,
    plotSize: 5,
    plotSizeUnit: "katha" as const,
    normalizedSizeSqft: 3600,
    askingPriceBdt: 14500000,
    landType: "residential" as const,
    roadWidthFt: 40,
    distanceToTransitKm: 3.5,
    description:
      "5 Katha RAJUK planned plot in Purbachal Sector 4 along 40ft road; verify utility connection timeline before purchase.",
    nearbyFeatures: ["300ft Purbachal Highway (0.9 km)", "Sector 4 Lake (0.5 km)", "40ft Road"],
    accountReviewStatus: "Reviewed",
    authorityReviewStatus: "Reviewed",
    propertyReviewStatus: "Details reviewed",
    documentReviewStatus: "Preliminary review",
    publishedStatus: "approved" as const,
    availabilityStatus: "active" as const,
    isPilotDemo: true,
    reviewerNote: "Pilot sample listing; coordinates checked against Sector 4 layout.",
  },
  {
    title: "Mixed-Use Frontage Plot — Mirpur / Pallabi",
    areaName: "Mirpur / Pallabi / DOHS",
    mouza: "Pallabi",
    latitude: 23.8266,
    longitude: 90.3665,
    coordinateSource: "OSM / Pilot Validation",
    coordinateConfidence: "Reviewed" as const,
    plotSize: 4.5,
    plotSizeUnit: "katha" as const,
    normalizedSizeSqft: 3240,
    askingPriceBdt: 24500000,
    landType: "mixed_use" as const,
    roadWidthFt: 30,
    distanceToTransitKm: 0.7,
    description:
      "4.5 Katha mixed-use plot 700m from Pallabi Metro Station, suitable for residential-commercial apartment development.",
    nearbyFeatures: ["Pallabi Metro Station (0.7 km)", "Mirpur DOHS Gate (1.2 km)", "30ft Road"],
    accountReviewStatus: "Reviewed",
    authorityReviewStatus: "Reviewed",
    propertyReviewStatus: "Details reviewed",
    documentReviewStatus: "Preliminary review",
    publishedStatus: "approved" as const,
    availabilityStatus: "active" as const,
    isPilotDemo: true,
    reviewerNote: "Verified metro proximity and road width.",
  },
  {
    title: "Residential Development Plot — Mohammadpur / Bosila",
    areaName: "Mohammadpur / Bosila",
    mouza: "Bosila",
    latitude: 23.7512,
    longitude: 90.3442,
    coordinateSource: "Seller Pin",
    coordinateConfidence: "Moderate" as const,
    plotSize: 6,
    plotSizeUnit: "decimal" as const,
    normalizedSizeSqft: 2613.6,
    askingPriceBdt: 9200000,
    landType: "residential" as const,
    roadWidthFt: 16,
    distanceToTransitKm: 2.8,
    description:
      "6 Decimal residential plot in Bosila housing area on 16ft road. Confirm DAP flood-flow zone status with RAJUK.",
    nearbyFeatures: ["Bosila Bridge (1.1 km)", "16ft Paved Road", "Local Market (0.6 km)"],
    accountReviewStatus: "Reviewed",
    authorityReviewStatus: "Reviewed",
    propertyReviewStatus: "Location checked",
    documentReviewStatus: "Documents submitted",
    publishedStatus: "approved" as const,
    availabilityStatus: "active" as const,
    isPilotDemo: true,
    reviewerNote: "Moderate coordinate confidence; environmental check flagged.",
  },
  {
    title: "Commercial Highway Plot — Badda / Satarkul",
    areaName: "Badda / Satarkul",
    mouza: "Satarkul",
    latitude: 23.7885,
    longitude: 90.4435,
    coordinateSource: "OSM / Pilot Validation",
    coordinateConfidence: "Reviewed" as const,
    plotSize: 8,
    plotSizeUnit: "katha" as const,
    normalizedSizeSqft: 5760,
    askingPriceBdt: 34000000,
    landType: "commercial" as const,
    roadWidthFt: 40,
    distanceToTransitKm: 1.6,
    description:
      "8 Katha commercial-ready plot on 40ft Satarkul link road connecting to Pragati Sarani.",
    nearbyFeatures: ["Pragati Sarani (1.6 km)", "United International Univ (1.3 km)", "40ft Road"],
    accountReviewStatus: "Reviewed",
    authorityReviewStatus: "Reviewed",
    propertyReviewStatus: "Details reviewed",
    documentReviewStatus: "Preliminary review",
    publishedStatus: "approved" as const,
    availabilityStatus: "active" as const,
    isPilotDemo: true,
    reviewerNote: "Approved for pilot search.",
  },
  {
    title: "Sector 8 Residential Plot — Jolshiri Abashon",
    areaName: "Jolshiri Abashon",
    mouza: "Rupganj / Jolshiri",
    latitude: 23.8281,
    longitude: 90.4915,
    coordinateSource: "OSM / Pilot Validation",
    coordinateConfidence: "Reviewed" as const,
    plotSize: 5,
    plotSizeUnit: "katha" as const,
    normalizedSizeSqft: 3600,
    askingPriceBdt: 17500000,
    landType: "residential" as const,
    roadWidthFt: 30,
    distanceToTransitKm: 3.2,
    description:
      "5 Katha residential plot in Jolshiri Abashon Sector 8 with planned internal roads and drainage.",
    nearbyFeatures: ["300ft Road (2.4 km)", "Jolshiri Central Lake (0.8 km)", "30ft Road"],
    accountReviewStatus: "Reviewed",
    authorityReviewStatus: "Reviewed",
    propertyReviewStatus: "Details reviewed",
    documentReviewStatus: "Preliminary review",
    publishedStatus: "approved" as const,
    availabilityStatus: "active" as const,
    isPilotDemo: true,
    reviewerNote: "Pilot sample listing.",
  },
];

/**
 * Ensures database schema exists idempotently on cold start and seeds
 * initial Dhaka pilot listings if the table is empty.
 */
export async function ensureSchema(): Promise<void> {
  if (!_schemaPromise) {
    const sql = getSqlClient();
    _schemaPromise = (async () => {
      for (const stmt of SCHEMA_STATEMENTS) {
        await sql.query(stmt);
      }
      const db = drizzle(sql, { schema });
      const existingRows = await db
        .select({ title: schema.landListings.title })
        .from(schema.landListings);
      const existingTitles = new Set(existingRows.map((r) => r.title));
      const toInsert = [
        ...(existingRows.length === 0 ? PILOT_SEED_LISTINGS : []),
        ...DHAKA_BULK_SEED_LISTINGS,
      ].filter((row) => !existingTitles.has(row.title));
      if (toInsert.length > 0) {
        await db.insert(schema.landListings).values(toInsert);
      }
      const [{ value: srcCount }] = await db
        .select({ value: count() })
        .from(schema.sourceRegister);
      if (srcCount === 0) {
        await db.insert(schema.sourceRegister).values([
          {
            name: "OpenStreetMap Roads & POIs",
            owner: "OpenStreetMap Contributors",
            url: "https://www.openstreetmap.org",
            whatCollected: "Major roads, MRT stations, hospitals, universities, parks",
            retrievedAt: "2026-11-15",
            coverage: "Dhaka Pilot Zone",
            crs: "EPSG:4326",
            format: "GeoJSON / Overpass",
            license: "ODbL 1.0 (attribution required)",
            accuracyLimits: "Crowd-sourced; straight-line distance is not travel time",
            bulkAccessAllowed: true,
            usageInProduct: "Nearby facilities (MAP-02) & accessibility context",
            refreshOwner: "Saika",
            staleAfterDays: 90,
          },
          {
            name: "RAJUK Detailed Area Plan (DAP)",
            owner: "Capital Development Authority (RAJUK)",
            url: "https://www.rajuk.gov.bd",
            whatCollected: "Zoning & land-use reference boundaries",
            retrievedAt: "2026-11-01",
            coverage: "Selected Dhaka pilot sectors",
            crs: "EPSG:4326",
            format: "PDF / GIS reference",
            license: "Official public reference; verify reuse terms",
            accuracyLimits: "Plan-level zoning, not parcel-level title boundaries",
            bulkAccessAllowed: false,
            usageInProduct: "Planning & development suitability context",
            refreshOwner: "Saika",
            staleAfterDays: 180,
          },
          {
            name: "Seller-Submitted Pilot Listings",
            owner: "Jomi360 Pilot Contributors",
            url: null,
            whatCollected: "Asking prices, plot sizes, land types, seller pins",
            retrievedAt: "2026-12-14",
            coverage: "Dhaka Pilot Zone",
            crs: "EPSG:4326",
            format: "Structured PostgreSQL rows",
            license: "User-submitted with platform consent",
            accuracyLimits: "Asking prices only; never labelled market value",
            bulkAccessAllowed: false,
            usageInProduct: "Marketplace inventory & affordability samples",
            refreshOwner: "Joyria",
            staleAfterDays: 60,
          },
        ]).onConflictDoNothing();
      }
    })().catch((err) => {
      _schemaPromise = null;
      throw err;
    });
  }
  return _schemaPromise;
}
