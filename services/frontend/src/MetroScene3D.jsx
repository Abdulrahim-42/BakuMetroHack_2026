import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { normalizeStationId, stationLabels } from "./metroLayout";
import "./MetroScene3D.css";

/* ==========================================================================
   Bakı MetroVerse — FULL FIXED 3D Metro Scene
   Fix:
   - THREE.MathUtils.lerpAngle silindi, custom lerpAngle yazıldı
   - Xətlər neon və aydın edildi
   - Qatarlar kliklənən edildi
   - Qatar nömrəsi/info kartı əlavə edildi
   - Render crash-ların qarşısı alındı
   ========================================================================== */

const SVG_WIDTH = 1450;
const SVG_HEIGHT = 850;

const WORLD_SCALE = 72;
const MAP_Y = 0;
const LINE_Y = 0.08;
const STATION_Y = 0.28;
const TRAIN_Y = 0.58;

const coords = {
  // Qırmızı xətt
  icherisheher: [350, 680],
  sahil: [440, 590],
  "28_may": [530, 500],
  genclik: [620, 410],
  neriman_nerimanov: [710, 320],
  ulduz: [800, 230],
  koroglu: [880, 230],
  qara_qarayev: [960, 310],
  neftciler: [1020, 370],
  xalqlar_dostlugu: [1080, 430],
  ehmedli: [1140, 490],
  hezi_aslanov: [1200, 550],

  // Yaşıl xətt
  dernegul: [640, 150],
  azadliq_prospekti: [480, 150],
  nesimi: [340, 150],
  memar_ecemi: [280, 250],
  "20_yanvar": [280, 340],
  insaatcilar: [280, 430],
  elmler_akademiyasi: [280, 520],
  nizami: [470, 540],

  // Transfer / Şatl
  cefer_cabbarli: [600, 570],
  xetai: [760, 570],

  // Bənövşəyi xətt
  xocesen: [150, 120],
  avtovagzal: [215, 185],
  "8_noyabr": [350, 320],

  // Bakmil
  bakmil: [780, 390],
};

const lineStationOrders = {
  red: [
    "icherisheher",
    "sahil",
    "28_may",
    "genclik",
    "neriman_nerimanov",
    "ulduz",
    "koroglu",
    "qara_qarayev",
    "neftciler",
    "xalqlar_dostlugu",
    "ehmedli",
    "hezi_aslanov",
  ],
  green: [
    "dernegul",
    "azadliq_prospekti",
    "nesimi",
    "memar_ecemi",
    "20_yanvar",
    "insaatcilar",
    "elmler_akademiyasi",
    "nizami",
    "28_may",
  ],
  purple: ["xocesen", "avtovagzal", "memar_ecemi", "8_noyabr"],
  branch_bakmil: ["neriman_nerimanov", "bakmil"],
  shuttle: ["cefer_cabbarli", "xetai"],
};

const lineColors = {
  red: "#ff453a",
  green: "#32d74b",
  purple: "#bf5af2",
  shuttle: "#30d158",
  branch_bakmil: "#a7f542",
};

const lineNames = {
  red: "Qırmızı Xətt",
  green: "Yaşıl Xətt",
  purple: "Bənövşəyi Xətt",
  shuttle: "Cəfər Cabbarlı — Xətai",
  branch_bakmil: "Bakmil Qolu",
};

const transferStations = ["28_may", "memar_ecemi", "cefer_cabbarli"];

const labelConfig = {
  icherisheher: { dx: -126, dy: 17 },
  sahil: { dx: -95, dy: -35 },
  "28_may": { dx: 28, dy: -45 },
  genclik: { dx: 30, dy: -43 },
  neriman_nerimanov: { dx: 25, dy: -46 },
  ulduz: { dx: -40, dy: -45 },
  koroglu: { dx: 26, dy: -43 },
  qara_qarayev: { dx: 30, dy: -20 },
  neftciler: { dx: 32, dy: 0 },
  xalqlar_dostlugu: { dx: 28, dy: 19 },
  ehmedli: { dx: 30, dy: 26 },
  hezi_aslanov: { dx: 30, dy: 33 },

  dernegul: { dx: 0, dy: -42 },
  azadliq_prospekti: { dx: 0, dy: -42 },
  nesimi: { dx: 0, dy: -42 },
  memar_ecemi: { dx: -132, dy: -10 },
  "20_yanvar": { dx: -123, dy: -5 },
  insaatcilar: { dx: -126, dy: 2 },
  elmler_akademiyasi: { dx: -170, dy: 10 },
  nizami: { dx: 30, dy: 35 },

  cefer_cabbarli: { dx: -58, dy: 41 },
  xetai: { dx: 22, dy: 38 },

  xocesen: { dx: 20, dy: -38 },
  avtovagzal: { dx: 24, dy: -35 },
  "8_noyabr": { dx: 25, dy: -36 },

  bakmil: { dx: 28, dy: 37 },
};

const ui = {
  cyan: "#43e7ff",
};

const trainsConfig = [
  {
    id: "Q-RED-01",
    label: "Qatar 01",
    line: "red",
    offset: 0.0,
    speed: 0.026,
    type: "Əsas xətt",
  },
  {
    id: "Q-RED-02",
    label: "Qatar 02",
    line: "red",
    offset: 0.5,
    speed: 0.026,
    type: "Əsas xətt",
  },
  {
    id: "Q-GRN-01",
    label: "Qatar 03",
    line: "green",
    offset: 0.14,
    speed: 0.024,
    type: "Əsas xətt",
  },
  {
    id: "Q-GRN-02",
    label: "Qatar 04",
    line: "green",
    offset: 0.64,
    speed: 0.024,
    type: "Əsas xətt",
  },
  {
    id: "Q-PRP-01",
    label: "Qatar 05",
    line: "purple",
    offset: 0.12,
    speed: 0.022,
    type: "Bənövşəyi xətt",
  },
  {
    id: "Q-PRP-02",
    label: "Qatar 06",
    line: "purple",
    offset: 0.62,
    speed: 0.022,
    type: "Bənövşəyi xətt",
  },
  {
    id: "Q-XETAI-01",
    label: "Şatl 01",
    line: "shuttle",
    offset: 0.0,
    speed: 0.052,
    type: "Şatl qatar",
  },
  {
    id: "Q-BAKMIL-01",
    label: "Bakmil 01",
    line: "branch_bakmil",
    offset: 0.35,
    speed: 0.036,
    type: "Qol xətti",
  },
];

function getStationLabel(id) {
  return stationLabels?.[id] || id.replaceAll("_", " ");
}

function formatHudTime(mode, timestamp, liveTime) {
  if (mode === "live") {
    return `${liveTime.toLocaleTimeString("en-GB")} | Canlı Monitorinq`;
  }

  return `${timestamp || "—"} | Arxiv Snapshot`;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function svgToWorld([x, y], height = 0) {
  return new THREE.Vector3(
    (x - SVG_WIDTH / 2) / WORLD_SCALE,
    height,
    (y - SVG_HEIGHT / 2) / WORLD_SCALE
  );
}

function labelOffsetToWorld(dx, dy) {
  return new THREE.Vector3(dx / WORLD_SCALE, 0, dy / WORLD_SCALE);
}

function createCurveFromStationIds(ids, y = LINE_Y) {
  const points = ids
    .filter((id) => coords[id])
    .map((id) => svgToWorld(coords[id], y));

  return new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.02);
}

function pingPongProgress(value) {
  const cycle = value % 2;

  if (cycle <= 1) {
    return {
      progress: cycle,
      reverse: false,
    };
  }

  return {
    progress: 2 - cycle,
    reverse: true,
  };
}

/* Three.js-də MathUtils.lerpAngle bəzi versiyalarda yoxdur.
   Buna görə custom stabil versiya yazıldı. */
function lerpAngle(current, target, amount) {
  let delta = target - current;

  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;

  return current + delta * amount;
}

function estimateTrainSpeed(speed) {
  if (speed >= 0.05) return "Yüksək";
  if (speed >= 0.034) return "Orta";
  return "Sabit";
}

export default function MetroScene3D({
  timestamp,
  mode = "live",
  snapshots = [],
  eventsByStation = {},
  selectedStationId,
  onSelectStation,
}) {
  const [hoveredStation, setHoveredStation] = useState(null);
  const [selectedTrainId, setSelectedTrainId] = useState(null);
  const [hoveredTrainId, setHoveredTrainId] = useState(null);
  const [liveTime, setLiveTime] = useState(new Date());

  const stationDataMap = useMemo(() => {
    const map = {};

    snapshots.forEach((station) => {
      const id = normalizeStationId(station.station_id);
      map[id] = station;
    });

    return map;
  }, [snapshots]);

  const selectedNormalizedId = useMemo(() => {
    return selectedStationId ? normalizeStationId(selectedStationId) : null;
  }, [selectedStationId]);

  const curves = useMemo(() => {
    const result = {};

    Object.entries(lineStationOrders).forEach(([line, stationIds]) => {
      result[line] = createCurveFromStationIds(stationIds, LINE_Y);
    });

    return result;
  }, []);

  useEffect(() => {
    if (mode !== "live") return undefined;

    const timer = setInterval(() => {
      setLiveTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, [mode]);

  const getStationColor = (id) => {
    const normalizedId = normalizeStationId(id);
    const data = stationDataMap[normalizedId] || stationDataMap[id];

    if (!data) return ui.cyan;

    const entries = Number(data.entries || 0);
    const capacity = Number(data.platform_capacity || 2000);
    const ratio = capacity > 0 ? entries / capacity : 0;

    if (ratio >= 0.8) return "#ff453a";
    if (ratio >= 0.5) return "#ff9f0a";

    return ui.cyan;
  };

  const getStationLoadText = (id) => {
    const normalizedId = normalizeStationId(id);
    const data = stationDataMap[normalizedId] || stationDataMap[id];

    if (!data) return "Normal";

    const entries = Number(data.entries || 0);
    const capacity = Number(data.platform_capacity || 2000);
    const ratio = capacity > 0 ? entries / capacity : 0;

    if (ratio >= 0.8) return "Kritik";
    if (ratio >= 0.5) return "Orta";

    return "Normal";
  };

  const handleStationClick = (event, id) => {
    event.stopPropagation();

    const currentId = selectedStationId ? normalizeStationId(selectedStationId) : null;
    const targetId = normalizeStationId(id);

    setSelectedTrainId(null);
    onSelectStation?.(currentId === targetId ? null : id);
  };

  const handleTrainClick = (event, trainId) => {
    event.stopPropagation();

    onSelectStation?.(null);
    setSelectedTrainId((current) => (current === trainId ? null : trainId));
  };

  return (
    <div className="metro3d-scene-container">
      <BackgroundGrid />

      <HudHeader mode={mode} timestamp={timestamp} liveTime={liveTime} />

      <LineLegend />

      <Canvas
        dpr={[1, 1.5]}
        shadows={false}
        camera={{
          position: [0, 15.5, 12.5],
          fov: 42,
          near: 0.1,
          far: 120,
        }}
        gl={{
          antialias: true,
          alpha: false,
          stencil: false,
          depth: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.setClearColor("#07101f");
          gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

          if ("outputColorSpace" in gl) {
            gl.outputColorSpace = THREE.SRGBColorSpace;
          }
        }}
        onPointerMissed={() => {
          onSelectStation?.(null);
          setSelectedTrainId(null);
        }}
      >
        <color attach="background" args={["#07101f"]} />
        <fog attach="fog" args={["#07101f", 20, 52]} />

        <ambientLight intensity={0.95} />

        <directionalLight position={[0, 12, 8]} intensity={1.15} />

        <pointLight position={[-8, 8, 2]} intensity={2.4} color="#43e7ff" />

        <pointLight position={[8, 7, -3]} intensity={1.65} color="#bf5af2" />

        <Suspense fallback={null}>
          <SceneContent
            curves={curves}
            selectedNormalizedId={selectedNormalizedId}
            hoveredStation={hoveredStation}
            setHoveredStation={setHoveredStation}
            selectedTrainId={selectedTrainId}
            hoveredTrainId={hoveredTrainId}
            setHoveredTrainId={setHoveredTrainId}
            getStationColor={getStationColor}
            getStationLoadText={getStationLoadText}
            stationDataMap={stationDataMap}
            eventsByStation={eventsByStation}
            handleStationClick={handleStationClick}
            handleTrainClick={handleTrainClick}
          />
        </Suspense>

        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          rotateSpeed={0.42}
          zoomSpeed={0.7}
          panSpeed={0.52}
          minDistance={8}
          maxDistance={32}
          maxPolarAngle={Math.PI / 2.15}
          minPolarAngle={Math.PI / 5}
          target={[0, 0.2, 0]}
        />
      </Canvas>
    </div>
  );
}

/* ==========================================================================
   Scene
   ========================================================================== */

function SceneContent({
  curves,
  selectedNormalizedId,
  hoveredStation,
  setHoveredStation,
  selectedTrainId,
  hoveredTrainId,
  setHoveredTrainId,
  getStationColor,
  getStationLoadText,
  stationDataMap,
  eventsByStation,
  handleStationClick,
  handleTrainClick,
}) {
  return (
    <group>
      <MapDepthPlate />

      <HologramCity />

      <EnergyPortals />

      <LineDepthLayer curves={curves} />

      <MainLines curves={curves} />

      <TransferConnector />

      <DataBeams />

      <TrainLayer
        curves={curves}
        selectedTrainId={selectedTrainId}
        hoveredTrainId={hoveredTrainId}
        setHoveredTrainId={setHoveredTrainId}
        handleTrainClick={handleTrainClick}
      />

      <StationLayer
        selectedNormalizedId={selectedNormalizedId}
        hoveredStation={hoveredStation}
        setHoveredStation={setHoveredStation}
        getStationColor={getStationColor}
        getStationLoadText={getStationLoadText}
        stationDataMap={stationDataMap}
        eventsByStation={eventsByStation}
        handleStationClick={handleStationClick}
      />
    </group>
  );
}

/* ==========================================================================
   Map
   ========================================================================== */

function MapDepthPlate() {
  return (
    <group>
      <mesh position={[0, MAP_Y - 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20.6, 11.4, 1, 1]} />
        <meshStandardMaterial
          color="#07101f"
          roughness={0.95}
          metalness={0.08}
          transparent
          opacity={0.98}
        />
      </mesh>

      <mesh position={[0, MAP_Y - 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[19.4, 10.2, 1, 1]} />
        <meshBasicMaterial color="#43e7ff" transparent opacity={0.04} />
      </mesh>

      <GridLines />
    </group>
  );
}

function GridLines() {
  const lines = useMemo(() => {
    const result = [];

    for (let x = -9.6; x <= 9.6; x += 0.8) {
      result.push({
        start: new THREE.Vector3(x, MAP_Y + 0.005, -5.1),
        end: new THREE.Vector3(x, MAP_Y + 0.005, 5.1),
      });
    }

    for (let z = -5.1; z <= 5.1; z += 0.8) {
      result.push({
        start: new THREE.Vector3(-9.6, MAP_Y + 0.005, z),
        end: new THREE.Vector3(9.6, MAP_Y + 0.005, z),
      });
    }

    return result;
  }, []);

  return (
    <group>
      {lines.map((line, index) => (
        <LineSegment3D
          key={`grid-${index}`}
          start={line.start}
          end={line.end}
          color="#43e7ff"
          opacity={0.055}
          radius={0.004}
        />
      ))}
    </group>
  );
}

/* ==========================================================================
   Lines
   ========================================================================== */

function LineDepthLayer({ curves }) {
  return (
    <group>
      {Object.entries(curves).map(([line, curve]) => (
        <group key={`${line}-depth`}>
          <TubeLine
            curve={curve}
            color="#000000"
            radius={0.18}
            opacity={0.5}
            yOffset={-0.018}
            basic
          />

          <TubeLine
            curve={curve}
            color={lineColors[line]}
            radius={0.24}
            opacity={0.17}
            yOffset={0}
            basic
          />

          <TubeLine
            curve={curve}
            color={lineColors[line]}
            radius={0.15}
            opacity={0.24}
            yOffset={0.012}
            emissive
            emissiveIntensity={2}
          />
        </group>
      ))}
    </group>
  );
}

function MainLines({ curves }) {
  return (
    <group>
      {Object.entries(curves).map(([line, curve]) => (
        <group key={`${line}-main`}>
          <TubeLine
            curve={curve}
            color="#ffffff"
            radius={0.088}
            opacity={0.34}
            yOffset={0.025}
            basic
          />

          <TubeLine
            curve={curve}
            color={lineColors[line]}
            radius={0.07}
            opacity={1}
            yOffset={0.045}
            emissive
            emissiveIntensity={3.2}
          />

          <TubeLine
            curve={curve}
            color="#ffffff"
            radius={0.017}
            opacity={0.86}
            yOffset={0.095}
            basic
          />

          <PulseDots curve={curve} color={lineColors[line]} line={line} />
        </group>
      ))}
    </group>
  );
}

function TubeLine({
  curve,
  color,
  radius = 0.04,
  opacity = 1,
  yOffset = 0,
  emissive = false,
  emissiveIntensity = 1.8,
  basic = false,
}) {
  const geometry = useMemo(() => {
    const points = curve.points.map(
      (point) => new THREE.Vector3(point.x, point.y + yOffset, point.z)
    );

    const c = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.02);

    return new THREE.TubeGeometry(c, 72, radius, 10, false);
  }, [curve, radius, yOffset]);

  if (basic) {
    return (
      <mesh geometry={geometry}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={opacity}
          depthWrite={opacity >= 0.96}
        />
      </mesh>
    );
  }

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={color}
        emissive={emissive ? color : "#000000"}
        emissiveIntensity={emissive ? emissiveIntensity : 0}
        roughness={0.28}
        metalness={0.32}
        transparent
        opacity={opacity}
        depthWrite={opacity >= 0.96}
      />
    </mesh>
  );
}

function PulseDots({ curve, color, line }) {
  const groupRef = useRef(null);
  const count = line === "shuttle" || line === "branch_bakmil" ? 2 : 4;

  useFrame(({ clock }) => {
    if (!groupRef.current) return;

    const elapsed = clock.elapsedTime;

    groupRef.current.children.forEach((child, index) => {
      const t = (elapsed * 0.065 + index * 0.18) % 1;
      const point = curve.getPointAt(t);

      child.position.set(point.x, point.y + 0.15, point.z);
    });
  });

  return (
    <group ref={groupRef}>
      {Array.from({ length: count }).map((_, index) => (
        <mesh key={`${line}-pulse-${index}`}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshBasicMaterial color={color} transparent opacity={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function TransferConnector() {
  const from = svgToWorld(coords["28_may"], LINE_Y + 0.07);
  const to = svgToWorld(coords.cefer_cabbarli, LINE_Y + 0.07);

  return (
    <LineSegment3D
      start={from}
      end={to}
      color="#ffffff"
      opacity={0.55}
      radius={0.022}
    />
  );
}

function LineSegment3D({ start, end, color, opacity = 1, radius = 0.02 }) {
  const curve = useMemo(() => {
    return new THREE.CatmullRomCurve3([start, end], false, "catmullrom", 0.01);
  }, [start, end]);

  return (
    <TubeLine
      curve={curve}
      color={color}
      radius={radius}
      opacity={opacity}
      basic
    />
  );
}

/* ==========================================================================
   Stations
   ========================================================================== */

function StationLayer({
  selectedNormalizedId,
  hoveredStation,
  setHoveredStation,
  getStationColor,
  getStationLoadText,
  stationDataMap,
  eventsByStation,
  handleStationClick,
}) {
  return (
    <group>
      {Object.entries(coords).map(([id, svgCoord]) => {
        const normalizedId = normalizeStationId(id);
        const isSelected = selectedNormalizedId === normalizedId;
        const isHovered = hoveredStation === id;
        const isTransfer = transferStations.includes(id);
        const hasEvent =
          (eventsByStation?.[id] || eventsByStation?.[normalizedId] || []).length > 0;
        const color = getStationColor(id);
        const label = getStationLabel(id);
        const position = svgToWorld(svgCoord, STATION_Y);

        return (
          <StationNode
            key={id}
            id={id}
            label={label}
            position={position}
            color={color}
            isSelected={isSelected}
            isHovered={isHovered}
            isTransfer={isTransfer}
            hasEvent={hasEvent}
            stationDataMap={stationDataMap}
            getStationLoadText={getStationLoadText}
            setHoveredStation={setHoveredStation}
            handleStationClick={handleStationClick}
          />
        );
      })}
    </group>
  );
}

function StationNode({
  id,
  label,
  position,
  color,
  isSelected,
  isHovered,
  isTransfer,
  hasEvent,
  stationDataMap,
  getStationLoadText,
  setHoveredStation,
  handleStationClick,
}) {
  const groupRef = useRef(null);
  const pulseRef = useRef(null);

  const config = labelConfig[id] || { dx: 18, dy: -35 };

  const labelOffset = useMemo(() => {
    return labelOffsetToWorld(config.dx, config.dy);
  }, [config.dx, config.dy]);

  const normalizedId = normalizeStationId(id);
  const data = stationDataMap[normalizedId] || stationDataMap[id] || {};

  useFrame(({ clock }) => {
    if (!groupRef.current) return;

    const targetScale = isSelected ? 1.22 : isHovered ? 1.12 : 1;
    const nextScale = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 0.14);
    groupRef.current.scale.setScalar(nextScale);

    if (pulseRef.current) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 3.2) * 0.12;
      pulseRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(event) => handleStationClick(event, id)}
      onPointerEnter={(event) => {
        event.stopPropagation();
        setHoveredStation(id);
        document.body.style.cursor = "pointer";
      }}
      onPointerLeave={() => {
        setHoveredStation(null);
        document.body.style.cursor = "default";
      }}
    >
      <mesh position={[0, -0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[isSelected ? 0.25 : 0.2, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.42} />
      </mesh>

      <mesh ref={pulseRef}>
        <sphereGeometry
          args={[isSelected ? 0.18 : isTransfer ? 0.155 : 0.14, 24, 24]}
        />
        <meshStandardMaterial
          color="#07101f"
          emissive={color}
          emissiveIntensity={isSelected || isHovered ? 1.8 : 1.15}
          roughness={0.25}
          metalness={0.42}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[isSelected ? 0.078 : 0.06, 20, 20]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={3.2}
          roughness={0.22}
          metalness={0.25}
        />
      </mesh>

      {isTransfer && (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.23, 0.012, 8, 48]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.88} />
        </mesh>
      )}

      {hasEvent && <EventPulse color="#ff9f0a" />}

      <Label3D
        label={label}
        color={color}
        offset={labelOffset}
        isSelected={isSelected}
        isHovered={isHovered}
      />

      {(isSelected || isHovered) && (
        <StationCard3D
          label={label}
          color={color}
          data={data}
          loadText={getStationLoadText(id)}
        />
      )}
    </group>
  );
}

function Label3D({ label, color, offset, isSelected, isHovered }) {
  return (
    <group position={[offset.x, 0.38, offset.z]}>
      <Html
        center
        distanceFactor={12}
        transform={false}
        style={{
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        <div
          className={`metro3d-station-label ${
            isSelected || isHovered ? "is-active" : ""
          }`}
          style={{
            borderColor:
              isSelected || isHovered ? `${color}99` : "rgba(255,255,255,0.12)",
            boxShadow:
              isSelected || isHovered
                ? `0 0 22px ${color}55`
                : "0 8px 18px rgba(0,0,0,0.36)",
          }}
        >
          <span
            className="metro3d-label-dot"
            style={{
              background: color,
              boxShadow: `0 0 12px ${color}`,
            }}
          />
          {label}
        </div>
      </Html>
    </group>
  );
}

function StationCard3D({ label, color, data, loadText }) {
  return (
    <Html
      position={[0.65, 1.05, 0]}
      distanceFactor={11}
      transform={false}
      style={{
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      <div
        className="metro3d-station-card"
        style={{
          borderColor: `${color}66`,
          boxShadow: `
            0 18px 48px rgba(0,0,0,0.55),
            0 0 30px ${color}33,
            inset 0 1px 0 rgba(255,255,255,0.08)
          `,
        }}
      >
        <div className="metro3d-station-card-orb" style={{ borderColor: `${color}44` }} />

        <div className="metro3d-station-card-head">
          <div>
            <div className="metro3d-station-card-title">{label}</div>
            <div className="metro3d-station-card-subtitle">Digital Twin Node</div>
          </div>

          <div
            className="metro3d-station-badge"
            style={{
              borderColor: `${color}55`,
              background: `${color}14`,
              color,
            }}
          >
            {loadText}
          </div>
        </div>

        <div className="metro3d-metrics">
          <MetricRow label="Giriş" value={data.entries ?? 0} />
          <MetricRow label="Platform yükü" value={data.platform_load ?? 0} />
          <MetricRow label="Kapasitet" value={data.platform_capacity ?? "N/A"} />

          {data.turnstile_active !== undefined && (
            <MetricRow
              label="Turniketlər"
              value={`${data.turnstile_active}/${data.turnstile_total}`}
            />
          )}

          <MetricRow label="AI proqnoz" value={loadText} />
        </div>
      </div>
    </Html>
  );
}

function EventPulse({ color }) {
  const ref = useRef(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;

    const phase = (clock.elapsedTime * 1.5) % 1;
    const scale = 1 + phase * 1.7;
    const opacity = 1 - phase;

    ref.current.scale.setScalar(scale);
    ref.current.material.opacity = opacity * 0.8;
  });

  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.2, 0.012, 8, 48]} />
      <meshBasicMaterial color={color} transparent opacity={0.75} />
    </mesh>
  );
}

function MetricRow({ label, value }) {
  return (
    <div className="metro3d-metric-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

/* ==========================================================================
   Trains
   ========================================================================== */

function TrainLayer({
  curves,
  selectedTrainId,
  hoveredTrainId,
  setHoveredTrainId,
  handleTrainClick,
}) {
  return (
    <group>
      {trainsConfig.map((train) => (
        <Train3D
          key={train.id}
          train={train}
          curve={curves[train.line]}
          color={lineColors[train.line]}
          isSelected={selectedTrainId === train.id}
          isHovered={hoveredTrainId === train.id}
          setHoveredTrainId={setHoveredTrainId}
          handleTrainClick={handleTrainClick}
        />
      ))}
    </group>
  );
}

function Train3D({
  train,
  curve,
  color,
  isSelected,
  isHovered,
  setHoveredTrainId,
  handleTrainClick,
}) {
  const ref = useRef(null);
  const trailRef = useRef(null);
  const haloRef = useRef(null);

  useFrame(({ clock }) => {
    if (!ref.current || !curve) return;

    const raw = train.offset + clock.elapsedTime * train.speed;
    const { progress, reverse } = pingPongProgress(raw);

    const safeProgress = clamp(progress, 0.001, 0.999);
    const point = curve.getPointAt(safeProgress);
    const tangent = curve.getTangentAt(safeProgress);

    if (reverse) {
      tangent.multiplyScalar(-1);
    }

    ref.current.position.set(point.x, TRAIN_Y, point.z);

    const targetAngle = Math.atan2(tangent.x, tangent.z);
    ref.current.rotation.y = lerpAngle(ref.current.rotation.y, targetAngle, 0.22);

    const targetScale = isSelected ? 1.18 : isHovered ? 1.1 : 1;
    const nextScale = THREE.MathUtils.lerp(ref.current.scale.x, targetScale, 0.14);
    ref.current.scale.setScalar(nextScale);

    if (trailRef.current) {
      trailRef.current.scale.z = 1 + Math.sin(clock.elapsedTime * 7.5) * 0.045;
    }

    if (haloRef.current) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 4.2) * 0.08;
      haloRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group
      ref={ref}
      onClick={(event) => handleTrainClick(event, train.id)}
      onPointerEnter={(event) => {
        event.stopPropagation();
        setHoveredTrainId(train.id);
        document.body.style.cursor = "pointer";
      }}
      onPointerLeave={() => {
        setHoveredTrainId(null);
        document.body.style.cursor = "default";
      }}
    >
      <mesh
        position={[0, -0.24, -0.05]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.28, 0.11, 1]}
      >
        <circleGeometry args={[1, 28]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.42} />
      </mesh>

      <group ref={trailRef} position={[0, 0, -0.36]}>
        <mesh>
          <boxGeometry args={[0.09, 0.035, 0.72]} />
          <meshBasicMaterial color={color} transparent opacity={0.58} />
        </mesh>

        <mesh position={[0, 0, -0.13]}>
          <boxGeometry args={[0.19, 0.018, 0.48]} />
          <meshBasicMaterial color={color} transparent opacity={0.22} />
        </mesh>
      </group>

      <mesh ref={haloRef}>
        <boxGeometry args={[0.5, 0.24, 0.72]} />
        <meshBasicMaterial color={color} transparent opacity={isSelected ? 0.24 : 0.13} />
      </mesh>

      <mesh>
        <boxGeometry args={[0.34, 0.17, 0.54]} />
        <meshStandardMaterial
          color="#e9fdff"
          emissive={color}
          emissiveIntensity={isSelected || isHovered ? 1.55 : 0.9}
          roughness={0.24}
          metalness={0.32}
        />
      </mesh>

      <mesh position={[0, 0.035, 0.2]}>
        <boxGeometry args={[0.23, 0.075, 0.055]} />
        <meshStandardMaterial
          color="#07101f"
          emissive="#43e7ff"
          emissiveIntensity={1.8}
          roughness={0.18}
          metalness={0.38}
        />
      </mesh>

      <mesh position={[0, 0.022, 0.3]}>
        <sphereGeometry args={[0.04, 14, 14]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={3}
        />
      </mesh>

      <mesh position={[-0.13, 0.055, -0.03]}>
        <boxGeometry args={[0.035, 0.045, 0.24]} />
        <meshBasicMaterial color="#07101f" />
      </mesh>

      <mesh position={[0.13, 0.055, -0.03]}>
        <boxGeometry args={[0.035, 0.045, 0.24]} />
        <meshBasicMaterial color="#07101f" />
      </mesh>

      {(isSelected || isHovered) && <TrainCard3D train={train} color={color} />}
    </group>
  );
}

function TrainCard3D({ train, color }) {
  return (
    <Html
      position={[0.55, 0.72, 0]}
      distanceFactor={10.5}
      transform={false}
      style={{
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      <div
        className="metro3d-train-card"
        style={{
          borderColor: `${color}88`,
          boxShadow: `
            0 18px 44px rgba(0,0,0,0.55),
            0 0 32px ${color}44,
            inset 0 1px 0 rgba(255,255,255,0.1)
          `,
        }}
      >
        <div className="metro3d-train-card-top">
          <div>
            <div className="metro3d-train-card-kicker">Aktiv qatar</div>
            <div className="metro3d-train-card-title">{train.label}</div>
          </div>

          <div
            className="metro3d-train-card-id"
            style={{
              color,
              borderColor: `${color}66`,
              background: `${color}14`,
            }}
          >
            {train.id}
          </div>
        </div>

        <div className="metro3d-train-card-body">
          <MetricRow label="Xətt" value={lineNames[train.line]} />
          <MetricRow label="Tip" value={train.type} />
          <MetricRow label="Hərəkət" value="Gedir / qayıdır" />
          <MetricRow label="Sürət rejimi" value={estimateTrainSpeed(train.speed)} />
        </div>
      </div>
    </Html>
  );
}

/* ==========================================================================
   Decorative layers
   ========================================================================== */

function HologramCity() {
  const buildings = [
    [90, 610, 38, 80],
    [140, 580, 46, 110],
    [205, 630, 34, 60],
    [1160, 150, 42, 88],
    [1215, 120, 48, 118],
    [1280, 170, 34, 70],
    [1040, 650, 54, 76],
    [1110, 620, 44, 106],
  ];

  return (
    <group>
      {buildings.map(([x, y, w, h], index) => {
        const p = svgToWorld([x, y], h / 130);

        return (
          <group key={`building-${index}`} position={p}>
            <mesh position={[0, h / 260, 0]}>
              <boxGeometry args={[w / WORLD_SCALE, h / 130, w / WORLD_SCALE]} />
              <meshStandardMaterial
                color="#43e7ff"
                emissive="#43e7ff"
                emissiveIntensity={0.2}
                transparent
                opacity={0.2}
                roughness={0.55}
                metalness={0.15}
              />
            </mesh>

            <mesh position={[0, h / 130 + 0.15, 0]}>
              <sphereGeometry args={[0.035, 10, 10]} />
              <meshBasicMaterial color="#bf5af2" transparent opacity={0.75} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function EnergyPortals() {
  const portals = [
    { id: "28_may", color: "#43e7ff" },
    { id: "memar_ecemi", color: "#bf5af2" },
    { id: "neriman_nerimanov", color: "#32d74b" },
  ];

  return (
    <group>
      {portals.map((portal) => {
        const p = svgToWorld(coords[portal.id], 0.12);

        return <Portal3D key={portal.id} position={p} color={portal.color} />;
      })}
    </group>
  );
}

function Portal3D({ position, color }) {
  const refA = useRef(null);
  const refB = useRef(null);

  useFrame(({ clock }) => {
    if (refA.current) refA.current.rotation.z = clock.elapsedTime * 0.45;
    if (refB.current) refB.current.rotation.z = -clock.elapsedTime * 0.75;
  });

  return (
    <group position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh ref={refA}>
        <torusGeometry args={[0.52, 0.012, 8, 80]} />
        <meshBasicMaterial color={color} transparent opacity={0.74} />
      </mesh>

      <mesh ref={refB}>
        <torusGeometry args={[0.34, 0.008, 8, 68]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.44} />
      </mesh>

      <mesh>
        <circleGeometry args={[0.54, 48]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.06}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function DataBeams() {
  const beams = useMemo(() => {
    const make = (ids, y = 0.18) => {
      return new THREE.CatmullRomCurve3(
        ids.filter((id) => coords[id]).map((id) => svgToWorld(coords[id], y)),
        false,
        "catmullrom",
        0.04
      );
    };

    return [
      make(["icherisheher", "sahil", "28_may", "genclik", "hezi_aslanov"], 0.18),
      make(["xocesen", "avtovagzal", "memar_ecemi", "koroglu"], 0.22),
      make(["memar_ecemi", "20_yanvar", "insaatcilar", "nizami"], 0.2),
    ];
  }, []);

  return (
    <group>
      {beams.map((curve, index) => (
        <TubeLine
          key={`beam-${index}`}
          curve={curve}
          color={index === 2 ? "#bf5af2" : "#43e7ff"}
          radius={0.008}
          opacity={0.34}
          emissive
          emissiveIntensity={1.6}
        />
      ))}
    </group>
  );
}

/* ==========================================================================
   HUD
   ========================================================================== */

function BackgroundGrid() {
  return (
    <>
      <div className="metro3d-bg-grid" />
      <div className="metro3d-bg-scanline" />
      <div className="metro3d-bg-noise" />
    </>
  );
}

function HudHeader({ mode, timestamp, liveTime }) {
  return (
    <div className="metro3d-hud-header">
      <div className="metro3d-hud-title-row">
        <span className="metro3d-hud-live-dot" />
        <div className="metro3d-hud-title">Bakı MetroVerse</div>
      </div>

      <div className="metro3d-hud-time">
        {formatHudTime(mode, timestamp, liveTime)}
      </div>

      <div className="metro3d-hud-tags">
        {["AI Load", "Neon Rail", "Live Twin"].map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>
    </div>
  );
}

function LineLegend() {
  return (
    <div className="metro3d-line-legend">
      <div className="metro3d-line-legend-title">Şəbəkə Xətləri</div>

      {Object.entries(lineColors).map(([key, color]) => (
        <div key={key} className="metro3d-line-legend-item">
          <span
            className="metro3d-line-color"
            style={{
              background: color,
              boxShadow: `0 0 14px ${color}`,
            }}
          />

          <span>{lineNames[key]}</span>
        </div>
      ))}

      <div className="metro3d-line-legend-hint">
        Qatarın üzərinə klik et — nömrə və xətt məlumatı açılır.
      </div>
    </div>
  );
}