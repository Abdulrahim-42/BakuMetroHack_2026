import { useState, useEffect } from 'react';
import MetroScene from './MetroScene';
import { fetchNetworkSnapshot, fetchNetworkEvents, fetchLines } from './api';
import './styles.css';

function flattenEvents(payload) {
  const eventsByStation = {};
  (payload?.stations || []).forEach((station) => {
    eventsByStation[station.station_id] = station.events || [];
  });
  return eventsByStation;
}

export default function MetroSceneWrapper({ timestamp, displayTimestamp }) {
  const [lines, setLines] = useState(null);
  const [snapshots, setSnapshots] = useState([]);
  const [eventsByStation, setEventsByStation] = useState({});
  const [selectedStationId, setSelectedStationId] = useState("28_may");

  useEffect(() => {
    async function load() {
      try {
        const [snapshotPayload, eventPayload, linesPayload] = await Promise.all([
          fetchNetworkSnapshot(timestamp),
          fetchNetworkEvents(timestamp),
          fetchLines(),
        ]);
        setSnapshots(snapshotPayload.stations || []);
        setEventsByStation(flattenEvents(eventPayload));
        setLines(linesPayload);
      } catch (e) {
        console.error("Failed to load map data", e);
      }
    }
    load();
  }, [timestamp]);

  return (
    <div style={{ position: 'relative', width: '100%', height: 'calc(100vh - 80px)' }}>
      <MetroScene
        timestamp={timestamp}
        displayTimestamp={displayTimestamp}
        lines={lines}
        snapshots={snapshots}
        eventsByStation={eventsByStation}
        selectedStationId={selectedStationId}
        onSelectStation={setSelectedStationId}
      />
    </div>
  );
}
