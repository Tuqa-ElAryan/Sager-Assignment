import io from "socket.io-client";
import useDrones from "../store/drones.js";

let socket;

export function connectWS() {
  const URL = import.meta.env.VITE_WS_URL;


  socket = io(URL, {
    withCredentials: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 600,
  });

  let buffer = [];
  let raf = null;
  const flush = () => {
    if (buffer.length) {
      useDrones.getState().upsertMany(buffer);
      buffer = [];
    }
    raf = null;
  };

  socket.on("connect", () => {
    console.log("WS connected", socket.id);

  });

  socket.on("message", (fc) => {
    try {
      if (!fc || fc.type !== "FeatureCollection" || !Array.isArray(fc.features)) return;

      for (const f of fc.features) {
        if (!f || f.type !== "Feature") continue;
        const coords = f.geometry?.coordinates ?? [];
        const lon = Number(coords[0]);
        const lat = Number(coords[1]);
        const p = f.properties ?? {};

        buffer.push({
          id: p.serial ?? p.id ?? p.Name ?? Math.random().toString(36).slice(2),
          lat,
          lon,
          yaw: Number(p.yaw ?? 0),
          altitude: Number(p.altitude ?? 0),
          registration: p.registration ?? "",
          ts: Date.now(),
        });
      }

      if (!raf) raf = requestAnimationFrame(flush);
    } catch (e) {
      console.error("WS message parse error", e);
    }
  });

  socket.on("disconnect", (reason) => {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    console.warn("WS disconnected:", reason);
  });

  socket.on("connect_error", (err) => {
    console.error("WS connect_error:", err?.message || err);
  });
}

export function disconnectWS() {
  if (socket) socket.disconnect();
}
