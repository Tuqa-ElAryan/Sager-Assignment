import { useMemo, useState } from "react";
import { List, Badge, Input } from "antd";
import useDrones, { isAllowed } from "../store/drones";

export default function Sidebar() {
  // subscribe to store
  const dronesMap  = useDrones((s) => s.drones);
  const selectedId = useDrones((s) => s.selectedId);
  const select     = useDrones((s) => s.select);

  const [q, setQ] = useState("");

  // derive list (stable + sorted)
  const drones = useMemo(() => {
    return Array.from(dronesMap.values()).sort((a, b) => (a.id > b.id ? 1 : -1));
  }, [dronesMap]);

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return drones;
    return drones.filter(
      (d) =>
        String(d.id).toLowerCase().includes(k) ||
        String(d.registration).toLowerCase().includes(k)
    );
  }, [q, drones]);

  return (
    <div style={{ width: 340, borderRight: "1px solid #262626", height: "100vh", display: "flex", flexDirection: "column", background: "#111" }}>
      <div style={{ padding: 12, borderBottom: "1px solid #262626", color: "#ddd" }}>
        <div style={{ fontSize: 12, textTransform: "uppercase", color: "#8a8a8a" }}>Drone Flying</div>
        <div style={{ fontSize: 18, fontWeight: 600 }}>Drones</div>
        <Input
          allowClear
          placeholder="Search by ID or Registration"
          style={{ marginTop: 8 }}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div style={{ flex: 1, overflow: "auto" }}>
      <List
        itemLayout="horizontal"
        dataSource={filtered}
        renderItem={(d) => {
          const allowed = isAllowed(d.registration);
          const isSelected = selectedId === d.id;
          const droneName = allowed ? "DJI Mini 3 Pro" : "DJI Mavic 3 Pro";

          return (
            <List.Item
              onClick={() => select(d.id)}
              style={{
                cursor: "pointer",
                padding: "12px 16px",
                background: isSelected ? "#1c1c1c" : "transparent",
                borderBottom: "1px solid #262626",
              }}
            >
              <List.Item.Meta
                title={
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "flex-start",
                      alignItems: "center",
                      fontWeight: 600,
                      fontSize: 16,
                      color: "#eee",
                    }}
                  >
                    {droneName}
                  </div>
                }
                description={
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr auto", 
                      rowGap: 6,
                      columnGap: 12,
                      alignItems: "center",
                    }}
                  >
                    {/* Row 1: labels */}
                    <span style={{ fontSize: 11, color: "#888" }}>Serial #</span>
                    <span style={{ fontSize: 11, color: "#888" }}>Registration #</span>
                    <span style={{ fontSize: 11, color: "#888" }}></span>

                    {/* Row 2: values */}
                    <span style={{ fontSize: 12, color: "#ddd" }}>{d.serial}</span>
                    <span style={{ fontSize: 12, color: "#ddd" }}>{d.registration}</span>
                    <div
                      style={{
                        width: 14,          
                        height: 14,
                        borderRadius: "50%",
                        backgroundColor: allowed ? "#52c41a" : "#ff4d4f", 
                        marginLeft: "auto",
                      }}
                    />

                    {/* Row 3: labels */}
                    <span style={{ fontSize: 11, color: "#888" }}>Pilot</span>
                    <span style={{ fontSize: 11, color: "#888" }}>Organization</span>
                    <span></span> {/* empty cell for alignment */}

                    {/* Row 4: values */}
                    <span style={{ fontSize: 12, color: "#ddd" }}>{d.pilot}</span>
                    <span style={{ fontSize: 12, color: "#ddd" }}>{d.organization}</span>
                    <span></span>
                  </div>
                }
              />
            </List.Item>
          );
        }}
      />



      </div>
    </div>
  );
}
