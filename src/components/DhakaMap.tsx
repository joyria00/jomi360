"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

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
  onSelectMarker?: (id: string) => void;
  onPickLocation?: (lat: number, lng: number) => void;
}

export function DhakaMap({
  markers,
  center = [23.8103, 90.4125],
  zoom = 11,
  theme = "light",
  heightClass = "h-80",
  onSelectMarker,
  onPickLocation,
}: DhakaMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerGroupRef = useRef<import("leaflet").LayerGroup | null>(null);

  useEffect(() => {
    let mounted = true;
    if (!containerRef.current) return;

    (async () => {
      const L = await import("leaflet");
      if (!mounted || !containerRef.current) return;

      if (!mapRef.current) {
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
        mapRef.current = map;
        layerGroupRef.current = group;

        if (onPickLocation) {
          map.on("click", (e: import("leaflet").LeafletMouseEvent) => {
            onPickLocation(
              Number(e.latlng.lat.toFixed(6)),
              Number(e.latlng.lng.toFixed(6))
            );
          });
        }
      }

      const map = mapRef.current;
      const group = layerGroupRef.current;
      if (!map || !group) return;

      group.clearLayers();

      for (const m of markers) {
        const isActive = Boolean(m.active);
        const icon = L.divIcon({
          className: "jomi-custom-marker",
          html: `<div style="
            background:${isActive ? "#d4f36a" : "#0b1714"};
            color:${isActive ? "#0b1714" : "#d4f36a"};
            border:2px solid ${isActive ? "#0b1714" : "#d4f36a"};
            border-radius:9999px;
            padding:3px 9px;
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
        if (onSelectMarker) {
          marker.on("click", () => onSelectMarker(m.id));
        }
        marker.addTo(group);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [markers, center, zoom, theme, onSelectMarker, onPickLocation]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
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
        {onPickLocation
          ? "Click anywhere on the Dhaka map to drop or adjust plot pin"
          : "Dhaka Pilot Zone · OpenStreetMap layer"}
      </div>
    </div>
  );
}
