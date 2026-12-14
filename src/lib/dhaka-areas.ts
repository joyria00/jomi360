export interface DhakaAreaOption {
  id: string;
  name: string;
  zone: string;
  note: string;
  lat: number;
  lng: number;
  indicators: {
    accessibility: number | null;
    facilities: number | null;
    planning: number | null;
    environment: number | null;
    source: string;
    sourceDate: string;
    isStale: boolean;
    missingNote?: string;
  };
}

/**
 * Candidate Dhaka areas & pilot-zone neighbourhoods referenced by the Jomi360 PRD.
 * Indicator values carry explicit source, date, and missing/stale metadata (Section 7 & 9).
 */
export const DHAKA_PILOT_AREAS: DhakaAreaOption[] = [
  {
    id: "uttara-north",
    name: "Uttara (Sectors 10–18)",
    zone: "North Dhaka",
    note: "Planned residential sectors near metro corridor",
    lat: 23.8838,
    lng: 90.3652,
    indicators: {
      accessibility: 88,
      facilities: 84,
      planning: 86,
      environment: 74,
      source: "OSM + RAJUK DAP Pilot Layer",
      sourceDate: "2026-11-15",
      isStale: false,
    },
  },
  {
    id: "bashundhara-ra",
    name: "Bashundhara R/A",
    zone: "North-East Dhaka",
    note: "Blocks A–P with major private amenities",
    lat: 23.8223,
    lng: 90.4446,
    indicators: {
      accessibility: 82,
      facilities: 90,
      planning: 80,
      environment: 72,
      source: "OSM + Pilot Survey",
      sourceDate: "2026-11-15",
      isStale: false,
    },
  },
  {
    id: "aftabnagar",
    name: "Aftabnagar",
    zone: "East-Central Dhaka",
    note: "Adjacent to Rampura/Badda; environmental screening advised",
    lat: 23.7655,
    lng: 90.4408,
    indicators: {
      accessibility: 76,
      facilities: 74,
      planning: 68,
      environment: 52,
      source: "OSM + Flood Screening Layer",
      sourceDate: "2026-10-02",
      isStale: false,
    },
  },
  {
    id: "purbachal",
    name: "Purbachal New Town",
    zone: "North-East Corridor",
    note: "RAJUK planned sectors; verify utility & handover status",
    lat: 23.8548,
    lng: 90.5112,
    indicators: {
      accessibility: 72,
      facilities: 58,
      planning: 91,
      environment: 84,
      source: "RAJUK DAP + OSM",
      sourceDate: "2026-11-01",
      isStale: false,
    },
  },
  {
    id: "jolshiri",
    name: "Jolshiri Abashon",
    zone: "East Dhaka",
    note: "Planned housing project along 300ft corridor",
    lat: 23.8281,
    lng: 90.4915,
    indicators: {
      accessibility: 70,
      facilities: 55,
      planning: null,
      environment: 78,
      source: "OSM + Pilot Survey",
      sourceDate: "2026-09-20",
      isStale: true,
      missingNote: "Planning/DAP layer not yet imported for this boundary.",
    },
  },
  {
    id: "mirpur-dohs-pallabi",
    name: "Mirpur / Pallabi / DOHS",
    zone: "North-West Dhaka",
    note: "Established residential connectivity & transit",
    lat: 23.8266,
    lng: 90.3665,
    indicators: {
      accessibility: 92,
      facilities: 88,
      planning: 76,
      environment: 71,
      source: "OSM + Metro Corridor Layer",
      sourceDate: "2026-11-18",
      isStale: false,
    },
  },
  {
    id: "mohammadpur-bosila",
    name: "Mohammadpur / Bosila",
    zone: "West Dhaka",
    note: "Active residential expansion; check flood-zone elevation",
    lat: 23.7512,
    lng: 90.3442,
    indicators: {
      accessibility: 68,
      facilities: 72,
      planning: 58,
      environment: 44,
      source: "OSM + Flood Screening Layer",
      sourceDate: "2026-08-14",
      isStale: true,
      missingNote: "Elevation data is dated (>90 days); verify site drainage.",
    },
  },
  {
    id: "badda-satarkul",
    name: "Badda / Satarkul",
    zone: "East Dhaka",
    note: "Mixed residential/commercial mouzas",
    lat: 23.7885,
    lng: 90.4435,
    indicators: {
      accessibility: 74,
      facilities: 75,
      planning: 64,
      environment: 58,
      source: "OSM + Pilot Survey",
      sourceDate: "2026-11-10",
      isStale: false,
    },
  },
  {
    id: "dhanmondi-lalmatia",
    name: "Dhanmondi / Lalmatia",
    zone: "Central Dhaka",
    note: "High-value core residential zone",
    lat: 23.7465,
    lng: 90.376,
    indicators: {
      accessibility: 90,
      facilities: 95,
      planning: 82,
      environment: 77,
      source: "OSM + RAJUK DAP",
      sourceDate: "2026-11-12",
      isStale: false,
    },
  },
  {
    id: "keraniganj-jhilmil",
    name: "Keraniganj / Jhilmil",
    zone: "South Dhaka",
    note: "Developing southern corridor; verify DAP zoning",
    lat: 23.6812,
    lng: 90.3885,
    indicators: {
      accessibility: 62,
      facilities: 54,
      planning: null,
      environment: null,
      source: "OSM Pilot Layer",
      sourceDate: "2026-08-01",
      isStale: true,
      missingNote: "Planning and environmental layers not yet available.",
    },
  },
];

export const LAND_TYPE_LABELS: Record<string, string> = {
  residential: "Residential",
  commercial: "Commercial",
  mixed_use: "Mixed Use",
  agricultural: "Agricultural",
  industrial: "Industrial",
};

export const INTENDED_USE_LABELS: Record<string, string> = {
  self_home: "Build Own Home",
  long_term_hold: "Long-Term Hold",
  rental_development: "Rental / Apartment Development",
  commercial_project: "Commercial Project",
  other: "Other",
};
