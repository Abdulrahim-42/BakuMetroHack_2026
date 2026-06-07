import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from './components/Header.jsx'
import NetworkStatus from './components/NetworkStatus.jsx'
import EventsFeed from './components/EventsFeed.jsx'
import LineView from './components/LineView.jsx'
import { getDemoTimestamp, minutesToTimestamp, timestampToMinutes } from './utils.js'

export default function App() {
  const navigate = useNavigate()
  // 'live' | 'setup' | 'running'
  const [mode, setMode]                   = useState('live')
  const [demoPickedMinutes, setDemoPickedMinutes] = useState(480)
  const [demoElapsedSeconds, setDemoElapsedSeconds] = useState(0)
  const [dataTs, setDataTs]               = useState(getDemoTimestamp)
  const [projections, setProjections]     = useState({}) // stationId → projected snapshot

  // Live mode: advance dataTs every real minute
  useEffect(() => {
    if (mode !== 'live') return
    const id = setInterval(() => setDataTs(getDemoTimestamp()), 60_000)
    return () => clearInterval(id)
  }, [mode])

  // Demo running: tick every second
  useEffect(() => {
    if (mode !== 'running') return
    const id = setInterval(() => setDemoElapsedSeconds(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [mode])

  // Update dataTs every time we cross a 15-min boundary in demo
  const demoTotalSeconds  = demoPickedMinutes * 60 + demoElapsedSeconds
  const demoBinMinutes    = Math.floor(Math.floor(demoTotalSeconds / 60) / 15) * 15
  useEffect(() => {
    if (mode !== 'running') return
    setDataTs(minutesToTimestamp(demoBinMinutes))
  }, [demoBinMinutes, mode])

  function enterSetup() {
    setMode('setup')
    setDemoPickedMinutes(timestampToMinutes(getDemoTimestamp()))
  }

  function startDemo() {
    setDemoElapsedSeconds(0)
    setDataTs(minutesToTimestamp(demoPickedMinutes))
    setMode('running')
  }

  function exitToLive() {
    setMode('live')
    setDataTs(getDemoTimestamp())
  }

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
        view="panel"
      />
      <main className="main">
        <div className="row-main">
          <EventsFeed timestamp={dataTs} onActionApplied={(stationId, snap, horizonMinutes, neighborProjections = []) => {
            if (!snap) {
              setProjections(p => { const n = { ...p }; delete n[stationId]; return n })
            } else {
              setProjections(p => {
                const prev           = p[stationId]
                const prevFactor     = prev?.effect_factor ?? 1
                const marginalFactor = snap.effect_factor ?? 1
                const cumulative     = prevFactor * marginalFactor
                const updated        = { ...p, [stationId]: { ...snap, horizon: horizonMinutes, effect_factor: cumulative } }
                for (const { stationId: nid, snap: nsnap } of neighborProjections) {
                  updated[nid] = { ...nsnap, horizon: 15, effect_factor: nsnap.effect_factor ?? 1 }
                }
                return updated
              })
            }
          }} />
          <NetworkStatus timestamp={dataTs} projections={projections} />
        </div>
        <LineView timestamp={dataTs} />
      </main>
    </div>
  )
}
