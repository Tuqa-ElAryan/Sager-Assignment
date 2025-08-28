import { useEffect } from "react";
import MapView from "./components/MapView.jsx";
import Sidebar from "./components/Sidebar.jsx";
import BottomCounter from "./components/BottomCounter.jsx";
import Navbar from "./components/Navbar.jsx";
import useDrones from "./store/drones.js";
import "mapbox-gl/dist/mapbox-gl.css";
import { Layout } from "antd";

const { Sider, Content } = Layout;

export default function App() {
  const startMock = useDrones((s) => s.startMock);
  const stopMock  = useDrones((s) => s.stopMock);

  useEffect(() => {
    startMock();
    return () => stopMock();
  }, [startMock, stopMock]);

  return (
    <Layout style={{ height: "100vh", flexDirection: "column" }}>
      {/* Full-width Navbar */}
      <Navbar />

      {/* Main content: Sidebar + Map */}
      <Layout style={{ flex: 1, minHeight: 0 }}>
        <Sider width={340} className="bg-neutral-900 border-r border-neutral-800">
          <Sidebar />
        </Sider>

        <Content style={{ position: "relative", minHeight: 0 }}>
          <MapView />
          <BottomCounter />
        </Content>
      </Layout>
    </Layout>
  );
}
