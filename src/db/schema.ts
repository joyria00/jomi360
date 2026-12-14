import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  bigint,
  integer,
  doublePrecision,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

export const USER_ROLES = ["buyer_investor", "seller", "admin_reviewer"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ACTIVE_MODES = ["buyer", "investor"] as const;
export type ActiveMode = (typeof ACTIVE_MODES)[number];

export const CONTACT_VISIBILITIES = [
  "private",
  "enquiries_only",
  "approved_buyers",
] as const;
export type ContactVisibility = (typeof CONTACT_VISIBILITIES)[number];

export const PLOT_SIZE_UNITS = [
  "katha",
  "bigha",
  "decimal",
  "sqft",
  "acre",
] as const;
export type PlotSizeUnit = (typeof PLOT_SIZE_UNITS)[number];

export const LAND_TYPES = [
  "residential",
  "commercial",
  "mixed_use",
  "agricultural",
  "industrial",
] as const;
export type LandType = (typeof LAND_TYPES)[number];

export const INTENDED_USES = [
  "self_home",
  "long_term_hold",
  "rental_development",
  "commercial_project",
  "other",
] as const;
export type IntendedUse = (typeof INTENDED_USES)[number];

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    email: text("email").unique(),
    phone: text("phone").unique(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    phoneVerified: boolean("phone_verified").default(false).notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").$type<UserRole>().default("buyer_investor").notNull(),
    activeMode: text("active_mode").$type<ActiveMode>().default("buyer").notNull(),
    accountStatus: text("account_status")
      .$type<"active" | "pending_review" | "suspended" | "deleted">()
      .default("active")
      .notNull(),
    contactVisibility: text("contact_visibility")
      .$type<ContactVisibility>()
      .default("enquiries_only")
      .notNull(),
    showPhoneInEnquiries: boolean("show_phone_in_enquiries").default(false).notNull(),
    showEmailInEnquiries: boolean("show_email_in_enquiries").default(false).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("users_role_idx").on(table.role),
    index("users_status_idx").on(table.accountStatus),
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    lastReauthAt: timestamp("last_reauth_at", { withTimezone: true }).defaultNow().notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("sessions_user_id_idx").on(table.userId),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ]
);

export const verificationCodes = pgTable(
  "verification_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: text("purpose")
      .$type<"password_reset" | "verify_email" | "verify_phone">()
      .notNull(),
    channel: text("channel").$type<"email" | "phone">().notNull(),
    destination: text("destination").notNull(),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("verification_codes_user_purpose_idx").on(table.userId, table.purpose)]
);

export const buyerRequirements = pgTable(
  "buyer_requirements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    buyerId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    budgetMinBdt: bigint("budget_min_bdt", { mode: "number" }),
    budgetMaxBdt: bigint("budget_max_bdt", { mode: "number" }).notNull(),
    budgetToleranceEnabled: boolean("budget_tolerance_enabled").default(false).notNull(),
    budgetTolerancePct: integer("budget_tolerance_pct").default(0).notNull(),
    preferredAreas: jsonb("preferred_areas").$type<string[]>().notNull(),
    plotSizeMin: doublePrecision("plot_size_min").notNull(),
    plotSizeMax: doublePrecision("plot_size_max").notNull(),
    plotSizeUnit: text("plot_size_unit").$type<PlotSizeUnit>().notNull(),
    normalizedSizeMinSqft: doublePrecision("normalized_size_min_sqft").notNull(),
    normalizedSizeMaxSqft: doublePrecision("normalized_size_max_sqft").notNull(),
    landType: text("land_type").$type<LandType>().notNull(),
    intendedUse: text("intended_use").$type<IntendedUse>().notNull(),
    roadAccessRequired: boolean("road_access_required").default(false).notNull(),
    minRoadWidthFt: integer("min_road_width_ft"),
    maxDistanceToTransportKm: doublePrecision("max_distance_to_transport_km"),
    notes: text("notes"),
    isActive: boolean("is_active").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("buyer_requirements_buyer_id_idx").on(table.buyerId),
    index("buyer_requirements_active_idx").on(table.buyerId, table.isActive),
  ]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id"),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    changeSummary: text("change_summary").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("audit_logs_created_at_idx").on(table.createdAt),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
  ]
);

export type UserRecord = typeof users.$inferSelect;
export type SessionRecord = typeof sessions.$inferSelect;
export type BuyerRequirementRecord = typeof buyerRequirements.$inferSelect;
export type AuditLogRecord = typeof auditLogs.$inferSelect;
