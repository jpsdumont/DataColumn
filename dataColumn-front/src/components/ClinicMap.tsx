import { useEffect, useRef, useState } from "react";

import type { Clinic } from "@/lib/clinics.functions";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    __vertebraMapsReady?: () => void;
    google?: any;
  }
}

let loader: Promise<void> | null = null;

function loadMaps(): Promise<void> {
  if (window.google?.maps?.Map) return Promise.resolve();
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    const key = import.meta.env["VITE_GOOGLE_MAPS_BROWSER_KEY"];
    const channel = import.meta.env["VITE_GOOGLE_MAPS_TRACKING_ID"];
    if (!key) return reject(new Error("missing key"));
    window.__vertebraMapsReady = () => resolve();
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&loading=async&callback=__vertebraMapsReady&language=pt-BR&region=BR${channel ? `&channel=${channel}` : ""}`;
    script.async = true;
    script.onerror = () => {
      loader = null;
      reject(new Error("load failed"));
    };
    document.head.appendChild(script);
  });
  return loader;
}

type Props = {
  clinics: Clinic[];
  center: { lat: number; lng: number } | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function ClinicMap({ clinics, center, selectedId, onSelect }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const markers = useRef<Map<string, any>>(new Map());
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadMaps()
      .then(() => {
        if (cancelled || !el.current) return;
        map.current = new window.google.maps.Map(el.current, {
          center: center ?? { lat: -14.235, lng: -51.925 },
          zoom: center ? 12 : 4,
          clickableIcons: false,
          disableDefaultUI: true,
          zoomControl: true,
          styles: [{ featureType: "poi", stylers: [{ visibility: "off" }] }],
        });
        setReady(true);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready || !map.current) return;
    const g = window.google.maps;
    markers.current.forEach((m) => m.setMap(null));
    markers.current.clear();
    const bounds = new g.LatLngBounds();
    clinics.forEach((c) => {
      const marker = new g.Marker({ position: { lat: c.lat, lng: c.lng }, map: map.current, title: c.name });
      marker.addListener("click", () => onSelect(c.id));
      markers.current.set(c.id, marker);
      bounds.extend({ lat: c.lat, lng: c.lng });
    });
    if (center) bounds.extend(center);
    if (clinics.length > 0) map.current.fitBounds(bounds, 48);
    else if (center) {
      map.current.setCenter(center);
      map.current.setZoom(12);
    }
  }, [ready, clinics, center, onSelect]);

  useEffect(() => {
    if (!ready || !selectedId) return;
    const m = markers.current.get(selectedId);
    if (!m) return;
    map.current.panTo(m.getPosition());
    m.setAnimation(window.google.maps.Animation.BOUNCE);
    const t = setTimeout(() => m.setAnimation(null), 1400);
    return () => clearTimeout(t);
  }, [ready, selectedId]);

  return (
    <div className="relative h-full min-h-[360px] w-full overflow-hidden rounded-3xl border border-border bg-muted">
      <div ref={el} className="absolute inset-0" />
      {failed && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">
          Não foi possível carregar o mapa. A lista ao lado continua disponível.
        </div>
      )}
    </div>
  );
}
