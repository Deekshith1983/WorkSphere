import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Search } from "lucide-react";

import { Modal } from "../../../components/feedback/Modal";
import { TextInput } from "../../../components/forms/FormControls";
import { Button } from "../../../components/ui/Button";
import styles from "./MapPickerModal.module.css";

// Default map center: Bengaluru (Indiranagar area)
const DEFAULT_LAT = 12.9784;
const DEFAULT_LNG = 77.6408;

export interface MapPickerValue {
  latitude: number;
  longitude: number;
  radius_m: number;
}

export interface MapPickerModalProps {
  open: boolean;
  initialValue?: Partial<MapPickerValue>;
  onClose: () => void;
  onSelect: (value: MapPickerValue) => void;
}

export function MapPickerModal({
  open,
  initialValue,
  onClose,
  onSelect,
}: MapPickerModalProps) {
  if (!open) return null;

  return (
    <MapPickerInner
      key={`${initialValue?.latitude ?? DEFAULT_LAT}-${initialValue?.longitude ?? DEFAULT_LNG}-${initialValue?.radius_m ?? 250}`}
      initialValue={initialValue}
      onClose={onClose}
      onSelect={onSelect}
    />
  );
}

function MapPickerInner({
  initialValue,
  onClose,
  onSelect,
}: Omit<MapPickerModalProps, "open">) {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  const [lat, setLat] = useState(initialValue?.latitude ?? DEFAULT_LAT);
  const [lng, setLng] = useState(initialValue?.longitude ?? DEFAULT_LNG);
  const [radius, setRadius] = useState(initialValue?.radius_m ?? 250);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Initialize Leaflet map once mounted
  useEffect(() => {
    if (!mapElRef.current) return;

    const startLat = initialValue?.latitude ?? DEFAULT_LAT;
    const startLng = initialValue?.longitude ?? DEFAULT_LNG;
    const startRadius = initialValue?.radius_m ?? 250;

    const map = L.map(mapElRef.current, {
      center: [startLat, startLng],
      zoom: 15,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    const circle = L.circle([startLat, startLng], {
      radius: startRadius,
      color: "#18A999",
      fillColor: "#18A999",
      fillOpacity: 0.18,
      weight: 2,
    }).addTo(map);

    const marker = L.circleMarker([startLat, startLng], {
      radius: 8,
      color: "#FFFFFF",
      weight: 2,
      fillColor: "#172B4D",
      fillOpacity: 1,
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLng = Number(e.latlng.lng.toFixed(6));
      setLat(nextLat);
      setLng(nextLng);
    });

    mapRef.current = map;
    markerRef.current = marker;
    circleRef.current = circle;

    // Ensure tiles render cleanly inside modal
    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update pin & radius circle when coords/radius change
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    const circle = circleRef.current;
    if (!map || !marker || !circle) return;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const safeRadius = Number.isFinite(radius) && radius >= 10 ? radius : 10;
    marker.setLatLng([lat, lng]);
    circle.setLatLng([lat, lng]);
    circle.setRadius(safeRadius);
  }, [lat, lng, radius]);

  const handleSearchPlace = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`,
        { headers: { Accept: "application/json" } }
      );
      const data = (await res.json()) as Array<{ lat: string; lon: string }>;
      if (!data.length) {
        setSearchError("No location found for that search.");
        return;
      }
      const nextLat = Number(Number(data[0].lat).toFixed(6));
      const nextLng = Number(Number(data[0].lon).toFixed(6));
      setLat(nextLat);
      setLng(nextLng);
      mapRef.current?.setView([nextLat, nextLng], 15);
    } catch {
      setSearchError("Search unavailable. Click directly on the map instead.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Select Task Location"
      description="Click on the map to place the pin and adjust the allowed attendance radius."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            leftIcon={<MapPin size={15} />}
            onClick={() => {
              onSelect({
                latitude: Number(lat.toFixed(6)),
                longitude: Number(lng.toFixed(6)),
                radius_m: Math.max(10, Math.min(10000, Math.round(radius))),
              });
              onClose();
            }}
          >
            Use This Location
          </Button>
        </>
      }
    >
      <div className={styles.searchRow}>
        <div style={{ flex: 1 }}>
          <TextInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleSearchPlace();
              }
            }}
            placeholder="Search a place (e.g. Indiranagar Metro, Bengaluru)..."
            aria-label="Search location"
            error={searchError ?? undefined}
          />
        </div>
        <Button
          variant="outline"
          loading={searching}
          leftIcon={<Search size={15} />}
          onClick={() => void handleSearchPlace()}
        >
          Find
        </Button>
      </div>

      <div ref={mapElRef} className={styles.mapContainer} />

      <div className={styles.controlsGrid}>
        <TextInput
          label="Latitude"
          type="number"
          step="0.000001"
          value={lat}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) setLat(v);
          }}
        />
        <TextInput
          label="Longitude"
          type="number"
          step="0.000001"
          value={lng}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) setLng(v);
          }}
        />
        <TextInput
          label="Radius (meters)"
          type="number"
          min={10}
          max={10000}
          value={radius}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) setRadius(v);
          }}
        />
      </div>

      <p className={styles.hint}>
        Employees must be within this teal circle to check in/out and update
        this task.
      </p>
    </Modal>
  );
}
