import React, { useEffect, useMemo, useState } from "react";
import { Clock, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MetroScene25D from "../MetroScene25D";
import EventsFeed from "../components/EventsFeed";
import OperatorActions from "../components/OperatorActions";
import ScenarioSim from "../components/ScenarioSim";
import TakeAction from "../components/TakeAction";
import ExternalScenario from "../components/ExternalScenario";
import Header from "../components/Header";
import { fetchLines, fetchNetworkEvents, fetchNetworkSnapshot } from "../api";
import { fallbackLines, normalizeLinesPayload, normalizeStationId } from "../metroLayout";
import { getDemoTimestamp, minutesToTimestamp, timestampToMinutes, addMinutes } from '../utils.js';
import "./StatisticsPage.css";

function flattenEvents(payload) {
  const eventsByStation = {};
  (payload?.stations || []).forEach((station) => {
    eventsByStation[normalizeStationId(station.station_id)] = station.events || [];
  });
  return eventsByStation;
}

function normalizeSnapshots(payload) {
  return (payload?.stations || []).map((station) => ({
    ...station,
    station_id: normalizeStationId(station.station_id || station.station),
  }));
}

export default function StatisticsPage() {
  const navigate = useNavigate();

  // --- Live Mode State ---
  const [mode, setMode] = useState('live'); // 'live' | 'setup' | 'running'
  const [demoPickedMinutes, setDemoPickedMinutes] = useState(480);
  const [demoElapsedSeconds, setDemoElapsedSeconds] = useState(0);
  const [dataTs, setDataTs] = useState(getDemoTimestamp);

  // Live mode: advance dataTs every real minute
  useEffect(() => {
    if (mode !== 'live') return;
    const id = setInterval(() => setDataTs(getDemoTimestamp()), 60_000);
    return () => clearInterval(id);
  }, [mode]);

  // Demo running: tick every second
  useEffect(() => {
    if (mode !== 'running') return;
    const id = setInterval(() => setDemoElapsedSeconds(s => s + 1), 1000);
    return () => clearInterval(id);
  }, [mode]);

  // Update dataTs every time we cross a 15-min boundary in demo
  const demoTotalSeconds  = demoPickedMinutes * 60 + demoElapsedSeconds;
  const demoBinMinutes    = Math.floor(Math.floor(demoTotalSeconds / 60) / 15) * 15;
  useEffect(() => {
    if (mode !== 'running') return;
    setDataTs(minutesToTimestamp(demoBinMinutes));
  }, [demoBinMinutes, mode]);

  function enterSetup() {
    setMode('setup');
    setDemoPickedMinutes(timestampToMinutes(getDemoTimestamp()));
  }

  function startDemo() {
    setDemoElapsedSeconds(0);
    setDataTs(minutesToTimestamp(demoPickedMinutes));
    setMode('running');
  }

  function exitToLive() {
    setMode('live');
    setDataTs(getDemoTimestamp());
  }
  // -------------------------------------

  const [lines, setLines] = useState({ lines: fallbackLines });
  const [snapshots, setSnapshots] = useState([]);
  const [eventsByStation, setEventsByStation] = useState({});
  const [selectedStationId, setSelectedStationId] = useState("28_may");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeTab, setActiveTab] = useState("events");

  const normalizedLines = useMemo(() => normalizeLinesPayload(lines), [lines]);

  async function loadNetwork(nextTimestamp) {
    setLoading(true);
    setLoadError("");
    // nowTs: only relevant in demo/archive mode — tells backend what "now" is
    const nowTs = mode === 'live' ? null : getDemoTimestamp();
    try {
      const [snapshotPayload, eventPayload, linesPayload] = await Promise.all([
        fetchNetworkSnapshot(nextTimestamp, nowTs),
        fetchNetworkEvents(nextTimestamp),
        fetchLines(),
      ]);
      setSnapshots(normalizeSnapshots(snapshotPayload));
      setEventsByStation(flattenEvents(eventPayload));
      setLines(normalizeLinesPayload(linesPayload));
    } catch (error) {
      console.error("3D xəritə datası yüklənmədi:", error);
      setLoadError("Backend datası yüklənmədi. Fallback Bakı Metro layout işləyir, real snapshot üçün API-ni yoxlayın.");
      setLines({ lines: fallbackLines });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNetwork(dataTs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataTs]);

  const tabButton = (id, label, colorVar) => (
    <button
      className={`btn btn-sm ${activeTab === id ? "" : "inactive-tab"}`}
      onClick={() => setActiveTab(id)}
      style={activeTab === id ? { flex: 1, background: colorVar } : { flex: 1, background: "transparent", color: "var(--text-muted)" }}
    >
      {label}
    </button>
  );

  return (
    <div className="app">
      <Header
        mode={mode}
        demoPickedMinutes={demoPickedMinutes}
        demoTotalSeconds={demoTotalSeconds}
        onPickMinutes={setDemoPickedMinutes}
        onEnterSetup={enterSetup}
        onStartDemo={startDemo}
        onExitToLive={exitToLive}
        view="2.5d"
        onToggleView={() => navigate('/dashboard')}
      />
      <div className="main statistics-main" style={{ height: 'calc(100vh - 60px)', padding: 0 }}>
        <div className="row-2 statistics-grid">
          <aside className="statistics-sidebar">
            <div className="section statistics-control-card">
              <div className="statistics-headline">
                <span>BAKI METROVERSE</span>
                <strong>Data əsaslı 2.5D xəritə</strong>
                <small>Snapshot, events, lines, timetable və wagon-density dataları vahid Digital Twin üzərində göstərilir.</small>
              </div>

              <div className="time-controls statistics-time-controls">
                <Clock size={16} color="var(--text-muted)" />
                <input 
                  type="datetime-local" 
                  value={dataTs} 
                  onChange={(event) => setDataTs(event.target.value)} 
                  disabled={mode === 'live' || mode === 'running'}
                />
                <button className="btn btn-sm" onClick={() => loadNetwork(dataTs)} disabled={loading}>
                  <RefreshCw size={14} className={loading ? "spin" : ""} />
                  Yenilə
                </button>
              </div>
              {loadError && <div className="statistics-warning">{loadError}</div>}
            </div>

            <div className="section statistics-tabs">
              {tabButton("events", "Hadisələr", "var(--orange)")}
              {tabButton("actions", "Əməliyyat", "var(--green)")}
              {tabButton("take_action", "Tədbir Gör", "var(--orange)")}
              {tabButton("sim", "Simulyator", "var(--blue-light)")}
              {tabButton("ext_sim", "Xarici Ssenari", "var(--red)")}
            </div>

            <div className="statistics-tab-content">
              {activeTab === "events" && <EventsFeed timestamp={dataTs} />}
              {activeTab === "actions" && <OperatorActions timestamp={dataTs} />}
              {activeTab === "take_action" && <TakeAction timestamp={dataTs} />}
              {activeTab === "sim" && <ScenarioSim timestamp={dataTs} />}
              {activeTab === "ext_sim" && <ExternalScenario timestamp={dataTs} />}
            </div>
          </aside>

          <section className="statistics-map-stage">
            <MetroScene25D
              timestamp={dataTs}
              mode={mode}
              lines={normalizedLines}
              snapshots={snapshots}
              eventsByStation={eventsByStation}
              selectedStationId={selectedStationId}
              onSelectStation={setSelectedStationId}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
