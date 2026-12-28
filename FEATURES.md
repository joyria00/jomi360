# Jomi360 — Feature List & Status

Unified feature list for **Jomi360**, aligned with:
- **Jomi360 Product Requirements Document (PRD v1.0, 14 December 2026)**
- **Jomi360 Pillar B — Investor Intelligence & Land Appreciation Prediction**

Jomi360 is built around **one shared verified land inventory** powering two pillars:
- **Pillar A — Verified Land Marketplace (Buying & Selling):** Dalal-free discovery, structured listings, review workflows, and direct buyer–seller enquiries.
- **Pillar B — Investor Intelligence & Land Appreciation Prediction:** Identify potentially undervalued Dhaka-region locations using historical price movements, development signals, risk, and uncertainty—then link directly to matching Pillar A listings inside those areas.

> **Core boundary:** Jomi360 is a discovery and decision-support platform—not a guarantee of profit, a legal title certification, or a broker/escrow service.

Priority legend:
- **P0** — Required for the MVP
- **P1** — Should ship if time allows
- **P2** — Future work / beyond initial MVP

---

## Pillar A — Verified Land Marketplace (Buying & Selling)

### A1. Buyer Requirements (`BUY`) — Built & Live
- [x] **P0 (`BUY-01`):** Save requirements with BDT min/max budget, preferred Dhaka areas, plot size range + explicit unit, land type, and intended use.
- [x] **P0 (`BUY-03`):** Optional preferences for road access, minimum road width, and max distance to transit.
- [x] **P1 (`BUY-02`):** Multiple saved requirements with one marked active.
- [x] **P1 (`BUY-04`):** Opt-in budget tolerance (0–25%), explicitly displayed when applied.

### A2. Marketplace Search & Dhaka Map (`SRC`, `MAP`, `GMAP`) — Built & Live
- [x] **P0 (`SRC-01`, `SRC-03`, `SRC-04`):** Hard-filter-first search (`Approved` + `Active` listings only), match reasons, and local unit normalization (`katha`, `bigha`, `decimal`, `sqft`, `acre`).
- [x] **P0 (`MAP-01`–`04`, `GMAP-01`–`06`):** Interactive Google Maps JavaScript API + Geocoder with automatic Leaflet/OpenStreetMap fallback, split/list/map toggle, and coordinate confidence labels.
- [x] **P0 (`SRC-02`):** Server-side pagination and sorting controls for indexed queries.
- [x] **P0 (`MAP-02`):** Nearby roads and facilities spatial lookup (`/api/listings/[id]/nearby` using Haversine great-circle distance over curated Dhaka pilot OSM POIs, labelled as straight-line distance; PostGIS extension can replace the backing query when enabled).
- [x] **P1 (`GMAP-07`):** Per-page marker loading and clustering (`enableClustering` toggle in `DhakaMap`).

### A3. Seller Onboarding & Land Listings (`SEL`, `LST`) — Built & Live
- [x] **P0 (`LST-01`–`04`):** Structured listing form, asking-price labelling, normalized size storage, Dhaka coordinate bounds check, and map pin-picker.
- [x] **P0 (`SEL-02`):** Seller submission status view.
- [x] **P0 (`SEL-01`):** Full seller identity & authority onboarding (`owner`, `co-owner`, `representative`) with masked NID reference.
- [x] **P0 (`LST-05`):** Private supporting document uploads (`PDF`, `JPG`, `PNG`, max 10 MB) with short-lived HMAC-SHA256 signed URLs (15-min TTL, owner/admin gated, access-logged).
- [x] **P0 (`LST-06`):** Edits to published listings (price, size, location, documents) trigger automatic return to pending review with status history.
- [x] **P1 (`LST-07`):** Likely duplicate listing detection and warning flags.
- [x] **P1 (`LST-08`):** 60-day listing expiry with one-click seller availability renewal.

### A4. Direct Buyer–Seller Enquiries (`ENQ`) — Built & Live
- [x] **P0 (`ENQ-01`):** Buyers can send in-platform enquiries on approved listings.
- [x] **P0 (`ENQ-02`):** Seller & buyer enquiry inbox (`/enquiries` and Seller Portal tab), replies, and full status tracking (`sent`, `seen`, `replied`, `closed`).
- [x] **P1 (`ENQ-03`):** Policy-based/consented release of direct phone or email (`contactReleased`).
- [x] **P1 (`ENQ-04`):** Rate limiting and abuse controls (sliding-window limiter on enquiry creation).

### A5. Verification, Moderation & Admin (`VER`, `ADM`) — Built & Live
- [x] **P0 (`VER-01`):** Strict publication gate (`Approved` + `Active` only in search and Pillar B plot results).
- [x] **P0 (`TRU-04`):** User report/flag endpoint on listings.
- [x] **P0 (`US-12`, `NFR-16`):** Protected `/admin` route with re-auth and immutable audit log.
- [x] **P0 (`VER-02`–`04`, `ADM-01`–`03`):** Interactive reviewer queue (filter by status/age, approve/reject/request-info/suspend/expire/escalate with mandatory note) and `ListingStatusHistory`.
- [x] **P0 (`ADM-04`, `NFR-06`):** Authorized, access-logged private document viewer via signed URLs.

---

## Pillar B — Investor Intelligence & Land Appreciation Prediction

> **Goal:** Identify locations that may have future appreciation potential before it is fully reflected in current prices, explain the evidence and risks transparently, and connect investors straight to matching Pillar A plots inside those locations.

### B1. Option C Area-to-Plot Recommendation Flow (`INV`) — Core Built & Live
- [x] **P0 (`INV-01`–`05`, `INV-07`):** Two-step flow: investor questionnaire + priorities → ranked Dhaka areas (`AreaScore = 0.25A + 0.20R + 0.15F + 0.15P + 0.15E + 0.10I`) → matching `Approved` + `Active` Pillar A plots inside chosen areas, with zero-inventory empty state (`I = 0`) and suitability-only wording.
- [ ] **P0 (`INV-06`):** Persist `RecommendationRun` snapshots (model version, weight version, data snapshot date) in Postgres.
- [ ] **P0 (`Engine 3`):** Detailed plot-level factor breakdown inside selected areas.
- [ ] **P1 (`INV-08`):** Interactive priority/weight sliders with live re-ranking.
- [ ] **P1 (`INV-09`):** Side-by-side comparison of up to 3 plots.

### B2. Multi-Dimension Location Ranking & Investor Dashboard — Planned
- [ ] **4-Dimension Area Ranking:** Score candidate areas across **(1) Appreciation potential**, **(2) Affordability / entry level**, **(3) Development evidence**, and **(4) Risk & uncertainty** — never ranking solely on modelled growth.
- [ ] **Required Dashboard Fields per Area:**
  - Mapped boundary / point (consistent geographic unit: ward, mouza, or grid cell).
  - Historical price trend with source and observation type (asking vs. verified transaction).
  - Estimated price or appreciation **range** over a selected horizon (never a single guaranteed number).
  - Key drivers behind the estimate (transport access, nearby development, built-up expansion).
  - Comparable past locations that showed similar pre-growth conditions.
  - Risk flags (flooding, data gaps, uncertain project timing, market volatility).
  - Data confidence rating (coverage, recency, source reliability, missing-data warnings).
- [ ] **Infrastructure Status Labels:** Separately tag projects as `announced`, `approved`, `funded`, or `completed` with source dates and scenario assumptions.
- [ ] **Initial Study Areas (Candidates):** Savar, Ashulia, Keraniganj, Purbachal/Rupganj, Gazipur, and Narayanganj (plus current Dhaka pilot zones). *Candidate status does not imply undervalued or profitable.*

### B3. Historical Data & Feature Engineering Pipeline — Planned
- [ ] **Stage 1 — Data Collection:** Gather documented historical land-price observations and location indicators (historical prices, infrastructure, urban development/built-up growth, demographics/economics, physical/environmental). Strictly distinguish **asking prices** from **completed sale prices**.
- [ ] **Stage 2 — Cleaning & Feature Engineering:** Handle missing values, standardize units/locations, deduplicate, and compute features (price growth, distance to transport, development intensity, flood exposure).
- [ ] **Stage 3 — Historical Pattern Analysis:** Identify areas that previously appreciated and examine what changed before and during growth; generate comparable area profiles.

### B4. Prediction Modelling, Validation & Monitoring — Planned (Gated by Data Feasibility)
- [ ] **Critical Go/No-Go Gate:** Confirm enough consistent historical price observations at a useful geographic level before committing to ML. If limited, ship an exploratory research prototype labelled clearly as exploratory.
- [ ] **Stage 4 — Modelling (Candidate Methods):**
  - Baseline historical-trend / time-series analysis
  - Tree-based regression (e.g., XGBoost) *only when dataset size & representativeness justify it*
  - Clustering (similar price histories & development profiles)
  - Geospatial / GIS accessibility & spatial pattern analysis
  - Scenario analysis (different infrastructure delivery & market assumptions)
- [ ] **Time-Based & Location-Aware Validation:** Train on earlier years, test on later periods, use geographic holdouts to avoid leakage, and compare against simple baselines. Track **MAE/RMSE**, **directional accuracy**, **ranking quality**, and **forecast-range calibration**.
- [ ] **Stage 6 — Monitoring:** Compare past predictions against later market observations and publish performance/model-update reports.

### B5. Pillar B Phased Roadmap
| Phase | Focus | Key Deliverable |
| --- | --- | --- |
| Phase 1 — Feasibility | Choose study areas; audit price/GIS data; fix target variable & horizon | Data feasibility report & dataset schema |
| Phase 2 — Data Foundation | Collect, clean, geocode, document observations; build GIS features | Versioned research dataset & map layers |
| Phase 3 — Baseline Model | Analyze historical trends; train & validate baseline and candidate models | Evaluation report & first validated predictions |
| Phase 4 — Product Integration | Investor dashboard, map, filters, ranges, explanations, risk display | Working Pillar B module linked to Pillar A plots |
| Phase 5 — Monitoring | Track new observations vs. earlier forecasts | Performance monitoring & update process |

---

## Shared Platform — Auth, Trust, Explainability & Data Governance

### S1. Accounts, Roles & Privacy Profiles (`AUTH`, `NFR-07`) — Built & Live
- [x] **P0 (`AUTH-01`):** Register and log in via email or Bangladesh/E.164 phone number + password.
- [x] **P0 (`AUTH-02`):** Salted password hashing (`bcryptjs`).
- [x] **P0 (`AUTH-03`):** Role-based access control (`buyer_investor`, `seller`, `admin_reviewer`) enforced on API endpoints; self-registration blocks `admin_reviewer`.
- [x] **P0 (`AUTH-04`):** User profile with Buyer/Investor mode switch and contact privacy controls (`private`, `enquiries_only`, `approved_buyers` + per-channel enquiry toggles).
- [x] **P0 (`AUTH-05`):** Expiring HTTP-only sessions and 15-minute re-authentication for protected admin actions.
- [x] **P1 (`AUTH-06`):** Password reset via verified email/phone code (pilot demo code fallback when SMS/SMTP is unconfigured).
- [x] **P1 (`NFR-07`):** Account & data deletion with immutable audit log retention.

### S2. Explainability, Trust, Safety & Provenance (`EXP`, `TRU`, `DAT`) — Platform Complete (Field Data Ongoing)
- [x] **P0 (`EXP-01`–`05`):** Factor breakdowns, source/date stamps, missing data labelled `"Not scored"`, stale indicator badges, investment/uncertainty disclaimer, and 8-point due-diligence checklist on every listing.
- [x] **P0 (`TRU-01`–`03`, `06`, `08`):** Exact layer-and-date review badges (no bare `"Verified"` label), non-brokerage terms, and private data protection.
- [x] **P0 (`TRU-05`, `TRU-07`):** One-click immediate reviewer suspension and escalation workflow for unclear ownership in `/admin`.
- [x] **P0 (`DAT-01`–`08` — Schema & Register):** Full `SourceRegister` table + `/api/admin/sources` management UI and per-field provenance columns (`fieldProvenance`, `khatianRef`, `dagRef`).
- [ ] **Data Collection (`DAT`):** Collect 50–100 genuine Dhaka pilot listings and enable native PostGIS geometry extension (external data/infra task outside application code).

---

## Future Roadmap (P2) & Exclusions
- Saved searches & new-listing alerts (`US-14`)
- Full Bangla UI & localized labels (`US-15`)
- Nationwide Bangladesh expansion beyond initial Dhaka/surrounding study areas
- Automated government land-record API verification
- Seller reputation & fraud detection
- Native Android/iOS apps
- *Out of scope:* Guaranteed returns/appreciation, legal title certification, payments, escrow, deed transfer
