import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import MetroScene3D from "../MetroScene3D";
import Header from "../components/Header";
import { fetchLines, fetchNetworkEvents, fetchNetworkSnapshot } from "../api";
import { fallbackLines, normalizeLinesPayload, normalizeStationId } from "../metroLayout";
import { getDemoTimestamp, minutesToTimestamp, timestampToMinutes, addMinutes } from '../utils.js';
import "./Model3DPage.css"; 

function flattenEvents(payload) {
  const eventsByStation = {};
  (payload?.stations || []).forEach((station) => {
    eventsByStation[normalizeStationId(station.station_id)] = station.events || [];
  });
  return eventsByStation;
}

export default function Model3DPage() {
  const navigate = useNavigate();
  const [snapshots, setSnapshots] = useState([]);
  const [eventsByStation, setEventsByStation] = useState({});
  const [lines, setLines] = useState(null);
  const [selectedStationId, setSelectedStationId] = useState("28_may");

  const [mode, setMode] = useState("live"); 
  const [demoPickedMinutes, setDemoPickedMinutes] = useState(480);
  const [demoElapsedSeconds, setDemoElapsedSeconds] = useState(0);
  const [dataTs, setDataTs] = useState(getDemoTimestamp());

  const normalizedLines = useMemo(() => normalizeLinesPayload(lines || fallbackLines), [lines]);

  const loadNetwork = async (ts) => {
    // nowTs: current real timestamp so backend can compute relative loads
    const nowTs = mode === 'live' ? null : getDemoTimestamp();
    try {
      const [snap, evs] = await Promise.all([
        fetchNetworkSnapshot(ts, nowTs),
        fetchNetworkEvents(ts)
      ]);
      setSnapshots(snap.stations || []);
      setEventsByStation(flattenEvents(evs));
    } catch (err) {
      console.error("Failed to load 3D network data", err);
    }
  };

  useEffect(() => {
    fetchLines().then(setLines);
  }, []);

  useEffect(() => {
    loadNetwork(dataTs);
  }, [dataTs]);

  useEffect(() => {
    if (mode !== 'live') return;
    const id = setInterval(() => setDataTs(getDemoTimestamp()), 60_000);
    return () => clearInterval(id);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'running') return;
    const id = setInterval(() => setDemoElapsedSeconds(s => s + 1), 1000);
    return () => clearInterval(id);
  }, [mode]);

  const demoTotalSeconds = demoPickedMinutes * 60 + demoElapsedSeconds;
  const demoBinMinutes = Math.floor(Math.floor(demoTotalSeconds / 60) / 15) * 15;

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

  return (
    <div className="app statistics-page-3d">
      <Header 
        mode={mode} 
        demoPickedMinutes={demoPickedMinutes}
        demoTotalSeconds={demoTotalSeconds}
        onPickMinutes={setDemoPickedMinutes}
        onEnterSetup={enterSetup}
        onStartDemo={startDemo}
        onExitToLive={exitToLive}
        view="3d"
      />
      <div className="main statistics-main-3d" style={{ height: 'calc(100vh - 60px)', width: '100vw', padding: 0, margin: 0, overflow: 'hidden' }}>
        <MetroScene3D
          timestamp={dataTs}
          lines={normalizedLines}
          snapshots={snapshots}
          eventsByStation={eventsByStation}
          selectedStationId={selectedStationId}
          onSelectStation={setSelectedStationId}
        />
      </div>
    </div>
  );
}

