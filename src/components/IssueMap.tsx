import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { HUBLI } from "@/lib/geo";

// Fix default marker icons
delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const colorFor = (sev: string) => sev === "High" ? "#ff4d5e" : sev === "Low" ? "#4ade80" : "#facc15";

const dotIcon = (color: string) =>
  L.divIcon({
    className: "",
    html: `<div style="width:22px;height:22px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.4)"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

export type MapPin = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  severity: string;
  status: string;
  volunteer?: string | null;
};

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => { map.setView([lat, lng], map.getZoom()); }, [lat, lng, map]);
  return null;
}

export function IssueMap({
  pins,
  height = 480,
  center = HUBLI,
  onPick,
  pickedLatLng,
}: {
  pins?: MapPin[];
  height?: number;
  center?: { lat: number; lng: number };
  onPick?: (p: { lat: number; lng: number }) => void;
  pickedLatLng?: { lat: number; lng: number } | null;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return <div style={{ height }} className="rounded-xl bg-muted animate-pulse" />;

  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 glow" style={{ height }}>
      <MapContainer center={[center.lat, center.lng]} zoom={13} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
        <TileLayer
          attribution='&copy; OpenStreetMap, &copy; CARTO'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />
        <Recenter lat={center.lat} lng={center.lng} />
        <ClickHandler onPick={onPick} />
        {pickedLatLng && (
          <Marker position={[pickedLatLng.lat, pickedLatLng.lng]} icon={dotIcon("#22d3ee")}>
            <Popup>Selected location</Popup>
          </Marker>
        )}
        {pins?.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={dotIcon(colorFor(p.severity))}>
            <Popup>
              <div className="space-y-1 min-w-[180px]">
                <div className="font-semibold">{p.title}</div>
                <div className="text-xs opacity-80">Severity: <span style={{ color: colorFor(p.severity) }}>{p.severity}</span></div>
                <div className="text-xs opacity-80">Status: {p.status}</div>
                {p.volunteer && <div className="text-xs opacity-80">Volunteer: {p.volunteer}</div>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

function ClickHandler({ onPick }: { onPick?: (p: { lat: number; lng: number }) => void }) {
  const map = useMap();
  useEffect(() => {
    if (!onPick) return;
    const h = (e: L.LeafletMouseEvent) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    map.on("click", h);
    return () => { map.off("click", h); };
  }, [map, onPick]);
  return null;
}
