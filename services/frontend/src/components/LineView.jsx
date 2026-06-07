import { useState, useEffect, useCallback } from 'react'
import { fetchNetworkSnapshot } from '../api.js'
import { formatStation, loadColor, fmtPct } from '../utils.js'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const LINE_COLORS = {
  red:             '#D52B1E',
  green:           '#3DAA4C',
  red_green_shared:'#E87722',
  branch_bakmil:   '#3DAA4C',
  light_green:     '#8DC63F',
  purple:          '#7B2D8B',
}

const LINE_ORDER = ['red', 'red_green_shared', 'green', 'branch_bakmil', 'light_green', 'purple']

export default function LineView({ timestamp }) {
  const [open, setOpen]         = useState(false)
  const [lines, setLines]       = useState({})
  const [snapshots, setSnapshots] = useState({})
  const [loading, setLoading]   = useState(false)
  const [updated, setUpdated]   = useState(null)

  const refresh = useCallback(() => {
    setLoading(true)
    Promise.all([
      fetch(`${BASE}/lines`).then(r => r.json()),
      fetchNetworkSnapshot(timestamp),
    ])
      .then(([linesData, networkData]) => {
        setLines(linesData.lines || {})
        const snaps = {}
        for (const s of networkData.stations || []) snaps[s.station_id] = s
        setSnapshots(snaps)
        setUpdated(new Date())
      })
      .finally(() => setLoading(false))
  }, [timestamp])

  useEffect(() => { if (open) refresh() }, [refresh, open])

  return (
    <section className="section">
      <div className="section-header" style={{ cursor: 'pointer' }} onClick={() => setOpen(o => !o)}>
        <span className="section-title">Metro Lines {open ? '▲' : '▼'}</span>
        {open && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }} onClick={e => e.stopPropagation()}>
            {updated && <span className="last-updated">{updated.toLocaleTimeString()}</span>}
            {loading ? <span className="spinner" /> : (
              <button className="btn btn-sm" onClick={refresh}>Refresh</button>
            )}
          </div>
        )} 
      </div>
      {open && (
        <div className="section-body line-view-body">
          {LINE_ORDER.filter(id => lines[id]).map(id => (
            <LineRow
              key={id}
              lineId={id}
              line={lines[id]}
              color={LINE_COLORS[id] || '#6b82a0'}
              snapshots={snapshots}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function LineRow({ line, color, snapshots }) {
  return (
    <div className="line-row">
      <div className="line-label">
        <div className="line-color-bar" style={{ background: color }} />
        <span className="line-title" style={{ color }}>{line.title}</span>
      </div>
      <div className="line-track-wrap">
        <div className="line-rail" style={{ background: color }} />
        {line.stations.map(stationId => {
          const snap   = snapshots[stationId]
          const load   = snap?.platform_load ?? null
          const lcolor = load != null ? loadColor(load) : 'var(--border)'
          const alert  = load != null && load >= 0.40

          return (
            <div key={stationId} className="line-station">
              <div
                className={`line-dot${alert ? ' line-dot-alert' : ''}`}
                style={{ borderColor: lcolor, background: alert ? lcolor : 'var(--surface)' }}
              >
                {alert && (
                  <span className="line-dot-pct" style={{ color: alert ? '#fff' : lcolor }}>
                    {Math.round(load * 100)}
                  </span>
                )}
              </div>
              <span className="line-station-name">{formatStation(stationId)}</span>
              {load != null && (
                <span className="line-station-load" style={{ color: lcolor }}>
                  {fmtPct(load)}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
