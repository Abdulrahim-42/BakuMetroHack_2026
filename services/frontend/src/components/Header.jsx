import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { formatSecondsToTime } from '../utils.js'
import metroLogo from '../assets/metro-logo.png'
import './Header.css'
import {
  LayoutDashboard,
  ScanSearch,
  Boxes,
  Radio,
  Play,
  PauseCircle,
  Clock3,
  CalendarDays,
  Orbit
} from 'lucide-react'

function MetroLogo() {
  return (
    <Link to="/" className="metro-logo-wrap">
      <div className="metro-logo-glow" />
      <img
        src={metroLogo}
        alt="Baku Metro Logo"
        className="metro-logo"
      />
    </Link>
  )
}

export default function Header({
  clock,
  mode,
  demoPickedMinutes,
  demoTotalSeconds,
  onPickMinutes,
  onEnterSetup,
  onStartDemo,
  onExitToLive,
  view,
  onToggleView
}) {
  const [liveTime, setLiveTime] = useState(new Date())

  useEffect(() => {
    if (mode !== 'live') return
    const id = setInterval(() => setLiveTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [mode])

  const currentDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })

  return (
    <header className="header cyber-header">
      <div className="header-bg-grid" />
      <div className="header-bg-line" />

      <div className="header-left">
        <MetroLogo />

        <div className="header-title">
          <div className="title-topline">
            <Orbit size={14} />
            <span>NEURAL TRANSIT CONTROL</span>
          </div>
          <h1>MetroBAKU Digital Twin</h1>
          <p>Baku Metro Operator Dashboard</p>
        </div>
      </div>

      <div className="header-nav cyber-nav">
        <Link
          to="/dashboard"
          className={`cyber-nav-btn ${view === 'panel' ? 'active' : ''}`}
          style={{ textDecoration: 'none' }}
        >
          <LayoutDashboard size={17} />
          <span>Dashboard</span>
        </Link>

        <Link
          to="/2_5dmodel"
          className={`cyber-nav-btn ${view === '2.5d' ? 'active' : ''}`}
          style={{ textDecoration: 'none' }}
        >
          <ScanSearch size={17} />
          <span>2.5D Model</span>
        </Link>

        <Link
          to="/3dmodel"
          className={`cyber-nav-btn ${view === '3d' ? 'active' : ''}`}
          style={{ textDecoration: 'none' }}
        >
          <Boxes size={17} />
          <span>3D Model</span>
        </Link>
      </div>

      <div className="header-right">
        <div className="header-date cyber-info-chip">
          <CalendarDays size={15} />
          <span>{currentDate}</span>
        </div>

        {mode === 'live' && (
          <>
            <div className="live-badge cyber-live">
              <span className="live-dot" />
              <Radio size={14} />
              <span>LIVE</span>
            </div>

            <div className="header-clock cyber-clock">
              <Clock3 size={15} />
              <span>{(clock || liveTime).toLocaleTimeString('en-GB')}</span>
            </div>

            <button className="cyber-action-btn" onClick={onEnterSetup}>
              <Play size={15} />
              <span>Demo</span>
            </button>
          </>
        )}

        {mode === 'setup' && (
          <>
            <div className="demo-badge cyber-demo">⏩ DEMO SETUP</div>

            <div className="cyber-time-picker">
              <span className="cyber-picker-label">Start time</span>

              <input
                type="text"
                maxLength={2}
                placeholder="HH"
                defaultValue={String(Math.floor(demoPickedMinutes / 60)).padStart(2, '0')}
                onKeyPress={e => { if (!/\d/.test(e.key)) e.preventDefault() }}
                onBlur={e => {
                  const h = Math.min(23, Math.max(0, parseInt(e.target.value) || 0))
                  e.target.value = String(h).padStart(2, '0')
                  onPickMinutes(h * 60 + (demoPickedMinutes % 60))
                }}
                className="cyber-time-input"
              />

              <span className="cyber-time-sep">:</span>

              <input
                type="text"
                maxLength={2}
                placeholder="MM"
                defaultValue={String(demoPickedMinutes % 60).padStart(2, '0')}
                onKeyPress={e => { if (!/\d/.test(e.key)) e.preventDefault() }}
                onBlur={e => {
                  const m = Math.min(59, Math.max(0, parseInt(e.target.value) || 0))
                  e.target.value = String(m).padStart(2, '0')
                  onPickMinutes(Math.floor(demoPickedMinutes / 60) * 60 + m)
                }}
                className="cyber-time-input"
              />
            </div>

            <button className="cyber-action-btn" onClick={onStartDemo}>
              <Play size={15} />
              <span>Start</span>
            </button>

            <button className="cyber-secondary-btn" onClick={onExitToLive}>
              <Radio size={14} />
              <span>Live</span>
            </button>
          </>
        )}

        {mode === 'running' && (
          <>
            <div className="demo-badge cyber-demo">⏩ DEMO RUNNING</div>

            <div className="header-clock cyber-clock demo-clock">
              <Clock3 size={15} />
              <span>{formatSecondsToTime(demoTotalSeconds)}</span>
            </div>

            <button className="cyber-action-btn" onClick={onEnterSetup}>
              <PauseCircle size={15} />
              <span>Change time</span>
            </button>

            <button className="cyber-secondary-btn" onClick={onExitToLive}>
              <Radio size={14} />
              <span>Live</span>
            </button>
          </>
        )}
      </div>
    </header>
  )
}
