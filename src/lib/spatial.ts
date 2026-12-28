/**
 * Spatial proximity and clustering utilities (MAP-02, GMAP-07).
 * Uses Haversine great-circle distance on WGS84 (EPSG:4326) coordinates.
 * Derived from OpenStreetMap / Dhaka pilot POI references — never mixed unlabeled with Google data.
 */

export interface DhakaPoi {
  id: string;
  name: string;
  category: "transit" | "hospital" | "education" | "road" | "market" | "park";
  latitude: number;
  longitude: number;
  source: string;
  sourceDate: string;
}

export interface NearbyPoiResult extends DhakaPoi {
  distanceKm: number;
}

export const DHAKA_PILOT_POIS: DhakaPoi[] = [
  {
    id: "poi-uttara-north-metro",
    name: "Uttara North Metro Station",
    category: "transit",
    latitude: 23.8691,
    longitude: 90.3676,
    source: "OSM / Dhaka MRT Line-6",
    sourceDate: "2026-11-15",
  },
  {
    id: "poi-pallabi-metro",
    name: "Pallabi Metro Station",
    category: "transit",
    latitude: 23.8261,
    longitude: 90.3642,
    source: "OSM / Dhaka MRT Line-6",
    sourceDate: "2026-11-15",
  },
  {
    id: "poi-evercare-hospital",
    name: "Evercare Hospital Dhaka",
    category: "hospital",
    latitude: 23.8099,
    longitude: 90.4311,
    source: "OSM / Pilot POI Layer",
    sourceDate: "2026-11-10",
  },
  {
    id: "poi-300ft-expressway",
    name: "Purbachal 300ft Expressway",
    category: "road",
    latitude: 23.8315,
    longitude: 90.4628,
    source: "OSM / RHD Reference",
    sourceDate: "2026-11-01",
  },
  {
    id: "poi-uiu",
    name: "United International University",
    category: "education",
    latitude: 23.7979,
    longitude: 90.4496,
    source: "OSM / Pilot POI Layer",
    sourceDate: "2026-11-10",
  },
  {
    id: "poi-ewu",
    name: "East West University",
    category: "education",
    latitude: 23.7686,
    longitude: 90.4256,
    source: "OSM / Pilot POI Layer",
    sourceDate: "2026-11-10",
  },
  {
    id: "poi-rampura-bridge",
    name: "Rampura Bridge & Hatirjheel Link",
    category: "road",
    latitude: 23.7618,
    longitude: 90.4209,
    source: "OSM / Pilot POI Layer",
    sourceDate: "2026-11-12",
  },
  {
    id: "poi-bosila-bridge",
    name: "Bosila Bridge (West Dhaka)",
    category: "road",
    latitude: 23.7429,
    longitude: 90.3489,
    source: "OSM / Pilot POI Layer",
    sourceDate: "2026-11-08",
  },
  {
    id: "poi-sector-4-lake",
    name: "Purbachal Sector 4 Lake Park",
    category: "park",
    latitude: 23.8511,
    longitude: 90.5067,
    source: "OSM / RAJUK DAP Reference",
    sourceDate: "2026-11-01",
  },
  {
    id: "poi-dhanmondi-lake",
    name: "Dhanmondi Lake & Park",
    category: "park",
    latitude: 23.7462,
    longitude: 90.3765,
    source: "OSM / Pilot POI Layer",
    sourceDate: "2026-11-12",
  },
  {
    id: "poi-mirpur-dohs-gate",
    name: "Mirpur DOHS Main Gate",
    category: "road",
    latitude: 23.8364,
    longitude: 90.3693,
    source: "OSM / Pilot POI Layer",
    sourceDate: "2026-11-15",
  },
  {
    id: "poi-badda-market",
    name: "Pragati Sarani / Badda Hub",
    category: "market",
    latitude: 23.7806,
    longitude: 90.4258,
    source: "OSM / Pilot POI Layer",
    sourceDate: "2026-11-10",
  },
  {
    id: "poi-jolshiri-lake",
    name: "Jolshiri Central Lake",
    category: "park",
    latitude: 23.8298,
    longitude: 90.4952,
    source: "OSM / Pilot POI Layer",
    sourceDate: "2026-10-15",
  },
  {
    id: "poi-uttara-15-park",
    name: "Uttara Sector 15 Central Park",
    category: "park",
    latitude: 23.8825,
    longitude: 90.3612,
    source: "OSM / Pilot POI Layer",
    sourceDate: "2026-11-15",
  },
];

const EARTH_RADIUS_KM = 6371;

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export function findNearbyPois(
  lat: number,
  lng: number,
  options: { maxDistanceKm?: number; limit?: number } = {}
): NearbyPoiResult[] {
  const maxDistanceKm = options.maxDistanceKm ?? 8;
  const limit = options.limit ?? 5;

  return DHAKA_PILOT_POIS.map((poi) => ({
    ...poi,
    distanceKm: haversineDistanceKm(lat, lng, poi.latitude, poi.longitude),
  }))
    .filter((poi) => poi.distanceKm <= maxDistanceKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

export interface ClusterableMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
  active?: boolean;
}

export interface MarkerCluster {
  id: string;
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
  active: boolean;
  count: number;
  memberIds: string[];
}

/**
 * Groups nearby markers into clusters when enabled (GMAP-07).
 * Distance threshold scales smoothly with map zoom level.
 */
export function clusterMarkers(
  markers: ClusterableMarker[],
  zoom: number,
  enabled: boolean
): MarkerCluster[] {
  if (!enabled || zoom >= 14 || markers.length <= 2) {
    return markers.map((m) => ({
      id: m.id,
      lat: m.lat,
      lng: m.lng,
      label: m.label,
      sublabel: m.sublabel,
      active: Boolean(m.active),
      count: 1,
      memberIds: [m.id],
    }));
  }

  // Approximate cluster radius in km depending on zoom
  const radiusKm = zoom <= 10 ? 5 : zoom === 11 ? 3 : zoom === 12 ? 1.8 : 0.9;
  const clusters: MarkerCluster[] = [];

  for (const m of markers) {
    const existing = clusters.find(
      (c) => haversineDistanceKm(c.lat, c.lng, m.lat, m.lng) <= radiusKm
    );
    if (existing) {
      const nextCount = existing.count + 1;
      existing.lat = (existing.lat * existing.count + m.lat) / nextCount;
      existing.lng = (existing.lng * existing.count + m.lng) / nextCount;
      existing.count = nextCount;
      existing.memberIds.push(m.id);
      existing.active = existing.active || Boolean(m.active);
      existing.label = `${nextCount} plots`;
      existing.sublabel = `${nextCount} plots in this cluster (click to focus)`;
    } else {
      clusters.push({
        id: m.id,
        lat: m.lat,
        lng: m.lng,
        label: m.label,
        sublabel: m.sublabel,
        active: Boolean(m.active),
        count: 1,
        memberIds: [m.id],
      });
    }
  }

  return clusters;
}
