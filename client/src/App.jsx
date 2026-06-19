import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import RouteLayer from "./RouteLayer.jsx";
import ZoomTracker from "./ZoomTracker.jsx";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8787";

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [activities, setActivities] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [zoom, setZoom] = useState(11);

  useEffect(() => {
    fetch(`${API_BASE}/auth/status`)
      .then((r) => r.json())
      .then((d) => setAuthenticated(d.authenticated))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    setLoading(true);
    setError(null);
    fetch(`${API_BASE}/api/activities`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setActivities(d.activities);
        setSelectedTypes(new Set(d.activities.map((a) => a.type)));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [authenticated]);

  const allTypes = useMemo(
    () => [...new Set(activities.map((a) => a.type))].sort(),
    [activities]
  );

  const visibleActivities = useMemo(
    () => activities.filter((a) => selectedTypes.has(a.type)),
    [activities, selectedTypes]
  );

  function toggleType(type) {
    setSelectedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  function selectAllTypes() {
    setSelectedTypes(new Set(allTypes));
  }

  function clearAllTypes() {
    setSelectedTypes(new Set());
  }

  async function refreshFromStrava() {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`${API_BASE}/api/activities?refresh=1`);
      const d = await r.json();
      if (d.error) throw new Error(d.error);
      setActivities(d.activities);
      setSelectedTypes(new Set(d.activities.map((a) => a.type)));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await fetch(`${API_BASE}/auth/logout`, { method: "POST" });
    setAuthenticated(false);
    setActivities([]);
  }

  if (!authenticated) {
    return (
      <div className="login-screen">
        <h1>Personal Heatmap</h1>
        <a href={`${API_BASE}/auth/login`}>
          <button className="btn btn-primary">Connect with Strava</button>
        </a>
      </div>
    );
  }

  const center = visibleActivities[0]?.latlngs?.[0] || [40.7128, -74.006];

  return (
    <div className="app">
      <aside className="sidebar">
        <h1 className="sidebar-title">Personal Heatmap</h1>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span>Activity Types</span>
            <div className="sidebar-section-actions">
              <button className="link-btn" onClick={selectAllTypes}>All</button>
              <button className="link-btn" onClick={clearAllTypes}>None</button>
            </div>
          </div>
          <div className="type-list">
            {allTypes.map((type) => (
              <label key={type} className="type-item">
                <input
                  type="checkbox"
                  checked={selectedTypes.has(type)}
                  onChange={() => toggleType(type)}
                />
                <span>{type}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="sidebar-stats">
          {visibleActivities.length} / {activities.length} activities shown
        </div>

        <div className="sidebar-footer">
          <button className="btn" onClick={refreshFromStrava} disabled={loading}>
            {loading ? "Loading…" : "Refresh from Strava"}
          </button>
          <button className="btn btn-secondary" onClick={logout}>Log out</button>
          {error && <p className="error-text">{error}</p>}
        </div>
      </aside>

      <main className="map-pane">
        <MapContainer
          center={center}
          zoom={11}
          className="map-container"
          preferCanvas
          zoomSnap={0.5}
          zoomDelta={1}
          wheelPxPerZoomLevel={45}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; OpenStreetMap contributors &copy; CARTO'
          />
          <ZoomTracker onZoom={setZoom} />
          <RouteLayer activities={visibleActivities} zoom={zoom} />
        </MapContainer>
      </main>
    </div>
  );
}
