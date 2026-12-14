export interface DhakaAreaOption {
  id: string;
  name: string;
  zone: string;
  note: string;
}

/**
 * Candidate Dhaka areas & pilot-zone neighbourhoods referenced by the Jomi360 PRD.
 */
export const DHAKA_PILOT_AREAS: DhakaAreaOption[] = [
  {
    id: "uttara-north",
    name: "Uttara (Sectors 10–18)",
    zone: "North Dhaka",
    note: "Planned residential sectors near metro corridor",
  },
  {
    id: "bashundhara-ra",
    name: "Bashundhara R/A",
    zone: "North-East Dhaka",
    note: "Blocks A–P with major private amenities",
  },
  {
    id: "aftabnagar",
    name: "Aftabnagar",
    zone: "East-Central Dhaka",
    note: "Adjacent to Rampura/Badda; environmental screening advised",
  },
  {
    id: "purbachal",
    name: "Purbachal New Town",
    zone: "North-East Corridor",
    note: "RAJUK planned sectors; verify utility & handover status",
  },
  {
    id: "jolshiri",
    name: "Jolshiri Abashon",
    zone: "East Dhaka",
    note: "Planned housing project along 300ft corridor",
  },
  {
    id: "mirpur-dohs-pallabi",
    name: "Mirpur / Pallabi / DOHS",
    zone: "North-West Dhaka",
    note: "Established residential connectivity & transit",
  },
  {
    id: "mohammadpur-bosila",
    name: "Mohammadpur / Bosila",
    zone: "West Dhaka",
    note: "Active residential expansion; check flood-zone elevation",
  },
  {
    id: "badda-satarkul",
    name: "Badda / Satarkul",
    zone: "East Dhaka",
    note: "Mixed residential/commercial mouzas",
  },
  {
    id: "dhanmondi-lalmatia",
    name: "Dhanmondi / Lalmatia",
    zone: "Central Dhaka",
    note: "High-value core residential zone",
  },
  {
    id: "keraniganj-jhilmil",
    name: "Keraniganj / Jhilmil",
    zone: "South Dhaka",
    note: "Developing southern corridor; verify DAP zoning",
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
