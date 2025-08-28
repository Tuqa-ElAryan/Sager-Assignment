import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import useDrones from "../store/drones";


const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;
const STYLE = "mapbox://styles/mapbox/dark-v11";
const START = { lon: 35.93, lat: 31.95, zoom: 11 };


mapboxgl.accessToken = TOKEN;

// draw arrow as ImageData (safe for mapbox-gl v3)
function makeArrowImageData(color) {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  g.clearRect(0, 0, size, size);
  g.translate(size / 2, size / 2);
  g.rotate((-90 * Math.PI) / 180);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(size * 0.33, 0);
  g.lineTo(-size * 0.25, -size * 0.22);
  g.lineTo(-size * 0.25, size * 0.22);
  g.closePath();
  g.fill();
  g.fillStyle = "rgba(255,255,255,0.9)";
  g.beginPath();
  g.arc(-size * 0.125, 0, size * 0.045, 0, Math.PI * 2);
  g.fill();
  const { data, width, height } = g.getImageData(0, 0, size, size);
  return { data, width, height };
}

export default function MapView() {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [fatal, setFatal] = useState("");

  // keep latest select() without re-running init effect
  const selectRef = useRef(useDrones.getState().select);
  useEffect(() => useDrones.subscribe((s) => s.select, (fn) => (selectRef.current = fn)), []);

  // read only the selected id to handle fly-to
  const selectedId = useDrones((s) => s.selectedId);

  useEffect(() => {
    if (!TOKEN) {
      setFatal("Missing Mapbox token. Set VITE_MAPBOX_TOKEN and restart.");
      return;
    }

    // init map ONCE
    let unsubStore = null;
    let repaintTimer = null;
    let rafPending = false;

    try {
      mapRef.current = new mapboxgl.Map({
        container: containerRef.current,
        style: STYLE,
        center: [START.lon, START.lat],
        zoom: START.zoom,
        attributionControl: false,
      });
    } catch (e) {
      console.error("Map init error:", e);
      setFatal("Failed to initialize map.");
      return;
    }

    const map = mapRef.current;

    const push = () => {
      if (!map?.getStyle()) return;
      const { points, lines } = useDrones.getState().toGeoJSON();
      const pts = map.getSource("drones-points");
      const lns = map.getSource("drones-lines");
      if (pts) pts.setData(points);
      if (lns) lns.setData(lines);
    };

    const schedulePush = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        push();
      });
    };

    map.on("error", (e) => {
      const err = e?.error || e;
      console.error("[map] error:", err);
      if (String(err?.message || "").includes("Unauthorized")) {
        setFatal("Not Authorized – invalid/restricted Mapbox token.");
      }
    });

    map.on("load", () => {
      // icons
      map.addImage("drone-green", makeArrowImageData("#22c55e"));
      map.addImage("drone-red", makeArrowImageData("#ef4444"));

      // sources
      map.addSource("drones-points", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addSource("drones-lines", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      // trails
      map.addLayer({
        id: "drone-trails",
        type: "line",
        source: "drones-lines",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-width": 2,
          "line-opacity": 0.85,
          "line-color": ["case", ["==", ["get", "allowed"], 1], "#16a34a", "#dc2626"],
        },
      });

      // drone symbols
      map.addLayer({
        id: "drone-points",
        type: "symbol",
        source: "drones-points",
        layout: {
          "icon-image": ["case", ["==", ["get", "allowed"], 1], "drone-green", "drone-red"],
          "icon-allow-overlap": true,
          "icon-rotation-alignment": "map",
          "icon-rotate": ["to-number", ["get", "yaw"]],
          "icon-size": 0.8,
        },
      });

      // hover popup
      const popup = new mapboxgl.Popup({
        closeButton: false,
        closeOnClick: false,
        offset: 12,
      });
      map.on("mousemove", "drone-points", (e) => {
        map.getCanvas().style.cursor = "pointer";
        const f = e.features?.[0];
        if (!f) return;
        const { altitude, firstSeen } = f.properties;
        const pos = f.geometry.coordinates;
        const secs = Math.max(0, ((Date.now() - Number(firstSeen)) / 1000) | 0);
        const h = (secs / 3600) | 0;
        const m = ((secs % 3600) / 60) | 0;
        const s = secs % 60;
        popup
          .setLngLat(pos)
          .setHTML(
            `<div style="font:12px/1.2 Inter,system-ui,sans-serif">
              <div style="font-weight:600;margin-bottom:4px">Flight</div>
              <div>Altitude: ${Number(altitude).toFixed(1)} m</div>
              <div>Time: ${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}</div>
            </div>`
          )
          .addTo(map);
      });
      map.on("mouseleave", "drone-points", () => {
        map.getCanvas().style.cursor = "";
        popup.remove();
      });

      // map click → select in store (highlights in sidebar)
      map.on("click", "drone-points", (e) => {
        const f = e.features?.[0];
        if (!f) return;
        const id = f.properties.id;
        selectRef.current(id);
        map.easeTo({
          center: f.geometry.coordinates,
          zoom: Math.max(map.getZoom(), 13),
          duration: 800,
        });
      });

  
      unsubStore = useDrones.subscribe((s) => s.drones, schedulePush);
      push(); 

      // backup repaint every 1s (covers HMR edge cases)
      repaintTimer = setInterval(push, 1000);

      // fit to drones once data is present
      map.once("idle", () => {
        const { points } = useDrones.getState().toGeoJSON();
        if (points.features.length) {
          const b = new mapboxgl.LngLatBounds();
          points.features.forEach((f) => b.extend(f.geometry.coordinates));
          map.fitBounds(b, { padding: 80, duration: 600, maxZoom: 14 });
        }
      });
    });

    return () => {
      try {
        if (unsubStore) unsubStore();
        if (repaintTimer) clearInterval(repaintTimer);
      } catch {}
      try {
        map.remove();
      } catch {}
    };
  }, []); // <- init once

  // sidebar click → fly to that drone
  useEffect(() => {
    if (!selectedId || !mapRef.current) return;
    const { points } = useDrones.getState().toGeoJSON();
    const f = points.features.find((x) => x.properties.id === selectedId);
    if (f) {
      mapRef.current.easeTo({
        center: f.geometry.coordinates,
        zoom: Math.max(mapRef.current.getZoom(), 13),
        duration: 800,
      });
    }
  }, [selectedId]);

  if (fatal) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="bg-red-900/40 text-red-100 border border-red-700 rounded-lg p-4 max-w-md">
          <div className="font-semibold mb-2">Map error</div>
          <div className="text-sm">{fatal}</div>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} style={{ position: "absolute", inset: 0 }} />;
}
