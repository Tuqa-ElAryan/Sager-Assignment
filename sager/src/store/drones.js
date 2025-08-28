import { create } from "zustand";


const DRONE_COUNT = 60;
const TICK_MS = 800;
const MAX_TRAIL = 400;
const CENTER = { lon: 35.93, lat: 31.95 }; // Amman



export const isAllowed = (registration = "") => {
  const raw = String(registration ?? "");
  const s = raw.toUpperCase();
  const dash = s.indexOf("-");
  const second = dash >= 0 ? s.slice(dash + 1).trim() : s.trim();
  return second.startsWith("B");
};


const makeMockDrones = (n) => {
  const arr = [];
  const pool = ["BA", "BR", "BZ", "CA", "DA"];
  for (let i = 0; i < n; i++) {
    const lon = CENTER.lon + (Math.random() - 0.5) * 0.2;
    const lat = CENTER.lat + (Math.random() - 0.5) * 0.2;
    const second = pool[Math.floor(Math.random() * pool.length)];
    arr.push({
      id: `SG-${String(i).padStart(3, "0")}`,
      registration: `SG-${second}`, 
      serial: `SN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      pilot: "Besher",       
      organization: "Sager Drone",
      lon,
      lat,
      yaw: 100 + Math.random() * 160,
      altitude: 30 + Math.random() * 70,
      path: [[lon, lat]],
      firstSeen: Date.now(),
      lastSeen: Date.now(),
    });
  }
  return arr;
};

const step = (d) => {
  const dLon = (Math.random() - 0.5) * 0.002;
  const dLat = (Math.random() - 0.5) * 0.002;
  const lon = d.lon + dLon;
  const lat = d.lat + dLat;
  const yaw = (d.yaw + (Math.random() - 0.5) * 30 + 360) % 360;
  const altitude = Math.max(10, Math.min(120, d.altitude + (Math.random() - 0.5) * 5));
  return {
    ...d,
    lon,
    lat,
    yaw,
    altitude,
    lastSeen: Date.now(),
    path: [...d.path, [lon, lat]].slice(-MAX_TRAIL),
  };
};


const useDrones = create((set, get) => ({
  drones: new Map(),  
  selectedId: null,
  _timer: null,

  select: (id) => set({ selectedId: id }),


  startMock: () => {
    if (get()._timer) return;
    const map = new Map(makeMockDrones(DRONE_COUNT).map((d) => [d.id, d]));
    set({ drones: map });
    const timer = setInterval(() => {
      const m = new Map(get().drones);
      m.forEach((d, id) => m.set(id, step(d)));
      set({ drones: m });
    }, TICK_MS);
    set({ _timer: timer });
  },

  stopMock: () => {
    const t = get()._timer;
    if (t) clearInterval(t);
    set({ _timer: null });
  },

  // convert to GeoJSON for the map layers
  toGeoJSON: () => {
    const points = [];
    const lines = [];
    get().drones.forEach((d) => {
      points.push({
        type: "Feature",
        id: d.id,
        properties: {
          id: d.id,
          yaw: d.yaw,
          altitude: d.altitude,
          reg: d.registration,
          allowed: isAllowed(d.registration) ? 1 : 0,
          firstSeen: d.firstSeen,
          lastSeen: d.lastSeen,
        },
        geometry: { type: "Point", coordinates: [d.lon, d.lat] },
      });
      if (d.path.length > 1) {
        lines.push({
          type: "Feature",
          id: `line-${d.id}`,
          properties: { id: d.id, allowed: isAllowed(d.registration) ? 1 : 0 },
          geometry: { type: "LineString", coordinates: d.path },
        });
      }
    });
    return {
      points: { type: "FeatureCollection", features: points },
      lines: { type: "FeatureCollection", features: lines },
    };
  },
}));

export default useDrones;
