import useDrones from "../store/drones.js";

export default function BottomCounter() {
  const drones = useDrones((s) => s.drones);
  let n = 0;
  drones.forEach((d) => {
    const reg = String(d.reg || "").toUpperCase();
    if (!reg.startsWith("B")) n++;
  });

  return (
    <div className="absolute bottom-4 right-4 bg-neutral-900/90 border border-neutral-700 rounded-xl px-4 py-2 shadow-lg backdrop-blur">
      <div className="text-sm text-neutral-400">Not allowed</div>
      <div className="text-2xl font-semibold text-red-400">{n}</div>
    </div>
  );
}
