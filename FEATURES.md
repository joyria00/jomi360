# Jomi360 — Feature List & Status

Derived from **Jomi360 Product Requirements Document (PRD v1.0, 14 December 2026)**.

Priority legend:
- **P0** — Required for the MVP
- **P1** — Should ship if time allows
- **P2** — Future work / out of MVP

---

## 1. Accounts, Roles & Privacy Profiles (`AUTH`, `NFR-07`) — Built & Live
- [x] **P0 (`AUTH-01`):** Register and log in via email or Bangladesh/E.164 phone number + password.
- [x] **P0 (`AUTH-02`):** Salted password hashing (`bcryptjs`).
- [x] **P0 (`AUTH-03`):** Role-based access control (`buyer_investor`, `seller`, `admin_reviewer`) enforced on API endpoints; self-registration blocks `admin_reviewer`.
- [x] **P0 (`AUTH-04`):** User profile with Buyer/Investor mode switch and contact privacy controls (`private`, `enquiries_only`, `approved_buyers` + per-channel enquiry toggles).
- [x] **P0 (`AUTH-05`):** Expiring HTTP-only sessions and 15-minute re-authentication for protected admin actions.
- [x] **P1 (`AUTH-06`):** Password reset via verified email/phone code (pilot demo code fallback when SMS/SMTP is unconfigured).
- [x] **P1 (`NFR-07`):** Account & data deletion with immutable audit log retention.

## 2. Buyer Requirements (`BUY`) — Built & Live
- [x] **P0 (`BUY-01`):** Save requirements with BDT min/max budget, preferred Dhaka areas, plot size range + explicit unit, land type, and intended use.
- [x] **P0 (`BUY-03`):** Optional preferences for road access, minimum road width, and max distance to transit.
- [x] **P1 (`BUY-02`):** Multiple saved requirements with one marked active.
- [x] **P1 (`BUY-04`):** Opt-in budget tolerance (0–25%), explicitly displayed when applied.

## 3. Marketplace Search & Dhaka Map (`SRC`, `MAP`, `GMAP`) — Core Built & Live
- [x] **P0 (`SRC-01`, `SRC-03`, `SRC-04`):** Hard-filter-first search (`Approved` + `Active` listings only), match reasons, and local unit normalization (`katha`, `bigha`, `decimal`, `sqft`, `acre`).
- [x] **P0 (`MAP-01`–`04`, `GMAP-01`–`06`):** Interactive Google Maps JavaScript API + Geocoder with automatic Leaflet/OpenStreetMap fallback, split/list/map toggle, and coordinate confidence labels.
- [ ] **P0 (`SRC-02`):** Server-side pagination and sorting controls for indexed queries.
- [ ] **P0 (`MAP-02`):** PostGIS spatial queries for nearby roads and facilities.
- [ ] **P1 (`GMAP-07`):** Per-page marker loading and clustering.

## 4. Intelligent Investment Advisor — Option C (`INV`) — Core Built & Live
- [x] **P0 (`INV-01`–`05`, `INV-07`):** Two-step flow: investor questionnaire + priorities → ranked Dhaka areas (`AreaScore = 0.25A + 0.20R + 0.15F + 0.15P + 0.15E + 0.10I`) → matching `Approved` + `Active` plots inside chosen areas, with zero-inventory empty state (`I = 0`) and suitability-only wording.
- [ ] **P0 (`INV-06`):** Persist `RecommendationRun` snapshots (model version, weight version, data snapshot date) in Postgres.
- [ ] **P0 (`Engine 3`):** Detailed plot-level factor breakdown inside selected areas.
- [ ] **P1 (`INV-08`):** Interactive priority/weight sliders with live re-ranking.
- [ ] **P1 (`INV-09`):** Side-by-side comparison of up to 3 plots.

## 5. Seller Onboarding & Land Listings (`SEL`, `LST`) — Partial
- [x] **P0 (`LST-01`–`04`):** Structured listing form, asking-price labelling, normalized size storage, Dhaka coordinate bounds check, and map pin-picker.
- [x] **P0 (`SEL-02`):** Seller submission status view.
- [ ] **P0 (`SEL-01`):** Full seller identity & authority onboarding (`owner`, `co-owner`, `representative`).
- [ ] **P0 (`LST-05`):** Private supporting document uploads (`PDF`, `JPG`, `PNG`, max 10 MB) with short-lived signed URLs.
- [ ] **P0 (`LST-06`):** Edits to published listings (price, size, location, documents) trigger re-review/flagging.
- [ ] **P1 (`LST-07`):** Likely duplicate listing detection.
- [ ] **P1 (`LST-08`):** 60-day listing expiry with seller availability renewal.

## 6. Verification, Moderation & Admin (`VER`, `ADM`) — Partial
- [x] **P0 (`VER-01`):** Strict publication gate (`Approved` + `Active` only in search/advisor).
- [x] **P0 (`TRU-04`):** User report/flag endpoint on listings.
- [x] **P0 (`US-12`, `NFR-16`):** Protected `/admin` route with re-auth and immutable audit log.
- [ ] **P0 (`VER-02`–`04`, `ADM-01`–`03`):** Interactive reviewer queue (filter by status/age, approve/reject/request-info/suspend/expire with mandatory note) and `ListingStatusHistory`.
- [ ] **P0 (`ADM-04`, `NFR-06`):** Authorized, access-logged private document viewer via signed URLs.

## 7. Direct Buyer–Seller Enquiries (`ENQ`) — Partial
- [x] **P0 (`ENQ-01`):** Buyers can send in-platform enquiries on approved listings.
- [ ] **P0 (`ENQ-02`):** Seller enquiry inbox, replies, and full status tracking (`sent`, `seen`, `replied`, `closed`).
- [ ] **P1 (`ENQ-03`):** Policy-based/consented release of direct phone or email.
- [ ] **P1 (`ENQ-04`):** Rate limiting and abuse controls.

## 8. Explainability, Trust, Safety & Data Governance (`EXP`, `TRU`, `DAT`) — Applied Across Core Screens
- [x] **P0 (`EXP-01`–`05`):** Factor breakdowns, source/date stamps, missing data labelled `"Not scored"`, stale indicator badges, investment disclaimer, and 8-point due-diligence checklist on every listing.
- [x] **P0 (`TRU-01`–`03`, `06`, `08`):** Exact layer-and-date review badges (no bare `"Verified"` label), non-brokerage terms, and private data protection.
- [ ] **P0 (`TRU-05`, `TRU-07`):** One-click immediate reviewer suspension and escalation workflow for unclear ownership.
- [ ] **P0 (`DAT-01`–`08`):** Full `SourceRegister` table, per-field provenance labels, and 50–100 genuine Dhaka pilot listings with PostGIS layers.

---

## Future Roadmap (P2 / Out of MVP)
- Saved searches & new-listing alerts (`US-14`)
- Full Bangla UI & localized labels (`US-15`)
- Dhaka-wide and multi-city expansion
- Automated government land-record API verification
- ML price/demand & historical trend models (once verified transaction data exists)
- Seller reputation & fraud detection
- Native Android/iOS apps
- *Out of scope:* Legal title certification, payments, escrow, deed transfer
