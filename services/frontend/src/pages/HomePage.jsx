import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Activity,
  ShieldAlert,
  Cpu,
  Orbit,
  Radio,
  Network,
  Zap,
  Map,
  Gauge,
  Users,
  Database,
  BellRing,
  Route,
  Server,
  Wifi,
  CalendarDays,
  CheckCircle2,
  Target,
  Timer,
  BatteryCharging,
  TrendingUp,
  TrainFront,
  BrainCircuit,
  PlugZap,
  Layers3,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import bakuMetroMap from '../assets/baku-metro-map.png'
import {
  fetchNetworkEvents,
  fetchNetworkSnapshot,
  fetchOperatorActions,
  fetchStations,
} from '../api.js'
import { fmtPct, formatStation, getDemoTimestamp } from '../utils.js'

function flattenEvents(payload) {
  return (payload?.stations || []).flatMap(station =>
    (station.events || []).map(event => ({
      ...event,
      station_id: event.station_id || station.station_id,
    }))
  )
}

const proofStats = [
  {
    value: '105 san',
    label: 'Cari qatar intervalı',
    text: 'Hazırkı əməliyyat rejimində qatarların hərəkət intervalını göstərən əsas göstərici.',
    icon: Timer,
  },
  {
    value: '90 san',
    label: 'Minimum interval limiti',
    text: 'Tövsiyələr təhlükəsiz minimum interval həddinə uyğun şəkildə formalaşdırılır.',
    icon: Gauge,
  },
  {
    value: '50%',
    label: 'Qeyri-pik doluluq',
    text: 'Boş saatlarda enerji və resurs optimallaşdırması üçün əsas analiz göstəricisi.',
    icon: BatteryCharging,
  },
  {
    value: '15 dəq',
    label: 'Proqnoz pəncərəsi',
    text: 'Sistem stansiyalar üzrə sərnişin axınını əvvəlcədən təxmin edir.',
    icon: TrendingUp,
  },
]

const challengeCards = [
  {
    icon: ShieldAlert,
    title: 'Pik saat sıxlığı',
    text: '07:30–09:00 və 17:30–19:00 aralığında Elmlər Akademiyası, İçərişəhər, 28 May kimi stansiyalarda platforma yığılması yarana bilər.',
  },
  {
    icon: Radio,
    title: 'Manual aşkarlama',
    text: 'Sıxlıq çox vaxt real vaxt sistemindən deyil, müşahidə və manual analizdən sonra anlaşılır.',
  },
  {
    icon: BatteryCharging,
    title: 'Qeyri-pik resurs itkisi',
    text: 'Boş saatlarda 50% doluluqla işləyən qatarlar əlavə enerji xərci və səmərəsiz resurs istifadəsi yaradır.',
  },
]

const solutionFlow = [
  {
    step: '01',
    title: 'Real məlumat',
    text: 'Turniket, NFC, QR, SmartCard və WiFi Probe məlumatları real vaxtda toplanır.',
    icon: Database,
  },
  {
    step: '02',
    title: 'Emal prosesi',
    text: 'Sistem hər stansiya üçün 15 dəqiqəlik intervallarla sərnişin axınını emal edir.',
    icon: BrainCircuit,
  },
  {
    step: '03',
    title: 'Proqnozlaşdırma',
    text: 'Sıxlıq riski və anomaliya ehtimalı əvvəlcədən proqnozlaşdırılır.',
    icon: BellRing,
  },
  {
    step: '04',
    title: 'Tövsiyə sistemi',
    text: 'Qatar intervalı, vaqon bölgüsü və giriş idarəetməsi üçün ağıllı tövsiyə təqdim olunur.',
    icon: Route,
  },
]

const audienceCards = [
  {
    icon: Users,
    title: 'Gündəlik sərnişinlər',
    text: 'Pik saatlarda daha az sıxlıq, daha stabil qatar gəlişi və daha idarə olunan platforma axını.',
  },
  {
    icon: TrainFront,
    title: 'Metro dispetçerləri',
    text: 'Manual analiz əvəzinə real vaxt xəbərdarlıqları, səbəb analizi və müdaxilə təklifləri.',
  },
  {
    icon: Network,
    title: 'Metro idarəetmə heyəti',
    text: 'Enerji sərfiyyatı, resurs planlaması və infrastruktur prioritetləri üçün data əsaslı qərarlar.',
  },
]

const techStack = [
  {
    icon: Wifi,
    title: 'Giriş datası',
    items: ['Turniket', 'NFC / QR', 'SmartCard', 'WiFi Probe'],
  },
  {
    icon: Cpu,
    title: 'Emal + Model',
    items: ['Python', 'Pandas', 'Anomaly Detection', '15 dəq proqnoz'],
  },
  {
    icon: Server,
    title: 'Dashboard / API',
    items: ['REST API', 'Vite.js Dashboard', 'Operator paneli', 'Real-time xəbərdarlıq'],
  },
]

const innovationItems = [
  {
    number: '01',
    title: 'Çoxmənbəli data inteqrasiyası',
    text: 'Turniket, NFC, QR, SmartCard və WiFi Probe məlumatları vahid analitik axında birləşdirilir.',
  },
  {
    number: '02',
    title: 'Əməliyyat inteqrasiyası',
    text: 'Sistem yalnız proqnoz vermir, dispetçerə tətbiq oluna bilən real müdaxilə variantları da təqdim edir.',
  },
  {
    number: '03',
    title: 'Bakı Metrosuna xüsusi yanaşma',
    text: 'Həll stansiya axını, pik saat davranışı və Bakı Metropoliteninin əməliyyat məntiqi nəzərə alınaraq hazırlanır.',
  },
]

const roadmap = [
  {
    time: 'Ay 1–3',
    title: 'Pilot mərhələ',
    text: '2–3 yüksək trafikli stansiyada test tətbiqi, dispetçer rəyi və model dəqiqliyinin yaxşılaşdırılması.',
  },
  {
    time: 'Ay 3–6',
    title: 'Genişlənmə',
    text: 'Qırmızı xətt üzrə tam tətbiq, eskalator risk modulu və infrastruktur inteqrasiyası.',
  },
  {
    time: 'Ay 6–12',
    title: 'Tam miqyas',
    text: '3 xətt, 27 stansiya, real-time API, mobil tətbiq inteqrasiyası və çıxış datası modulu.',
  },
]

const team = [
  'Qüdrət Qüdrətli — Product Owner / QA',
  'Bürhan Hacılı — Backend Developer',
  'Ağarəhim Baxşiyev — Fullstack Developer',
  'Hüseyn Verdiyev — Frontend Developer',
]

export default function HomePage() {
  const [backendData, setBackendData] = useState({
    snapshots: [],
    events: [],
    stations: [],
    actions: {},
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    const timestamp = getDemoTimestamp()

    setLoading(true)
    setError(null)

    Promise.all([
      fetchNetworkSnapshot(timestamp),
      fetchNetworkEvents(timestamp),
      fetchOperatorActions(),
      fetchStations(),
    ])
      .then(([snapshotPayload, eventsPayload, actionsPayload, stationsPayload]) => {
        if (!alive) return

        setBackendData({
          snapshots: snapshotPayload.stations || [],
          events: flattenEvents(eventsPayload),
          stations: stationsPayload.stations || [],
          actions: actionsPayload.operator_actions || {},
        })
      })
      .catch(err => {
        if (!alive) return
        setError(err.message || 'Backend unavailable')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [])

  const metrics = useMemo(() => {
    const snapshots = backendData.snapshots
    const stationCount = backendData.stations.length || snapshots.length || 27
    const actionCount = Object.keys(backendData.actions).length
    const eventCount = backendData.events.length

    const avgLoad = snapshots.length
      ? snapshots.reduce((sum, station) => sum + Number(station.platform_load || 0), 0) / snapshots.length
      : 0

    const busiest = snapshots.reduce((top, station) => {
      if (!top) return station
      return Number(station.platform_load || 0) > Number(top.platform_load || 0) ? station : top
    }, null)

    return {
      stationCount,
      actionCount,
      eventCount,
      avgLoad,
      busiest,
    }
  }, [backendData])

  const statusText = error
    ? 'Backend bağlantısı yoxdur'
    : loading
      ? 'Backend məlumatları yüklənir'
      : ''

  return (
    <>
      <style>{`
        .homepage-container {
          position: relative;
          min-height: 100vh;
          padding: 42px;
          overflow: hidden;
          color: #f4fbff;
          font-family:
            Inter,
            "Noto Sans",
            "Noto Sans Latin",
            "Segoe UI",
            Arial,
            sans-serif;
          background:
            radial-gradient(circle at 20% 20%, rgba(0, 247, 255, 0.12), transparent 28%),
            radial-gradient(circle at 80% 30%, rgba(255, 0, 153, 0.13), transparent 30%),
            radial-gradient(circle at 50% 100%, rgba(0, 255, 153, 0.08), transparent 35%),
            linear-gradient(135deg, #050816 0%, #07111f 45%, #03050c 100%);
        }

        .home-bg-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(0, 255, 255, 0.055) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 255, 255, 0.055) 1px, transparent 1px);
          background-size: 34px 34px;
          mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.9), transparent 90%);
          pointer-events: none;
        }

        .home-bg-orb {
          position: absolute;
          border-radius: 999px;
          filter: blur(24px);
          opacity: 0.55;
          pointer-events: none;
        }

        .orb-one {
          width: 270px;
          height: 270px;
          top: 110px;
          right: 130px;
          background: rgba(0, 247, 255, 0.18);
          animation: floatOrb 7s ease-in-out infinite;
        }

        .orb-two {
          width: 230px;
          height: 230px;
          bottom: 80px;
          left: 80px;
          background: rgba(255, 0, 153, 0.18);
          animation: floatOrb 8s ease-in-out infinite reverse;
        }

        @keyframes floatOrb {
          0%, 100% {
            transform: translateY(0) scale(1);
          }

          50% {
            transform: translateY(-22px) scale(1.04);
          }
        }

        .home-scanline {
          position: absolute;
          top: 0;
          left: -25%;
          width: 35%;
          height: 2px;
          background: linear-gradient(90deg, transparent, #00f7ff, transparent);
          box-shadow: 0 0 16px #00f7ff;
          animation: homeScan 4.5s linear infinite;
          pointer-events: none;
        }

        @keyframes homeScan {
          0% {
            left: -30%;
          }

          100% {
            left: 120%;
          }
        }

        .hero-section,
        .section-shell,
        .features-grid,
        .homepage-footer {
          position: relative;
          z-index: 2;
          max-width: 1440px;
          margin-left: auto;
          margin-right: auto;
        }

        .hero-section {
          min-height: 620px;
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(360px, 0.95fr);
          align-items: center;
          gap: 54px;
        }

        .hero-content {
          max-width: 760px;
        }

        .badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 22px;
          padding: 10px 14px;
          border-radius: 999px;
          color: #00f7ff;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.4px;
          background: rgba(0, 247, 255, 0.08);
          border: 1px solid rgba(0, 247, 255, 0.24);
          box-shadow:
            0 0 18px rgba(0, 247, 255, 0.10),
            inset 0 0 10px rgba(255, 255, 255, 0.035);
        }

        .hero-title {
          margin: 0;
          font-size: clamp(44px, 6vw, 82px);
          line-height: 0.98;
          letter-spacing: -2.8px;
          font-weight: 900;
          color: #f5fbff;
          text-shadow: 0 0 24px rgba(0, 247, 255, 0.14);
        }

        .highlight {
          background: linear-gradient(90deg, #00f7ff, #7c5cff, #ff0099);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          filter: drop-shadow(0 0 18px rgba(0, 247, 255, 0.22));
        }

        .hero-subtitle {
          margin: 24px 0 0;
          max-width: 660px;
          color: rgba(219, 231, 255, 0.74);
          font-size: 18px;
          line-height: 1.75;
        }

        .hero-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          margin-top: 34px;
        }

        .btn-primary,
        .btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          min-height: 48px;
          padding: 0 20px;
          border-radius: 14px;
          font-size: 15px;
          font-weight: 800;
          text-decoration: none;
          transition: 0.25s ease;
          white-space: nowrap;
        }

        .btn-primary {
          color: #f2feff;
          background: linear-gradient(135deg, rgba(0, 247, 255, 0.26), rgba(0, 153, 255, 0.18));
          border: 1px solid rgba(0, 247, 255, 0.36);
          box-shadow:
            0 0 20px rgba(0, 247, 255, 0.16),
            inset 0 0 12px rgba(255, 255, 255, 0.05);
        }

        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow:
            0 0 28px rgba(0, 247, 255, 0.25),
            0 0 44px rgba(255, 0, 153, 0.08);
        }

        .btn-secondary {
          color: #dce8ff;
          background: rgba(255, 255, 255, 0.045);
          border: 1px solid rgba(255, 255, 255, 0.10);
        }

        .btn-secondary:hover {
          transform: translateY(-2px);
          background: rgba(0, 247, 255, 0.08);
          border-color: rgba(0, 247, 255, 0.22);
        }

        .hero-mini-stats {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 28px;
        }

        .mini-stat {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 9px 12px;
          border-radius: 12px;
          color: rgba(225, 238, 255, 0.82);
          background: rgba(255, 255, 255, 0.045);
          border: 1px solid rgba(255, 255, 255, 0.08);
          font-size: 13px;
        }

        .hero-visual {
          position: relative;
          min-height: 560px;
          display: grid;
          place-items: center;
        }

        .hologram-ring {
          position: absolute;
          border-radius: 999px;
          border: 1px solid rgba(0, 247, 255, 0.16);
          box-shadow: 0 0 30px rgba(0, 247, 255, 0.08);
          pointer-events: none;
        }

        .ring-one {
          width: 560px;
          height: 560px;
          animation: rotateRing 18s linear infinite;
        }

        .ring-two {
          width: 430px;
          height: 430px;
          border-color: rgba(255, 0, 153, 0.14);
          animation: rotateRing 14s linear infinite reverse;
        }

        @keyframes rotateRing {
          from {
            transform: rotate(0deg) scaleY(0.55);
          }

          to {
            transform: rotate(360deg) scaleY(0.55);
          }
        }

        .glass-card {
          background:
            linear-gradient(135deg, rgba(10, 16, 32, 0.82), rgba(6, 10, 22, 0.76)),
            radial-gradient(circle at top right, rgba(0, 247, 255, 0.10), transparent 34%),
            radial-gradient(circle at bottom left, rgba(255, 0, 153, 0.10), transparent 34%);
          border: 1px solid rgba(0, 247, 255, 0.18);
          box-shadow:
            0 0 0 1px rgba(255, 255, 255, 0.035) inset,
            0 0 30px rgba(0, 247, 255, 0.12),
            0 0 55px rgba(255, 0, 153, 0.08);
          backdrop-filter: blur(18px);
        }

        .visual-card {
          position: relative;
          width: min(100%, 580px);
          padding: 24px;
          border-radius: 28px;
          overflow: hidden;
        }

        .visual-card::before {
          content: "";
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(0, 255, 255, 0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 255, 255, 0.045) 1px, transparent 1px);
          background-size: 26px 26px;
          mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.6), transparent);
          pointer-events: none;
        }

        .visual-card-top {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 18px;
          margin-bottom: 14px;
        }

        .system-status {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
          color: #7dffcb;
          font-size: 13px;
          font-weight: 800;
        }

        .pulse-dot {
          width: 9px;
          height: 9px;
          border-radius: 999px;
          background: #39ff9f;
          box-shadow: 0 0 12px #39ff9f;
          animation: pulseDot 1s infinite;
        }

        @keyframes pulseDot {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }

          50% {
            transform: scale(1.35);
            opacity: 0.65;
          }
        }

        .visual-card h3 {
          margin: 0;
          font-size: 28px;
          color: #f5fbff;
          letter-spacing: -0.5px;
        }

        .map-chip {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 54px;
          height: 54px;
          border-radius: 16px;
          color: #00f7ff;
          background: rgba(0, 247, 255, 0.08);
          border: 1px solid rgba(0, 247, 255, 0.20);
          box-shadow: 0 0 20px rgba(0, 247, 255, 0.12);
          flex-shrink: 0;
        }

        .visual-desc {
          position: relative;
          z-index: 2;
          margin: 0 0 18px;
          color: rgba(220, 233, 255, 0.72);
          line-height: 1.6;
          font-size: 15px;
        }

        .metro-map-panel {
          position: relative;
          z-index: 2;
          border-radius: 22px;
          overflow: hidden;
          background: rgba(4, 9, 20, 0.64);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: inset 0 0 20px rgba(0, 247, 255, 0.04);
        }

        .metro-map-panel::after {
          content: "";
          position: absolute;
          inset: 0;
          background:
            linear-gradient(180deg, rgba(0, 247, 255, 0.08), transparent 25%, transparent 75%, rgba(255, 0, 153, 0.06));
          pointer-events: none;
        }

        .metro-map-image {
          display: block;
          width: 100%;
          height: auto;
          object-fit: cover;
        }

        .stats-row {
          position: relative;
          z-index: 2;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
          margin-top: 18px;
        }

        .stat-item {
          padding: 16px 12px;
          border-radius: 16px;
          text-align: center;
          background: rgba(255, 255, 255, 0.045);
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .stat-item strong {
          display: block;
          color: #ffffff;
          font-size: 26px;
          line-height: 1;
          text-shadow: 0 0 14px rgba(0, 247, 255, 0.18);
        }

        .stat-item span {
          display: block;
          margin-top: 7px;
          color: rgba(219, 231, 255, 0.68);
          font-size: 13px;
        }

        .floating-chip {
          position: absolute;
          z-index: 4;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 13px;
          border-radius: 14px;
          color: #e9fbff;
          background: rgba(8, 14, 28, 0.72);
          border: 1px solid rgba(0, 247, 255, 0.18);
          box-shadow: 0 0 22px rgba(0, 247, 255, 0.10);
          backdrop-filter: blur(14px);
          font-size: 13px;
          font-weight: 700;
        }

        .chip-one {
          top: 85px;
          right: 10px;
          animation: floatChip 4s ease-in-out infinite;
        }

        .chip-two {
          bottom: 85px;
          left: 0;
          animation: floatChip 5s ease-in-out infinite reverse;
        }

        @keyframes floatChip {
          0%, 100% {
            transform: translateY(0);
          }

          50% {
            transform: translateY(-12px);
          }
        }

        .section-shell {
          margin-top: 92px;
        }

        .section-kicker {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 14px;
          padding: 8px 12px;
          border-radius: 999px;
          color: #00f7ff;
          background: rgba(0, 247, 255, 0.075);
          border: 1px solid rgba(0, 247, 255, 0.18);
          font-size: 12px;
          font-weight: 900;
          letter-spacing: 0.4px;
        }

        .section-heading {
          display: grid;
          grid-template-columns: minmax(0, 0.9fr) minmax(280px, 0.65fr);
          gap: 28px;
          align-items: end;
          margin-bottom: 28px;
        }

        .section-title {
          margin: 0;
          color: #f5fbff;
          font-size: clamp(32px, 4vw, 54px);
          line-height: 1.04;
          letter-spacing: -1.5px;
        }

        .section-desc {
          margin: 0;
          color: rgba(219, 231, 255, 0.70);
          font-size: 16px;
          line-height: 1.7;
        }

        .proof-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
        }

        .proof-card {
          position: relative;
          min-height: 210px;
          padding: 22px;
          border-radius: 24px;
          overflow: hidden;
          background:
            linear-gradient(135deg, rgba(255, 255, 255, 0.055), rgba(255, 255, 255, 0.025)),
            radial-gradient(circle at top right, rgba(0, 247, 255, 0.11), transparent 35%);
          border: 1px solid rgba(255, 255, 255, 0.09);
          box-shadow: 0 18px 45px rgba(0, 0, 0, 0.22);
        }

        .proof-card::after {
          content: "";
          position: absolute;
          right: -40px;
          bottom: -44px;
          width: 130px;
          height: 130px;
          border-radius: 999px;
          background: rgba(0, 247, 255, 0.08);
          filter: blur(10px);
        }

        .proof-icon {
          position: relative;
          z-index: 2;
          width: 44px;
          height: 44px;
          display: grid;
          place-items: center;
          margin-bottom: 18px;
          border-radius: 15px;
          color: #00f7ff;
          background: rgba(0, 247, 255, 0.08);
          border: 1px solid rgba(0, 247, 255, 0.18);
        }

        .proof-value {
          position: relative;
          z-index: 2;
          margin: 0;
          font-size: 34px;
          line-height: 1;
          font-weight: 950;
          color: #ffffff;
          letter-spacing: -1px;
        }

        .proof-label {
          position: relative;
          z-index: 2;
          margin: 8px 0 10px;
          color: #7dffcb;
          font-size: 13px;
          font-weight: 900;
        }

        .proof-text {
          position: relative;
          z-index: 2;
          margin: 0;
          color: rgba(219, 231, 255, 0.66);
          line-height: 1.55;
          font-size: 14px;
        }

        .features-grid,
        .challenge-grid,
        .audience-grid,
        .innovation-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 22px;
        }

        .features-grid {
          margin-top: 84px;
        }

        .feature-card,
        .challenge-card,
        .audience-card,
        .innovation-card {
          position: relative;
          min-height: 220px;
          padding: 26px;
          border-radius: 24px;
          overflow: hidden;
          background:
            linear-gradient(135deg, rgba(10, 16, 32, 0.72), rgba(6, 10, 22, 0.68)),
            radial-gradient(circle at top right, rgba(0, 247, 255, 0.08), transparent 34%);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow:
            0 0 0 1px rgba(255, 255, 255, 0.025) inset,
            0 18px 48px rgba(0, 0, 0, 0.22);
          backdrop-filter: blur(16px);
          transition: 0.25s ease;
        }

        .feature-card::before,
        .challenge-card::before,
        .audience-card::before,
        .innovation-card::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background: linear-gradient(120deg, transparent, rgba(0, 247, 255, 0.10), transparent);
          opacity: 0;
          transition: 0.25s ease;
        }

        .feature-card:hover,
        .challenge-card:hover,
        .audience-card:hover,
        .innovation-card:hover {
          transform: translateY(-6px);
          border-color: rgba(0, 247, 255, 0.22);
          box-shadow:
            0 0 28px rgba(0, 247, 255, 0.12),
            0 24px 60px rgba(0, 0, 0, 0.30);
        }

        .feature-card:hover::before,
        .challenge-card:hover::before,
        .audience-card:hover::before,
        .innovation-card:hover::before {
          opacity: 1;
        }

        .feature-icon-wrap,
        .card-icon {
          position: relative;
          z-index: 2;
          width: 54px;
          height: 54px;
          display: grid;
          place-items: center;
          margin-bottom: 18px;
          border-radius: 17px;
          border: 1px solid rgba(255, 255, 255, 0.09);
        }

        .feature-icon,
        .card-icon svg {
          width: 27px;
          height: 27px;
        }

        .blue-glow {
          color: #00f7ff;
          background: rgba(0, 247, 255, 0.08);
          box-shadow: 0 0 22px rgba(0, 247, 255, 0.12);
        }

        .orange-glow {
          color: #ffb86c;
          background: rgba(255, 184, 108, 0.08);
          box-shadow: 0 0 22px rgba(255, 184, 108, 0.12);
        }

        .green-glow {
          color: #39ff9f;
          background: rgba(57, 255, 159, 0.08);
          box-shadow: 0 0 22px rgba(57, 255, 159, 0.12);
        }

        .purple-glow {
          color: #b8a4ff;
          background: rgba(124, 92, 255, 0.10);
          box-shadow: 0 0 22px rgba(124, 92, 255, 0.12);
        }

        .feature-card h3,
        .challenge-card h3,
        .audience-card h3,
        .innovation-card h3 {
          position: relative;
          z-index: 2;
          margin: 0 0 12px;
          color: #f5fbff;
          font-size: 21px;
        }

        .feature-card p,
        .challenge-card p,
        .audience-card p,
        .innovation-card p {
          position: relative;
          z-index: 2;
          margin: 0;
          color: rgba(219, 231, 255, 0.70);
          line-height: 1.65;
          font-size: 15px;
        }

        .solution-panel {
          display: grid;
          grid-template-columns: 0.85fr 1.15fr;
          gap: 22px;
          align-items: stretch;
        }

        .solution-main {
          position: relative;
          padding: 30px;
          border-radius: 28px;
          overflow: hidden;
          background:
            linear-gradient(135deg, rgba(0, 247, 255, 0.10), rgba(255, 0, 153, 0.06)),
            rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(0, 247, 255, 0.16);
          box-shadow: 0 24px 70px rgba(0, 0, 0, 0.28);
        }

        .solution-main h3 {
          margin: 0 0 14px;
          font-size: clamp(28px, 3vw, 46px);
          line-height: 1.05;
          letter-spacing: -1.1px;
          color: #ffffff;
        }

        .solution-main p {
          margin: 0;
          color: rgba(219, 231, 255, 0.72);
          line-height: 1.75;
          font-size: 16px;
        }

        .solution-signal {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 28px;
          padding: 16px;
          border-radius: 18px;
          background: rgba(0, 0, 0, 0.18);
          border: 1px solid rgba(125, 255, 203, 0.18);
          color: #7dffcb;
          font-weight: 900;
        }

        .solution-flow {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .flow-card {
          position: relative;
          padding: 22px;
          border-radius: 22px;
          background: rgba(255, 255, 255, 0.045);
          border: 1px solid rgba(255, 255, 255, 0.085);
          overflow: hidden;
        }

        .flow-card::after {
          content: attr(data-step);
          position: absolute;
          right: 16px;
          top: 12px;
          color: rgba(255, 255, 255, 0.06);
          font-size: 56px;
          font-weight: 950;
          line-height: 1;
        }

        .flow-icon {
          position: relative;
          z-index: 2;
          width: 44px;
          height: 44px;
          display: grid;
          place-items: center;
          margin-bottom: 16px;
          border-radius: 15px;
          color: #00f7ff;
          background: rgba(0, 247, 255, 0.08);
          border: 1px solid rgba(0, 247, 255, 0.18);
        }

        .flow-card h3 {
          position: relative;
          z-index: 2;
          margin: 0 0 10px;
          color: #ffffff;
          font-size: 19px;
        }

        .flow-card p {
          position: relative;
          z-index: 2;
          margin: 0;
          color: rgba(219, 231, 255, 0.68);
          line-height: 1.6;
          font-size: 14px;
        }

        .tech-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .tech-card {
          padding: 24px;
          border-radius: 24px;
          background: rgba(255, 255, 255, 0.045);
          border: 1px solid rgba(255, 255, 255, 0.085);
          box-shadow: 0 18px 48px rgba(0, 0, 0, 0.18);
        }

        .tech-top {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 18px;
        }

        .tech-top span {
          width: 44px;
          height: 44px;
          display: grid;
          place-items: center;
          border-radius: 15px;
          color: #00f7ff;
          background: rgba(0, 247, 255, 0.08);
          border: 1px solid rgba(0, 247, 255, 0.18);
        }

        .tech-top h3 {
          margin: 0;
          color: #ffffff;
          font-size: 20px;
        }

        .tech-card ul {
          display: grid;
          gap: 10px;
          padding: 0;
          margin: 0;
          list-style: none;
        }

        .tech-card li {
          display: flex;
          align-items: center;
          gap: 9px;
          color: rgba(219, 231, 255, 0.72);
          font-size: 14px;
        }

        .tech-card li::before {
          content: "";
          width: 7px;
          height: 7px;
          border-radius: 999px;
          background: #39ff9f;
          box-shadow: 0 0 10px rgba(57, 255, 159, 0.8);
          flex-shrink: 0;
        }

        .innovation-number {
          position: relative;
          z-index: 2;
          display: inline-flex;
          margin-bottom: 18px;
          color: rgba(0, 247, 255, 0.78);
          font-size: 42px;
          font-weight: 950;
          line-height: 1;
        }

        .roadmap {
          position: relative;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .roadmap-card {
          position: relative;
          padding: 24px;
          border-radius: 24px;
          background:
            linear-gradient(135deg, rgba(0, 247, 255, 0.07), rgba(255, 255, 255, 0.035));
          border: 1px solid rgba(255, 255, 255, 0.09);
          overflow: hidden;
        }

        .roadmap-card::before {
          content: "";
          position: absolute;
          top: 32px;
          left: 24px;
          width: 12px;
          height: 12px;
          border-radius: 999px;
          background: #00f7ff;
          box-shadow: 0 0 18px #00f7ff;
        }

        .roadmap-card h3,
        .roadmap-card p,
        .roadmap-time {
          position: relative;
          z-index: 2;
          padding-left: 30px;
        }

        .roadmap-time {
          display: block;
          color: #7dffcb;
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 0.4px;
          margin-bottom: 12px;
        }

        .roadmap-card h3 {
          margin: 0 0 10px;
          color: #ffffff;
          font-size: 22px;
        }

        .roadmap-card p {
          margin: 0;
          color: rgba(219, 231, 255, 0.68);
          line-height: 1.65;
          font-size: 14.5px;
        }

        .cta-section {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 24px;
          align-items: center;
          padding: 32px;
          border-radius: 30px;
          background:
            radial-gradient(circle at 15% 30%, rgba(0, 247, 255, 0.16), transparent 32%),
            radial-gradient(circle at 85% 70%, rgba(255, 0, 153, 0.13), transparent 30%),
            linear-gradient(135deg, rgba(255, 255, 255, 0.07), rgba(255, 255, 255, 0.03));
          border: 1px solid rgba(0, 247, 255, 0.16);
          box-shadow: 0 24px 70px rgba(0, 0, 0, 0.28);
        }

        .cta-section h2 {
          margin: 0 0 12px;
          color: #ffffff;
          font-size: clamp(28px, 4vw, 50px);
          line-height: 1.05;
          letter-spacing: -1.2px;
        }

        .cta-section p {
          max-width: 820px;
          margin: 0;
          color: rgba(219, 231, 255, 0.72);
          line-height: 1.7;
          font-size: 16px;
        }

        .homepage-footer {
          margin-top: 88px;
          padding: 34px 0 8px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
        }

        .footer-grid {
          display: grid;
          grid-template-columns: 1.05fr 0.85fr 0.8fr;
          gap: 32px;
        }

        .footer-brand h2 {
          margin: 0 0 12px;
          color: #ffffff;
          font-size: 30px;
          letter-spacing: -0.8px;
        }

        .footer-brand p,
        .footer-col p {
          margin: 0;
          color: rgba(219, 231, 255, 0.66);
          line-height: 1.7;
          font-size: 14.5px;
        }

        .footer-col h3 {
          margin: 0 0 14px;
          color: #f5fbff;
          font-size: 16px;
        }

        .footer-list {
          display: grid;
          gap: 9px;
          padding: 0;
          margin: 0;
          list-style: none;
        }

        .footer-list li {
          display: flex;
          gap: 8px;
          color: rgba(219, 231, 255, 0.68);
          font-size: 14px;
          line-height: 1.5;
        }

        .footer-list li svg {
          color: #39ff9f;
          flex-shrink: 0;
          margin-top: 2px;
        }

        .footer-bottom {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          margin-top: 34px;
          padding-top: 18px;
          border-top: 1px solid rgba(255, 255, 255, 0.07);
          color: rgba(219, 231, 255, 0.52);
          font-size: 13px;
        }

        @media (max-width: 1180px) {
          .homepage-container {
            padding: 32px;
          }

          .hero-section {
            grid-template-columns: 1fr;
            gap: 44px;
            min-height: auto;
          }

          .hero-visual {
            min-height: auto;
          }

          .proof-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .solution-panel {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 900px) {
          .homepage-container {
            padding: 28px;
          }

          .hero-title {
            letter-spacing: -1.8px;
          }

          .hero-subtitle {
            font-size: 17px;
          }

          .section-heading,
          .cta-section,
          .footer-grid {
            grid-template-columns: 1fr;
          }

          .features-grid,
          .challenge-grid,
          .audience-grid,
          .innovation-grid,
          .tech-grid,
          .roadmap {
            grid-template-columns: 1fr;
          }

          .feature-card,
          .challenge-card,
          .audience-card,
          .innovation-card {
            min-height: auto;
          }
        }

        @media (max-width: 640px) {
          .homepage-container {
            padding: 20px;
          }

          .badge {
            font-size: 11px;
            letter-spacing: 0.2px;
            padding: 9px 12px;
          }

          .hero-title {
            font-size: 42px;
            letter-spacing: -1.4px;
            line-height: 1.04;
          }

          .hero-subtitle {
            margin-top: 18px;
            font-size: 15.5px;
            line-height: 1.65;
          }

          .hero-actions {
            align-items: stretch;
            margin-top: 26px;
          }

          .btn-primary,
          .btn-secondary {
            width: 100%;
            white-space: normal;
            text-align: center;
          }

          .mini-stat {
            flex: 1 1 100%;
            justify-content: center;
          }

          .visual-card {
            width: 100%;
            padding: 20px;
            border-radius: 22px;
          }

          .visual-card h3 {
            font-size: 23px;
          }

          .metro-map-panel {
            border-radius: 18px;
          }

          .stats-row,
          .proof-grid,
          .solution-flow {
            grid-template-columns: 1fr;
          }

          .floating-chip,
          .ring-one,
          .ring-two {
            display: none;
          }

          .features-grid {
            margin-top: 56px;
            gap: 16px;
          }

          .section-shell {
            margin-top: 64px;
          }

          .feature-card,
          .challenge-card,
          .audience-card,
          .innovation-card,
          .proof-card,
          .tech-card,
          .roadmap-card {
            padding: 22px;
            border-radius: 20px;
          }

          .cta-section {
            padding: 24px;
            border-radius: 24px;
          }

          .footer-bottom {
            flex-direction: column;
          }
        }

        @media (max-width: 420px) {
          .homepage-container {
            padding: 16px;
          }

          .hero-title {
            font-size: 36px;
          }

          .hero-subtitle {
            font-size: 14.5px;
          }

          .visual-card h3 {
            font-size: 21px;
          }

          .stat-item strong {
            font-size: 24px;
          }

          .section-title {
            font-size: 30px;
          }
        }
      `}</style>

      <div className="homepage-container">
        <div className="home-bg-grid" />
        <div className="home-bg-orb orb-one" />
        <div className="home-bg-orb orb-two" />
        <div className="home-scanline" />

        <section className="hero-section">
          <div className="hero-content">
         

            <h1 className="hero-title">
              Bakı Metropoliteni üçün <br />
              <span className="highlight">Rəqəmsal Əkiz</span>
            </h1>

            <p className="hero-subtitle">
              Süni intellektlə dəstəklənən real vaxt analitikası, 15 dəqiqəlik
              sərnişin sıxlığı proqnozu, dinamik qatar intervalı və operator
              tövsiyələri ilə Bakı metrosunu daha ağıllı, səmərəli və təhlükəsiz edin.
            </p>

            <div className="hero-actions">
              <Link to="/dashboard" className="btn-primary">
                <span>İdarə Panelinə Keç</span>
                <ArrowRight size={18} />
              </Link>

              <Link to="/2_5dmodel" className="btn-secondary">
                <Map size={18} />
                <span>2.5D Modelə Bax</span>
              </Link>
            </div>

            <div className="hero-mini-stats">
              <div className="mini-stat">
                <Radio size={15} />
                <span>{loading ? 'Canlı data' : `${metrics.eventCount} hadisə`}</span>
              </div>

              <div className="mini-stat">
                <Zap size={15} />
                <span>{metrics.actionCount || 0} operator tədbiri</span>
              </div>

              <div className="mini-stat">
                <Activity size={15} />
                <span>{metrics.stationCount} stansiya</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hologram-ring ring-one" />
            <div className="hologram-ring ring-two" />

            <div className="glass-card visual-card">
              <div className="visual-card-top">
                <div>
                  <div className="system-status">
                    <span className="pulse-dot" />
                    <span>{error ? 'Backend bağlantısı yoxdur' : loading ? 'Sistem yoxlanılır' : 'Sistem aktivdir'}</span>
                  </div>

                  <h3>Metro Neural Core</h3>
                </div>

                <div className="map-chip">
                  <Map size={24} />
                </div>
              </div>

              <p className="visual-desc">
                {metrics.busiest
                  ? `${formatStation(metrics.busiest.station_id)} üzrə platforma yükü ${fmtPct(metrics.busiest.platform_load || 0)} səviyyəsindədir.`
                  : 'Backend məlumatları operator panelinə real vaxtda ötürülür.'}
              </p>

              <div className="metro-map-panel">
                <img
                  src={bakuMetroMap}
                  alt="Bakı metro xəritəsi"
                  className="metro-map-image"
                />
              </div>

              <div className="stats-row">
                <div className="stat-item">
                  <strong>{metrics.stationCount}</strong>
                  <span>Stansiya</span>
                </div>

                <div className="stat-item">
                  <strong>{metrics.eventCount}</strong>
                  <span>Hadisə</span>
                </div>

                <div className="stat-item">
                  <strong>{metrics.actionCount || 0}</strong>
                  <span>Tədbir</span>
                </div>
              </div>
            </div>

            <div className="floating-chip chip-one">
              <Gauge size={15} />
              <span>Sıxlıq: {metrics.avgLoad ? fmtPct(metrics.avgLoad) : 'Normal'}</span>
            </div>

            <div className="floating-chip chip-two">
              <Activity size={15} />
              <span>Süni intellekt analizi: {loading ? 'Yüklənir' : 'Aktiv'}</span>
            </div>
          </div>
        </section>

        <section className="section-shell">
          <div className="section-heading">
            <div>
              <div className="section-kicker">
                <Target size={14} />
                <span>Əsas göstəricilər</span>
              </div>

              <h2 className="section-title">Layİhənİn ölçülə bİlən əsas göstərİcİlərİ</h2>
            </div>

            <p className="section-desc">
              Bu bölmə problemin miqyasını, texniki məhdudiyyəti və həllin ölçülə bilən
              təsirini aydın şəkildə göstərir.
            </p>
          </div>

          <div className="proof-grid">
            {proofStats.map(item => {
              const Icon = item.icon

              return (
                <div className="proof-card" key={item.label}>
                  <div className="proof-icon">
                    <Icon size={23} />
                  </div>

                  <p className="proof-value">{item.value}</p>
                  <p className="proof-label">{item.label}</p>
                  <p className="proof-text">{item.text}</p>
                </div>
              )
            })}
          </div>
        </section>

        <section className="features-grid">
          <div className="feature-card">
            <div className="feature-icon-wrap blue-glow">
              <Activity className="feature-icon" />
            </div>

            <h3>Real Vaxt Monitorinqi</h3>

            <p>
              Canlı sərnişin yükləri, qatar mövqeləri və platforma sıxlığı
              operator üçün anında vizuallaşdırılır.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon-wrap orange-glow">
              <ShieldAlert className="feature-icon" />
            </div>

            <h3>Proqnozlaşdırıcı Anomaliyalar</h3>

            <p>
              Sıxlıq, gecikmə və sistem xətalarının qarşısını almaq üçün
              süni intellekt əsaslı xəbərdarlıq mexanizmi.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon-wrap green-glow">
              <Cpu className="feature-icon" />
            </div>

            <h3>Avtomatlaşdırılmış Əməliyyatlar</h3>

            <p>
              Gözlənilməz hallarda operatora dərhal ağıllı qərar təklifləri
              təqdim edən idarəetmə sistemi.
            </p>
          </div>
        </section>

        <section className="section-shell">
          <div className="section-heading">
            <div>
              <div className="section-kicker">
                <ShieldAlert size={14} />
                <span>Problem</span>
              </div>

              <h2 className="section-title">Metroda sıxlıq gec aşkarlananda qərar da gecİkİr</h2>
            </div>

            <p className="section-desc">
              Həllimiz pik saatlarda platforma yığılmasını əvvəlcədən görmək,
              qeyri-pik saatlarda isə resurs istifadəsini optimallaşdırmaq üçün hazırlanıb.
            </p>
          </div>

          <div className="challenge-grid">
            {challengeCards.map((item, index) => {
              const Icon = item.icon
              const glow = index === 0 ? 'orange-glow' : index === 1 ? 'blue-glow' : 'green-glow'

              return (
                <div className="challenge-card" key={item.title}>
                  <div className={`card-icon ${glow}`}>
                    <Icon />
                  </div>

                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              )
            })}
          </div>
        </section>

        <section className="section-shell">
          <div className="section-heading">
            <div>
              <div className="section-kicker">
                <BrainCircuit size={14} />
                <span>Həll yolu</span>
              </div>

              <h2 className="section-title">Data toplanır, model analİz edİr, dİspetçer qərar verİr</h2>
            </div>

            <p className="section-desc">
              Sistem sərnişin axınını simulyasiya edir, sıxlıq riskini əvvəlcədən bildirir
              və operatora praktiki müdaxilə variantları göstərir.
            </p>
          </div>

          <div className="solution-panel">
            <div className="solution-main">
              <h3>15 dəqiqə əvvəl xəbərdar edən metro sistemi</h3>

              <p>
                “Elmlər Akademiyasında 15 dəqiqə sonra sıxlıq gözlənilir” tipli
                xəbərdarlıqlar operatorun qərarını gecikmədən verməsinə kömək edir.
                Sistem yalnız problem göstərmir, həm də qatar intervalını dəyişmək,
                giriş axınını tənzimləmək və vaqon bölgüsünü optimallaşdırmaq üçün
                tövsiyələr yaradır.
              </p>

              <div className="solution-signal">
                <BellRing size={20} />
                <span>Real-time xəbərdarlıq + əməliyyat tövsiyəsi</span>
              </div>
            </div>

            <div className="solution-flow">
              {solutionFlow.map(item => {
                const Icon = item.icon

                return (
                  <div className="flow-card" key={item.step} data-step={item.step}>
                    <div className="flow-icon">
                      <Icon size={22} />
                    </div>

                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <section className="section-shell">
          <div className="section-heading">
            <div>
              <div className="section-kicker">
                <Users size={14} />
                <span>Təsir sahəsi</span>
              </div>

              <h2 className="section-title">Bu sİstemdən sərnİşİn də, dİspetçer də, İdarəetmə də faydalanır</h2>
            </div>

            <p className="section-desc">
              Məqsəd sadəcə dashboard qurmaq deyil; məqsəd metronun əməliyyat qərarlarını
              daha sürətli, daha ölçülə bilən və daha səmərəli etməkdir.
            </p>
          </div>

          <div className="audience-grid">
            {audienceCards.map((item, index) => {
              const Icon = item.icon
              const glow = index === 0 ? 'green-glow' : index === 1 ? 'blue-glow' : 'purple-glow'

              return (
                <div className="audience-card" key={item.title}>
                  <div className={`card-icon ${glow}`}>
                    <Icon />
                  </div>

                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              )
            })}
          </div>
        </section>

        <section className="section-shell">
          <div className="section-heading">
            <div>
              <div className="section-kicker">
                <PlugZap size={14} />
                <span>Texnologiya</span>
              </div>

              <h2 className="section-title">Backend-ready arxİtektura: data, model və dashboard bİr axında</h2>
            </div>

            <p className="section-desc">
              Sistem yalnız vizual konsept deyil: arxasında real data mənbələri,
              emal modeli və REST API ilə çalışan idarəetmə paneli dayanır.
            </p>
          </div>

          <div className="tech-grid">
            {techStack.map(item => {
              const Icon = item.icon

              return (
                <div className="tech-card" key={item.title}>
                  <div className="tech-top">
                    <span>
                      <Icon size={22} />
                    </span>

                    <h3>{item.title}</h3>
                  </div>

                  <ul>
                    {item.items.map(tech => (
                      <li key={tech}>{tech}</li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </section>

        <section className="section-shell">
          <div className="section-heading">
            <div>
              <div className="section-kicker">
                <Layers3 size={14} />
                <span>İnnovativlik</span>
              </div>

              <h2 className="section-title">Həllİn fərqləndİrİcİ tərəflərİ</h2>
            </div>

            <p className="section-desc">
              Sistem Bakı Metrosunun real əməliyyat ehtiyacına fokuslanır:
              data inteqrasiyası, proqnoz və dispetçer qərarını birləşdirir.
            </p>
          </div>

          <div className="innovation-grid">
            {innovationItems.map(item => (
              <div className="innovation-card" key={item.number}>
                <span className="innovation-number">{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section-shell">
          <div className="section-heading">
            <div>
              <div className="section-kicker">
                <CalendarDays size={14} />
                <span>Yol xəritəsi</span>
              </div>

              <h2 className="section-title">Pİlotdan tam mİqyasa gedən tətbİq planı</h2>
            </div>

            <p className="section-desc">
              Layihə 2–3 stansiyada pilot olaraq başlaya, sonra xətt və stansiya miqyasında
              genişlənərək tam metro ekosisteminə inteqrasiya oluna bilər.
            </p>
          </div>

          <div className="roadmap">
            {roadmap.map(item => (
              <div className="roadmap-card" key={item.time}>
                <span className="roadmap-time">{item.time}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section-shell">
          <div className="cta-section">
            <div>
              <h2>Əsas mesaj: Metro özü sıxlığı əvvəlcədən görür.</h2>

              <p>
                Bakı MetroVerse real vaxt datasını rəqəmsal əkiz modelinə çevirir,
                sıxlıq riskini əvvəlcədən proqnozlaşdırır və dispetçerə ölçülə bilən
                qərar təklifləri verir. Nəticə: daha rahat sərnişin axını, daha effektiv
                qatar intervalı və daha ağıllı metro idarəetməsi.
              </p>
            </div>

            <Link to="/dashboard" className="btn-primary">
              <span>Canlı Dashboard</span>
              <ArrowRight size={18} />
            </Link>
          </div>
        </section>

        <footer className="homepage-footer">
          <div className="footer-grid">
            <div className="footer-brand">
              <h2>Bakı MetroVerse</h2>

              <p>
                Dərnəgül komandası tərəfindən hazırlanmış rəqəmsal əkiz konsepti:
                sərnişin sıxlığı həlli, dinamik qatar intervalı və real-time operator qərar sistemi.
              </p>
            </div>

            <div className="footer-col">
              <h3>Demo fokusları</h3>

              <ul className="footer-list">
                <li>
                  <CheckCircle2 size={15} />
                  <span>15 dəqiqəlik sərnişin axını proqnozu</span>
                </li>

                <li>
                  <CheckCircle2 size={15} />
                  <span>Platforma sıxlığı və anomaliya xəbərdarlıqları</span>
                </li>

                <li>
                  <CheckCircle2 size={15} />
                  <span>Dinamik qatar intervalı tövsiyələri</span>
                </li>

                <li>
                  <CheckCircle2 size={15} />
                  <span>2.5D / 3D metro vizuallaşdırması</span>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h3>Komanda</h3>

              <ul className="footer-list">
                {team.map(member => (
                  <li key={member}>
                    <CheckCircle2 size={15} />
                    <span>{member}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>Metro Hackathon · Dərnəgül komandası</span>
            <span>Rəqəmsal əkiz · Sıxlıq proqnozu · Dinamik interval</span>
          </div>
        </footer>
      </div>
    </>
  )
}