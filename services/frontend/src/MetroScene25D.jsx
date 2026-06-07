import React, { useEffect, useMemo, useRef, useState } from "react";
import { normalizeStationId, stationLabels } from "./metroLayout";
import "./2d.css";

/* ==========================================================================
   Bakı MetroVerse — Cyber Futuristic 2.5D SVG Metro Scene
   ========================================================================== */

const SVG_WIDTH = 1450;
const SVG_HEIGHT = 850;

const coords = {
  // Qırmızı xətt
  icherisheher: [390, 695],
  sahil: [455, 600],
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

const paths = {
  red: `
    M ${coords.icherisheher.join(" ")}
    L ${coords.sahil.join(" ")}
    L ${coords["28_may"].join(" ")}
    L ${coords.genclik.join(" ")}
    L ${coords.neriman_nerimanov.join(" ")}
    L ${coords.ulduz.join(" ")}
    L ${coords.koroglu.join(" ")}
    L ${coords.qara_qarayev.join(" ")}
    L ${coords.neftciler.join(" ")}
    L ${coords.xalqlar_dostlugu.join(" ")}
    L ${coords.ehmedli.join(" ")}
    L ${coords.hezi_aslanov.join(" ")}
  `,

  green: `
    M ${coords.dernegul.join(" ")}
    L ${coords.azadliq_prospekti.join(" ")}
    L ${coords.nesimi.join(" ")}
    L ${coords.memar_ecemi.join(" ")}
    L ${coords["20_yanvar"].join(" ")}
    L ${coords.insaatcilar.join(" ")}
    L ${coords.elmler_akademiyasi.join(" ")}
    L ${coords.nizami.join(" ")}
    L ${coords["28_may"].join(" ")}
  `,

  purple: `
    M ${coords.xocesen.join(" ")}
    L ${coords.avtovagzal.join(" ")}
    L ${coords.memar_ecemi.join(" ")}
    L ${coords["8_noyabr"].join(" ")}
  `,

  branch_bakmil: `
    M ${coords.neriman_nerimanov.join(" ")}
    L ${coords.bakmil.join(" ")}
  `,

  shuttle: `
    M ${coords.cefer_cabbarli.join(" ")}
    L ${coords.xetai.join(" ")}
  `,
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
  icherisheher: { dx: -140, dy: 12, anchor: "start" },
  sahil: { dx: -92, dy: -32, anchor: "start" },
  "28_may": { dx: 30, dy: -45, anchor: "start" },
  genclik: { dx: 30, dy: -43, anchor: "start" },
  neriman_nerimanov: { dx: 25, dy: -46, anchor: "start" },
  ulduz: { dx: -40, dy: -45, anchor: "middle" },
  koroglu: { dx: 26, dy: -43, anchor: "start" },
  qara_qarayev: { dx: 30, dy: -20, anchor: "start" },
  neftciler: { dx: 32, dy: 0, anchor: "start" },
  xalqlar_dostlugu: { dx: 28, dy: 19, anchor: "start" },
  ehmedli: { dx: 30, dy: 26, anchor: "start" },
  hezi_aslanov: { dx: 30, dy: 33, anchor: "start" },

  dernegul: { dx: 0, dy: -42, anchor: "middle" },
  azadliq_prospekti: { dx: 0, dy: -42, anchor: "middle" },
  nesimi: { dx: 0, dy: -42, anchor: "middle" },
  memar_ecemi: { dx: -132, dy: -10, anchor: "start" },
  "20_yanvar": { dx: -123, dy: -5, anchor: "start" },
  insaatcilar: { dx: -126, dy: 2, anchor: "start" },
  elmler_akademiyasi: { dx: -170, dy: 10, anchor: "start" },
  nizami: { dx: 30, dy: 35, anchor: "start" },

  cefer_cabbarli: { dx: -58, dy: 41, anchor: "middle" },
  xetai: { dx: 22, dy: 38, anchor: "start" },

  xocesen: { dx: 20, dy: -38, anchor: "start" },
  avtovagzal: { dx: 24, dy: -35, anchor: "start" },
  "8_noyabr": { dx: 25, dy: -36, anchor: "start" },

  bakmil: { dx: 28, dy: 37, anchor: "start" },
};

const ui = {
  white: "#ffffff",
  cyan: "#43e7ff",
  bg: "#07101f",
  panel: "rgba(7, 13, 28, 0.88)",
  panelBorder: "rgba(67, 231, 255, 0.24)",
  text: "rgba(235, 245, 255, 0.96)",
  muted: "rgba(185, 205, 235, 0.74)",
};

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

function getTextWidth(label) {
  return Math.max(72, label.length * 7.6 + 24);
}

function getLabelX(anchor, width) {
  if (anchor === "middle") return -width / 2;
  if (anchor === "end") return -width;
  return 0;
}

export default function MetroScene({
  timestamp,
  mode = "live",
  snapshots = [],
  eventsByStation = {},
  selectedStationId,
  onSelectStation,
}) {
  const pathRefs = useRef({});
  const animationRef = useRef(null);

  const [hoveredStation, setHoveredStation] = useState(null);
  const [liveTime, setLiveTime] = useState(new Date());
  const [trainPositions, setTrainPositions] = useState([]);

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

  useEffect(() => {
    if (mode !== "live") return undefined;

    const timer = setInterval(() => {
      setLiveTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, [mode]);

  useEffect(() => {
    const trains = [
      { id: "red-01", line: "red", offset: 0.0, speed: 0.045 },
      { id: "red-02", line: "red", offset: 0.5, speed: 0.045 },

      { id: "green-01", line: "green", offset: 0.16, speed: 0.038 },
      { id: "green-02", line: "green", offset: 0.66, speed: 0.038 },

      { id: "purple-01", line: "purple", offset: 0.12, speed: 0.032 },
      { id: "purple-02", line: "purple", offset: 0.62, speed: 0.032 },

      { id: "shuttle-01", line: "shuttle", offset: 0.0, speed: 0.07 },
      { id: "bakmil-01", line: "branch_bakmil", offset: 0.35, speed: 0.045 },
    ];

    const animate = () => {
      const time = Date.now() / 1000;

      const nextPositions = trains.map((train) => {
        const path = pathRefs.current[train.line];

        if (!path) {
          return {
            ...train,
            x: 0,
            y: 0,
            angle: 0,
          };
        }

        const length = path.getTotalLength();
        const progress = (train.offset + time * train.speed) % 1;

        const currentPoint = path.getPointAtLength(progress * length);
        const nextPoint = path.getPointAtLength(((progress + 0.003) % 1) * length);

        const angle =
          (Math.atan2(nextPoint.y - currentPoint.y, nextPoint.x - currentPoint.x) *
            180) /
          Math.PI;

        return {
          ...train,
          progress,
          x: currentPoint.x,
          y: currentPoint.y,
          angle,
        };
      });

      setTrainPositions(nextPositions);
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  const getStationColor = (id) => {
    const data = stationDataMap[id];

    if (!data) return ui.cyan;

    const entries = Number(data.entries || 0);
    const capacity = Number(data.platform_capacity || 2000);
    const ratio = capacity > 0 ? entries / capacity : 0;

    if (ratio >= 0.8) return "#ff453a";
    if (ratio >= 0.5) return "#ff9f0a";

    return ui.cyan;
  };

  const getStationLoadText = (id) => {
    const data = stationDataMap[id];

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

    onSelectStation?.(currentId === targetId ? null : id);
  };

  const renderStationCard = (id, x, y) => {
    const data = stationDataMap[id] || {};
    const label = getStationLabel(id);
    const color = getStationColor(id);

    const width = 270;
    const height = 186;

    const cardX = x + width + 40 > SVG_WIDTH ? x - width - 24 : x + 24;
    const cardY = clamp(y - height / 2, 24, SVG_HEIGHT - height - 24);

    return (
      <foreignObject
        key={`${id}-card`}
        x={cardX}
        y={cardY}
        width={width}
        height={height}
        style={{
          overflow: "visible",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            position: "relative",
            boxSizing: "border-box",
            padding: 14,
            borderRadius: 20,
            border: `1px solid ${color}66`,
            background:
              "linear-gradient(180deg, rgba(7,14,31,0.98), rgba(4,9,22,0.96))",
            boxShadow: `
              0 18px 48px rgba(0,0,0,0.55),
              0 0 30px ${color}33,
              inset 0 1px 0 rgba(255,255,255,0.08)
            `,
            backdropFilter: "blur(14px)",
            fontFamily:
              'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
            color: ui.text,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 20,
              background:
                "linear-gradient(135deg, rgba(67,231,255,0.08), transparent 40%, rgba(191,90,242,0.08))",
              pointerEvents: "none",
            }}
          />

          <div
            style={{
              position: "relative",
              zIndex: 1,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 10,
                marginBottom: 12,
                paddingBottom: 10,
                borderBottom: "1px solid rgba(255,255,255,0.09)",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 900,
                    color: "#fff",
                    marginBottom: 4,
                    lineHeight: 1.25,
                  }}
                >
                  {label}
                </div>

                <div
                  style={{
                    fontSize: 11,
                    color: ui.muted,
                    letterSpacing: "0.4px",
                    textTransform: "uppercase",
                  }}
                >
                  Digital Twin Node
                </div>
              </div>

              <div
                style={{
                  flexShrink: 0,
                  padding: "5px 9px",
                  borderRadius: 999,
                  border: `1px solid ${color}55`,
                  background: `${color}14`,
                  color,
                  fontSize: 10,
                  fontWeight: 900,
                  letterSpacing: "0.7px",
                  textTransform: "uppercase",
                }}
              >
                {getStationLoadText(id)}
              </div>
            </div>

            <div
              className="kapasitet"
              style={{
                display: "grid",
                gap: 8,
                fontSize: 12.5,
              }}
            >
              <MetricRow label="Giriş" value={data.entries ?? 0} />
              <MetricRow label="Platform yükü" value={data.platform_load ?? 0} />
              <MetricRow label="Kapasitet" value={data.platform_capacity ?? "N/A"} />

              {data.turnstile_active !== undefined && (
                <MetricRow
                  label="Turniketlər"
                  value={`${data.turnstile_active}/${data.turnstile_total}`}
                />
              )}

              <MetricRow label="AI proqnoz" value={getStationLoadText(id)} />
            </div>
          </div>
        </div>
      </foreignObject>
    );
  };

  return (
    <div
      className="metro-scene-container"
      style={{
        width: "100%",
        height: "100%",
        minHeight: 660,
        position: "relative",
        overflow: "hidden",
        borderRadius: 22,
        background: `
          radial-gradient(circle at 10% 8%, rgba(67,231,255,0.16), transparent 24%),
          radial-gradient(circle at 90% 12%, rgba(191,90,242,0.15), transparent 22%),
          radial-gradient(circle at 52% 95%, rgba(50,215,75,0.10), transparent 28%),
          linear-gradient(180deg, #07101f 0%, #081426 45%, #050914 100%)
        `,
        border: "1px solid rgba(255,255,255,0.07)",
        boxShadow: "0 24px 80px rgba(0,0,0,0.55)",
      }}
    >
      <BackgroundGrid />

      <HudHeader mode={mode} timestamp={timestamp} liveTime={liveTime} />

      <LineLegend />

      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
        style={{
          display: "block",
          cursor: "grab",
        }}
        onClick={() => onSelectStation?.(null)}
      >
        <defs>
          <filter id="neon-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="mega-glow" x="-120%" y="-120%" width="340%" height="340%">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="deep-shadow" x="-80%" y="-80%" width="260%" height="260%">
            <feDropShadow
              dx="0"
              dy="10"
              stdDeviation="9"
              floodColor="#000000"
              floodOpacity="0.45"
            />
          </filter>

          <filter id="label-shadow" x="-80%" y="-80%" width="260%" height="260%">
            <feDropShadow
              dx="0"
              dy="5"
              stdDeviation="4"
              floodColor="#000000"
              floodOpacity="0.7"
            />
          </filter>

          <linearGradient id="train-body" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#d9fbff" />
            <stop offset="100%" stopColor="#73e8ff" />
          </linearGradient>

          <linearGradient id="map-panel" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.04)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.01)" />
          </linearGradient>

          <radialGradient id="portal-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(67,231,255,0.9)" />
            <stop offset="45%" stopColor="rgba(191,90,242,0.32)" />
            <stop offset="100%" stopColor="rgba(67,231,255,0)" />
          </radialGradient>

          <linearGradient id="holo-line" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(67,231,255,0)" />
            <stop offset="50%" stopColor="rgba(67,231,255,0.7)" />
            <stop offset="100%" stopColor="rgba(67,231,255,0)" />
          </linearGradient>
        </defs>

        <MapDepthPlate />
        <HologramCity />
        <EnergyPortals />

        {Object.entries(paths).map(([key, d]) => (
          <path
            key={`${key}-measure`}
            ref={(el) => {
              if (el) pathRefs.current[key] = el;
            }}
            d={d}
            fill="none"
            stroke="transparent"
            strokeWidth="24"
          />
        ))}

        <LineDepthLayer />

        <MainLines />

        <DataBeams />

        <TrainLayer trains={trainPositions} />

        <StationLayer
          selectedNormalizedId={selectedNormalizedId}
          hoveredStation={hoveredStation}
          setHoveredStation={setHoveredStation}
          getStationColor={getStationColor}
          eventsByStation={eventsByStation}
          handleStationClick={handleStationClick}
        />

        {Object.entries(coords)
          .filter(([id]) => normalizeStationId(id) === selectedNormalizedId || id === hoveredStation)
          .map(([id, [x, y]]) => renderStationCard(id, x, y))}
      </svg>
    </div>
  );
}

/* ==========================================================================
   Small components
   ========================================================================== */

function MetricRow({ label, value }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 14,
      }}
    >
      <span
        style={{
          color: ui.muted,
        }}
      >
        {label}
      </span>

      <strong
        style={{
          color: "#fff",
          fontWeight: 800,
        }}
      >
        {value}
      </strong>
    </div>
  );
}

function BackgroundGrid() {
  return (
    <>
      <div
        className="bg-grid-animate"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(67,231,255,0.055) 1px, transparent 1px),
            linear-gradient(90deg, rgba(67,231,255,0.055) 1px, transparent 1px)
          `,
          backgroundSize: "42px 42px",
          opacity: 0.25,
          pointerEvents: "none",
        }}
      />

      <div
        className="bg-scanline"
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(120deg, transparent 0%, rgba(67,231,255,0.035) 50%, transparent 100%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "repeating-linear-gradient(180deg, rgba(255,255,255,0.018) 0px, rgba(255,255,255,0.018) 1px, transparent 1px, transparent 5px)",
          mixBlendMode: "screen",
          opacity: 0.4,
          pointerEvents: "none",
        }}
      />
    </>
  );
}

function HudHeader({ mode, timestamp, liveTime }) {

}

function LineLegend() {
 
}

function MapDepthPlate() {
  return (
    <g filter="url(#deep-shadow)">
      <rect
        x="42"
        y="70"
        width={SVG_WIDTH - 84}
        height={SVG_HEIGHT - 130}
        rx="30"
        fill="url(#map-panel)"
        stroke="rgba(255,255,255,0.04)"
      />

      <path
        d="M 70 700 L 1380 700"
        stroke="rgba(67,231,255,0.05)"
        strokeWidth="1"
        strokeDasharray="8 12"
      />

      <path
        d="M 70 120 L 1380 120"
        stroke="rgba(67,231,255,0.04)"
        strokeWidth="1"
        strokeDasharray="8 12"
      />

      <path
        d="M 85 95 L 1365 725"
        stroke="rgba(191,90,242,0.035)"
        strokeWidth="1"
        strokeDasharray="10 16"
      />

      <path
        d="M 1365 95 L 85 725"
        stroke="rgba(67,231,255,0.035)"
        strokeWidth="1"
        strokeDasharray="10 16"
      />
    </g>
  );
}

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
    <g opacity="0.42">
      {buildings.map(([x, y, w, h], index) => (
        <g key={`building-${index}`}>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx="4"
            fill="rgba(67,231,255,0.035)"
            stroke="rgba(67,231,255,0.16)"
          />

          <path
            d={`M ${x + 6} ${y + 16} H ${x + w - 6} M ${x + 6} ${y + 34} H ${
              x + w - 6
            } M ${x + 6} ${y + 52} H ${x + w - 6}`}
            stroke="rgba(67,231,255,0.16)"
            strokeWidth="1"
          />

          <line
            x1={x + w / 2}
            y1={y - 20}
            x2={x + w / 2}
            y2={y}
            stroke="rgba(191,90,242,0.26)"
            strokeWidth="1"
          />
        </g>
      ))}
    </g>
  );
}

function EnergyPortals() {
  return (
    <g opacity="0.65">
      {[
        { x: coords["28_may"][0], y: coords["28_may"][1], color: "#43e7ff" },
        { x: coords.memar_ecemi[0], y: coords.memar_ecemi[1], color: "#bf5af2" },
        { x: coords.neriman_nerimanov[0], y: coords.neriman_nerimanov[1], color: "#32d74b" },
      ].map((portal) => (
        <g key={`${portal.x}-${portal.y}`} filter="url(#mega-glow)">
          <circle cx={portal.x} cy={portal.y} r="44" fill="url(#portal-core)" opacity="0.28" />

          <circle
            cx={portal.x}
            cy={portal.y}
            r="31"
            fill="none"
            stroke={portal.color}
            strokeWidth="1.4"
            strokeDasharray="7 8"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from={`0 ${portal.x} ${portal.y}`}
              to={`360 ${portal.x} ${portal.y}`}
              dur="9s"
              repeatCount="indefinite"
            />
          </circle>

          <circle
            cx={portal.x}
            cy={portal.y}
            r="22"
            fill="none"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="1"
            strokeDasharray="3 6"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from={`360 ${portal.x} ${portal.y}`}
              to={`0 ${portal.x} ${portal.y}`}
              dur="5s"
              repeatCount="indefinite"
            />
          </circle>
        </g>
      ))}
    </g>
  );
}

function LineDepthLayer() {
  return (
    <>
      {Object.entries(paths).map(([key, d]) => (
        <path
          key={`${key}-shadow`}
          d={d}
          fill="none"
          stroke="rgba(0,0,0,0.55)"
          strokeWidth="17"
          strokeLinejoin="round"
          strokeLinecap="round"
          transform="translate(0 9)"
          opacity="0.85"
        />
      ))}

      {Object.entries(paths).map(([key, d]) => (
        <path
          key={`${key}-outer-glow`}
          d={d}
          fill="none"
          stroke={lineColors[key]}
          strokeWidth="18"
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity="0.13"
          filter="url(#neon-glow)"
        />
      ))}
    </>
  );
}

function MainLines() {
  return (
    <>
      <path
        d={`M ${coords["28_may"].join(" ")} L ${coords.cefer_cabbarli.join(" ")}`}
        fill="none"
        stroke="rgba(255,255,255,0.4)"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeDasharray="6 6"
      />

      {Object.entries(paths).map(([key, d]) => (
        <g key={`${key}-line`}>
          <path
            d={d}
            fill="none"
            stroke="rgba(255,255,255,0.10)"
            strokeWidth="10"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          <path
            d={d}
            fill="none"
            stroke={lineColors[key]}
            strokeWidth="6.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            filter="url(#neon-glow)"
          />

          <path
            d={d}
            fill="none"
            stroke="rgba(255,255,255,0.48)"
            strokeWidth="1.3"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity="0.32"
          />

          <path
            d={d}
            fill="none"
            stroke={lineColors[key]}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray="1 18"
            opacity="0.75"
          />
        </g>
      ))}
    </>
  );
}

function DataBeams() {
  return (
    <g opacity="0.45" pointerEvents="none">
      <path
        d={`M ${coords.icherisheher.join(" ")} C 520 760, 900 760, ${coords.hezi_aslanov.join(
          " "
        )}`}
        fill="none"
        stroke="url(#holo-line)"
        strokeWidth="1.4"
        strokeDasharray="12 18"
      >
        <animate attributeName="stroke-dashoffset" values="0;-220" dur="8s" repeatCount="indefinite" />
      </path>

      <path
        d={`M ${coords.xocesen.join(" ")} C 430 80, 930 90, ${coords.koroglu.join(" ")}`}
        fill="none"
        stroke="url(#holo-line)"
        strokeWidth="1.2"
        strokeDasharray="10 16"
      >
        <animate attributeName="stroke-dashoffset" values="0;-180" dur="7s" repeatCount="indefinite" />
      </path>

      <path
        d={`M ${coords.memar_ecemi.join(" ")} C 510 260, 610 360, ${coords.nizami.join(" ")}`}
        fill="none"
        stroke="rgba(191,90,242,0.34)"
        strokeWidth="1.1"
        strokeDasharray="8 14"
      >
        <animate attributeName="stroke-dashoffset" values="0;-160" dur="6s" repeatCount="indefinite" />
      </path>
    </g>
  );
}

function TrainLayer({ trains }) {
  return (
    <g>
      {trains.map((train) => (
        <g
          key={train.id}
          transform={`translate(${train.x}, ${train.y}) rotate(${train.angle})`}
          filter="url(#neon-glow)"
        >
          <ellipse cx="0" cy="12" rx="20" ry="7" fill="rgba(0,0,0,0.35)" />

          <path
            d="M -22 0 L -12 -8 H 13 L 23 0 L 13 8 H -12 Z"
            fill="rgba(67,231,255,0.12)"
            stroke={lineColors[train.line]}
            strokeWidth="1"
            opacity="0.8"
          />

          <rect
            x="-14"
            y="-6"
            width="28"
            height="12"
            rx="5"
            fill="url(#train-body)"
            stroke={lineColors[train.line]}
            strokeWidth="1.4"
          />

          <rect
            x="-8"
            y="-2.4"
            width="15"
            height="4.8"
            rx="2.4"
            fill="rgba(0, 180, 255, 0.72)"
          />

          <circle cx="11" cy="0" r="1.9" fill="#ffffff" opacity="0.95" />

          <path
            d="M -30 0 H -55"
            stroke={lineColors[train.line]}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.55"
          />

          <animateTransform
            attributeName="transform"
            additive="sum"
            type="translate"
            values="0 0; 0 -0.8; 0 0"
            dur="0.9s"
            repeatCount="indefinite"
          />
        </g>
      ))}
    </g>
  );
}

function StationLayer({
  selectedNormalizedId,
  hoveredStation,
  setHoveredStation,
  getStationColor,
  eventsByStation,
  handleStationClick,
}) {
  return (
    <g>
      {Object.entries(coords).map(([id, [x, y]]) => {
        const normalizedId = normalizeStationId(id);
        const isSelected = selectedNormalizedId === normalizedId;
        const isHovered = hoveredStation === id;
        const isTransfer = transferStations.includes(id);
        const hasEvent = (eventsByStation?.[id] || []).length > 0;
        const color = getStationColor(id);
        const label = getStationLabel(id);

        const config = labelConfig[id] || { dx: 18, dy: -35, anchor: "start" };
        const labelWidth = getTextWidth(label);
        const labelHeight = 25;
        const labelX = config.dx + getLabelX(config.anchor, labelWidth);
        const labelY = config.dy - labelHeight / 2;

        return (
          <g
            key={id}
            transform={`translate(${x}, ${y})`}
            onClick={(event) => handleStationClick(event, id)}
            onMouseEnter={() => setHoveredStation(id)}
            onMouseLeave={() => setHoveredStation(null)}
            style={{
              cursor: "pointer",
            }}
          >
            {hasEvent && (
              <circle
                cx="0"
                cy="0"
                r="12"
                fill="none"
                stroke="#ff9f0a"
                strokeWidth="2"
                opacity="0.9"
              >
                <animate attributeName="r" values="10;28" dur="1.6s" repeatCount="indefinite" />
                <animate
                  attributeName="opacity"
                  values="0.9;0"
                  dur="1.6s"
                  repeatCount="indefinite"
                />
              </circle>
            )}

            <circle
              cx="0"
              cy="7"
              r={isSelected ? 13 : isTransfer ? 11 : 10}
              fill="rgba(0,0,0,0.44)"
            />

            <circle
              cx="0"
              cy="0"
              r={isSelected ? 18 : isHovered ? 15 : 13}
              fill={`${color}16`}
              filter="url(#neon-glow)"
            />

            <circle
              cx="0"
              cy="0"
              r={isSelected ? 10.5 : isTransfer ? 9.5 : 8.5}
              fill="#07101f"
              stroke={color}
              strokeWidth={isSelected ? 3.8 : 2.8}
              filter="url(#neon-glow)"
            />

            <circle cx="0" cy="0" r={isSelected ? 4.7 : 3.5} fill={color} />

            {isTransfer && (
              <circle
                cx="0"
                cy="0"
                r={isSelected ? 15 : 13}
                fill="none"
                stroke="rgba(255,255,255,0.36)"
                strokeWidth="1.3"
                strokeDasharray="3 3"
              />
            )}

            <line
              x1="0"
              y1="0"
              x2={config.dx}
              y2={config.dy}
              stroke={isSelected || isHovered ? `${color}88` : "rgba(255,255,255,0.16)"}
              strokeWidth={isSelected || isHovered ? "1.4" : "1"}
              strokeDasharray="3 5"
              opacity="0.75"
            />

            <g
              transform={`translate(${labelX}, ${labelY})`}
              filter={isSelected || isHovered ? "url(#neon-glow)" : "url(#label-shadow)"}
            >
              <rect
                x="0"
                y="0"
                width={labelWidth}
                height={labelHeight}
                rx="12.5"
                fill={
                  isSelected || isHovered
                    ? "rgba(5, 12, 28, 0.96)"
                    : "rgba(5, 10, 22, 0.88)"
                }
                stroke={isSelected || isHovered ? `${color}99` : "rgba(255,255,255,0.12)"}
              />

              <rect
                x="3"
                y="3"
                width={labelWidth - 6}
                height={labelHeight - 6}
                rx="9.5"
                fill="none"
                stroke="rgba(255,255,255,0.035)"
              />

              <circle
                cx="12"
                cy={labelHeight / 2}
                r="3"
                fill={color}
                opacity={isSelected || isHovered ? 1 : 0.75}
              />

              <text
                x="22"
                y="16.8"
                fill={isSelected ? "#ffffff" : "rgba(235,245,255,0.97)"}
                fontSize={isSelected || isHovered ? "13px" : "12px"}
                fontWeight={isSelected ? 900 : 760}
                fontFamily='Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
                style={{
                  userSelect: "none",
                  pointerEvents: "none",
                  paintOrder: "stroke",
                  stroke: "rgba(0,0,0,0.78)",
                  strokeWidth: 2.1,
                  letterSpacing: "0.1px",
                }}
              >
                {label}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}