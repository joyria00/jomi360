"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { clusterMarkers } from "@/lib/spatial";

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
  active?: boolean;
}

interface DhakaMapProps {
  markers: MapMarker[];
  center?: [number, number];
  zoom?: number;
  theme?: "light" | "dark";
  heightClass?: string;
  enableClustering?: boolean;
  onSelectMarker?: (id: string) => void;
  onPickLocation?: (lat: number, lng: number) => void;
}

const DARK_GOOGLE_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#0b1714" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0b1714" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#808681" }] },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#1a2d25" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#263d35" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#07100e" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#142520" }],
  },
];

interface GoogleMapsGlobal {
  maps?: {
    Map: new (el: HTMLElement, opts: Record<string, unknown>) => {
      setCenter: (pos: { lat: number; lng: number }) => void;
      setZoom: (z: number) => void;
      addListener: (event: string, cb: (e: { latLng?: { lat: () => number; lng: () => number } }) => void) => void;
    };
    Marker: new (opts: Record<string, unknown>) => {
      setMap: (map: unknown | null) => void;
      addListener: (event: string, cb: () => void) => void;
    };
    Geocoder: new () => {
      geocode: (
        req: { address: string },
        cb: (
          results: Array<{ geometry: { location: { lat: () => number; lng: () => number } } }> | null,
          status: string
        ) => void
      ) => void;
    };
    SymbolPath?: { CIRCLE: unknown };
  };
}

let googleScriptPromise: Promise<void> | null = null;

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("SSR"));
  const g = (window as unknown as { google?: GoogleMapsGlobal }).google;
  if (g?.maps?.Map) return Promise.resolve();
  if (!googleScriptPromise) {
    googleScriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
        apiKey
      )}&v=weekly`;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        googleScriptPromise = null;
        reject(new Error("Failed to load Google Maps JavaScript API."));
      };
      document.head.appendChild(script);
    });
  }
  return googleScriptPromise;
}

export function DhakaMap({
  markers,
  center = [23.8103, 90.4125],
  zoom = 11,
  theme = "light",
  heightClass = "h-80",
  enableClustering = false,
  onSelectMarker,
  onPickLocation,
}: DhakaMapProps) {
  const renderedMarkers = clusterMarkers(markers, zoom, enableClustering);
  const googleApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const [provider, setProvider] = useState<"google" | "osm">(
    googleApiKey ? "google" : "osm"
  );
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchError, setSearchError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<import("leaflet").Map | null>(null);
  const leafletGroupRef = useRef<import("leaflet").LayerGroup | null>(null);
  const googleMapRef = useRef<InstanceType<NonNullable<GoogleMapsGlobal["maps"]>["Map"]> | null>(
    null
  );
  const googleMarkersRef = useRef<
    Array<InstanceType<NonNullable<GoogleMapsGlobal["maps"]>["Marker"]>>
  >([]);

  // Google Maps JS API path (GMAP-01..GMAP-05)
  useEffect(() => {
    if (provider !== "google" || !googleApiKey || !containerRef.current) return;
    let mounted = true;

    const prevAuthFailure = (window as unknown as { gm_authFailure?: () => void })
      .gm_authFailure;
    (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
      if (mounted) {
        setFallbackReason(
          "Google Maps API key/quota check failed; switched to OpenStreetMap fallback."
        );
        setProvider("osm");
      }
    };

    (async () => {
      try {
        await loadGoogleMapsScript(googleApiKey);
        if (!mounted || !containerRef.current) return;
        const g = (window as unknown as { google?: GoogleMapsGlobal }).google;
        if (!g?.maps?.Map) {
          throw new Error("Google Maps unavailable.");
        }

        if (!googleMapRef.current) {
          const map = new g.maps.Map(containerRef.current, {
            center: { lat: center[0], lng: center[1] },
            zoom,
            styles: theme === "dark" ? DARK_GOOGLE_STYLE : undefined,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
          });
          googleMapRef.current = map;

          if (onPickLocation) {
            map.addListener("click", (e) => {
              if (!e.latLng) return;
              onPickLocation(
                Number(e.latLng.lat().toFixed(6)),
                Number(e.latLng.lng().toFixed(6))
              );
            });
          }
        } else {
          googleMapRef.current.setCenter({ lat: center[0], lng: center[1] });
        }

        for (const existing of googleMarkersRef.current) {
          existing.setMap(null);
        }
        googleMarkersRef.current = [];

        for (const m of renderedMarkers) {
          const isCluster = m.count > 1;
          const marker = new g.maps.Marker({
            position: { lat: m.lat, lng: m.lng },
            map: googleMapRef.current,
            title: m.sublabel ?? m.label,
            label: {
              text: m.label,
              color: m.active || isCluster ? "#0b1714" : "#d4f36a",
              fontSize: "11px",
              fontWeight: "700",
            },
            icon: g.maps.SymbolPath
              ? {
                  path: g.maps.SymbolPath.CIRCLE,
                  scale: isCluster ? 18 : m.active ? 16 : 13,
                  fillColor: isCluster || m.active ? "#d4f36a" : "#0b1714",
                  fillOpacity: 1,
                  strokeColor: isCluster || m.active ? "#0b1714" : "#d4f36a",
                  strokeWeight: 2,
                }
              : undefined,
          });
          if (onSelectMarker && !isCluster) {
            marker.addListener("click", () => onSelectMarker(m.id));
          } else if (isCluster && googleMapRef.current) {
            marker.addListener("click", () => {
              googleMapRef.current?.setCenter({ lat: m.lat, lng: m.lng });
              googleMapRef.current?.setZoom(Math.min(15, zoom + 2));
            });
          }
          googleMarkersRef.current.push(marker);
        }
      } catch {
        if (mounted) {
          setFallbackReason(
            "Google Maps could not load; using OpenStreetMap fallback."
          );
          setProvider("osm");
        }
      }
    })();

    return () => {
      mounted = false;
      (window as unknown as { gm_authFailure?: () => void }).gm_authFailure =
        prevAuthFailure;
    };
  }, [provider, googleApiKey, markers, center, zoom, theme, onSelectMarker, onPickLocation]);

  // Leaflet + OpenStreetMap fallback path (PRD Section 12.6)
  useEffect(() => {
    if (provider !== "osm" || !containerRef.current) return;
    let mounted = true;

    (async () => {
      const L = await import("leaflet");
      if (!mounted || !containerRef.current) return;

      if (!leafletMapRef.current) {
        const map = L.map(containerRef.current, {
          center,
          zoom,
          scrollWheelZoom: true,
          attributionControl: true,
        });

        const tileUrl =
          theme === "dark"
            ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

        L.tileLayer(tileUrl, {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CARTO',
          maxZoom: 19,
        }).addTo(map);

        const group = L.layerGroup().addTo(map);
        leafletMapRef.current = map;
        leafletGroupRef.current = group;

        if (onPickLocation) {
          map.on("click", (e: import("leaflet").LeafletMouseEvent) => {
            onPickLocation(
              Number(e.latlng.lat.toFixed(6)),
              Number(e.latlng.lng.toFixed(6))
            );
          });
        }
      }

      const group = leafletGroupRef.current;
      if (!group) return;
      group.clearLayers();

      for (const m of renderedMarkers) {
        const isCluster = m.count > 1;
        const isActive = Boolean(m.active) || isCluster;
        const icon = L.divIcon({
          className: "jomi-custom-marker",
          html: `<div style="
            background:${isActive ? "#d4f36a" : "#0b1714"};
            color:${isActive ? "#0b1714" : "#d4f36a"};
            border:2px solid ${isActive ? "#0b1714" : "#d4f36a"};
            border-radius:9999px;
            padding:${isCluster ? "5px 11px" : "3px 9px"};
            font-size:11px;
            font-weight:700;
            white-space:nowrap;
            box-shadow:0 4px 12px rgba(11,23,20,0.35);
            transform:translate(-50%,-50%);
            cursor:pointer;
          ">${m.label}</div>`,
          iconSize: [0, 0],
        });

        const marker = L.marker([m.lat, m.lng], { icon });
        if (m.sublabel) {
          marker.bindTooltip(m.sublabel, { direction: "top", offset: [0, -10] });
        }
        if (isCluster && leafletMapRef.current) {
          marker.on("click", () => {
            leafletMapRef.current?.setView([m.lat, m.lng], Math.min(15, zoom + 2));
          });
        } else if (onSelectMarker) {
          marker.on("click", () => onSelectMarker(m.id));
        }
        marker.addTo(group);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [provider, markers, center, zoom, theme, onSelectMarker, onPickLocation]);

  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
      googleMapRef.current = null;
    };
  }, []);

  function handleAddressSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearchError(null);
    if (!searchQuery.trim() || !onPickLocation) return;

    const g = (window as unknown as { google?: GoogleMapsGlobal }).google;
    if (provider === "google" && g?.maps?.Geocoder) {
      const geocoder = new g.maps.Geocoder();
      geocoder.geocode(
        { address: `${searchQuery.trim()}, Dhaka, Bangladesh` },
        (results, status) => {
          if (status === "OK" && results && results[0]) {
            const loc = results[0].geometry.location;
            onPickLocation(
              Number(loc.lat().toFixed(6)),
              Number(loc.lng().toFixed(6))
            );
          } else {
            setSearchError("Address not found. Click the map to place the pin manually.");
          }
        }
      );
    } else {
      setSearchError("Click anywhere on the map to place the pin manually.");
    }
  }

  return (
    <div className="space-y-2">
      {onPickLocation && provider === "google" ? (
        <form onSubmit={handleAddressSearch} className="flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Dhaka sector, road, or mouza (GMAP-03)..."
            className="flex-1 rounded-lg border border-[#d0d4ce] px-3 py-1.5 text-xs bg-white"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-[#0b1714] text-[#d4f36a] text-xs font-bold cursor-pointer"
          >
            Locate
          </button>
        </form>
      ) : null}

      {searchError ? (
        <p className="text-[11px] text-amber-800">{searchError}</p>
      ) : null}

      <div
        className={`relative w-full ${heightClass} rounded-xl overflow-hidden border ${
          theme === "dark" ? "border-[#263d35] bg-[#0b1714]" : "border-[#d0d4ce] bg-[#e8f1e9]"
        }`}
      >
        <div ref={containerRef} className="w-full h-full z-0" />
        <div
          className={`pointer-events-none absolute bottom-2 left-2 z-[400] rounded-md px-2 py-0.5 text-[10px] font-medium ${
            theme === "dark"
              ? "bg-[#0b1714]/90 text-[#e8f1e9] border border-[#263d35]"
              : "bg-white/90 text-[#0b1714] border border-[#d0d4ce]"
          }`}
        >
          {fallbackReason
            ? fallbackReason
            : provider === "google"
              ? onPickLocation
                ? "Google Maps · Click map or search to position pin"
                : "Dhaka Pilot Zone · Google Maps"
              : onPickLocation
                ? "Click anywhere on the Dhaka map to drop or adjust plot pin"
                : "Dhaka Pilot Zone · OpenStreetMap"}
        </div>
      </div>
    </div>
  );
}
