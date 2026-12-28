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

export const PUBLISHED_STATUSES = [
  "draft",
  "pending",
  "more_info_required",
  "approved",
  "rejected",
  "suspended",
  "expired",
] as const;
export type PublishedStatus = (typeof PUBLISHED_STATUSES)[number];

export const SELLER_AUTHORITY_TYPES = ["owner", "co_owner", "representative"] as const;
export type SellerAuthorityType = (typeof SELLER_AUTHORITY_TYPES)[number];

export const DOCUMENT_TYPES = [
  "deed",
  "khatian",
  "mutation",
  "khajna",
  "nid",
  "power_of_attorney",
  "other",
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const PROVENANCE_LABELS = [
  "verified",
  "seller-declared",
  "externally sourced",
  "estimated",
  "missing",
] as const;
export type ProvenanceLabel = (typeof PROVENANCE_LABELS)[number];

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

export const sellerProfiles = pgTable(
  "seller_profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    authorityType: text("authority_type")
      .$type<SellerAuthorityType>()
      .default("owner")
      .notNull(),
    nidReference: text("nid_reference"),
    authorityNotes: text("authority_notes"),
    identityStatus: text("identity_status")
      .$type<"Not submitted" | "Pending" | "Reviewed" | "Unable to verify">()
      .default("Not submitted")
      .notNull(),
    authorityStatus: text("authority_status")
      .$type<"Not reviewed" | "Evidence requested" | "Reviewed" | "Rejected">()
      .default("Not reviewed")
      .notNull(),
    reviewerNote: text("reviewer_note"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("seller_profiles_auth_status_idx").on(table.authorityStatus)]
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

export const landListings = pgTable(
  "land_listings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sellerId: uuid("seller_id").references(() => users.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    areaName: text("area_name").notNull(),
    mouza: text("mouza").notNull(),
    khatianRef: text("khatian_ref"),
    dagRef: text("dag_ref"),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    coordinateSource: text("coordinate_source").default("OSM / Seller Pin").notNull(),
    coordinateConfidence: text("coordinate_confidence")
      .$type<"Reviewed" | "Moderate" | "Seller-declared">()
      .default("Reviewed")
      .notNull(),
    plotSize: doublePrecision("plot_size").notNull(),
    plotSizeUnit: text("plot_size_unit").$type<PlotSizeUnit>().notNull(),
    normalizedSizeSqft: doublePrecision("normalized_size_sqft").notNull(),
    askingPriceBdt: bigint("asking_price_bdt", { mode: "number" }).notNull(),
    priceType: text("price_type").default("asking").notNull(),
    landType: text("land_type").$type<LandType>().notNull(),
    roadWidthFt: integer("road_width_ft"),
    distanceToTransitKm: doublePrecision("distance_to_transit_km"),
    description: text("description").notNull(),
    photos: jsonb("photos").$type<string[]>().default([]).notNull(),
    nearbyFeatures: jsonb("nearby_features").$type<string[]>().default([]).notNull(),
    fieldProvenance: jsonb("field_provenance")
      .$type<Record<string, ProvenanceLabel>>()
      .default({})
      .notNull(),
    accountReviewStatus: text("account_review_status").default("Reviewed").notNull(),
    authorityReviewStatus: text("authority_review_status").default("Reviewed").notNull(),
    propertyReviewStatus: text("property_review_status").default("Location checked").notNull(),
    documentReviewStatus: text("document_review_status").default("Preliminary review").notNull(),
    publishedStatus: text("published_status")
      .$type<PublishedStatus>()
      .default("pending")
      .notNull(),
    availabilityStatus: text("availability_status")
      .$type<"active" | "sold" | "inactive">()
      .default("active")
      .notNull(),
    duplicateFlag: boolean("duplicate_flag").default(false).notNull(),
    escalated: boolean("escalated").default(false).notNull(),
    escalationReason: text("escalation_reason"),
    isPilotDemo: boolean("is_pilot_demo").default(false).notNull(),
    reviewerNote: text("reviewer_note"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    lastConfirmedAt: timestamp("last_confirmed_at", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("land_listings_pub_idx").on(table.publishedStatus, table.availabilityStatus),
    index("land_listings_area_idx").on(table.areaName),
  ]
);

export const listingDocuments = pgTable(
  "listing_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => landListings.id, { onDelete: "cascade" }),
    uploaderId: uuid("uploader_id").references(() => users.id, { onDelete: "set null" }),
    documentType: text("document_type").$type<DocumentType>().default("other").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    contentBase64: text("content_base64").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("listing_documents_listing_idx").on(table.listingId)]
);

export const listingStatusHistory = pgTable(
  "listing_status_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => landListings.id, { onDelete: "cascade" }),
    fromStatus: text("from_status").notNull(),
    toStatus: text("to_status").notNull(),
    actorId: uuid("actor_id"),
    actorRole: text("actor_role").notNull(),
    note: text("note").notNull(),
    evidenceRef: text("evidence_ref"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("listing_status_history_listing_idx").on(table.listingId)]
);

export const enquiries = pgTable(
  "enquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => landListings.id, { onDelete: "cascade" }),
    buyerId: uuid("buyer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    message: text("message").notNull(),
    replyMessage: text("reply_message"),
    status: text("status")
      .$type<"sent" | "seen" | "replied" | "closed">()
      .default("sent")
      .notNull(),
    contactReleased: boolean("contact_released").default(false).notNull(),
    seenAt: timestamp("seen_at", { withTimezone: true }),
    repliedAt: timestamp("replied_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("enquiries_listing_idx").on(table.listingId)]
);

export const listingReports = pgTable(
  "listing_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => landListings.id, { onDelete: "cascade" }),
    reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "set null" }),
    reason: text("reason").notNull(),
    status: text("status")
      .$type<"open" | "reviewed" | "dismissed">()
      .default("open")
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("listing_reports_listing_idx").on(table.listingId)]
);

export const sourceRegister = pgTable("source_register", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  owner: text("owner").notNull(),
  url: text("url"),
  whatCollected: text("what_collected").notNull(),
  retrievedAt: text("retrieved_at").notNull(),
  coverage: text("coverage").notNull(),
  crs: text("crs").default("EPSG:4326").notNull(),
  format: text("format").notNull(),
  license: text("license").notNull(),
  accuracyLimits: text("accuracy_limits").notNull(),
  bulkAccessAllowed: boolean("bulk_access_allowed").default(false).notNull(),
  usageInProduct: text("usage_in_product").notNull(),
  refreshOwner: text("refresh_owner").notNull(),
  staleAfterDays: integer("stale_after_days").default(90).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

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
export type SellerProfileRecord = typeof sellerProfiles.$inferSelect;
export type SessionRecord = typeof sessions.$inferSelect;
export type BuyerRequirementRecord = typeof buyerRequirements.$inferSelect;
export type LandListingRecord = typeof landListings.$inferSelect;
export type ListingDocumentRecord = typeof listingDocuments.$inferSelect;
export type ListingStatusHistoryRecord = typeof listingStatusHistory.$inferSelect;
export type EnquiryRecord = typeof enquiries.$inferSelect;
export type ListingReportRecord = typeof listingReports.$inferSelect;
export type SourceRegisterRecord = typeof sourceRegister.$inferSelect;
export type AuditLogRecord = typeof auditLogs.$inferSelect;
