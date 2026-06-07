import { useState, useEffect } from 'react'
import { fetchStations, fetchOperatorActions, applyAction } from '../api.js'
import { formatStation, loadColor, fmtPct } from '../utils.js'

export default function OperatorActions({ timestamp }) {
  const [stations, setStations]   = useState([])
  const [actions, setActions]     = useState({})
  const [station, setStation]     = useState('')
  const [actionId, setActionId]   = useState('')
  const [value, setValue]         = useState('0.25')
  const [applying, setApplying]   = useState(false)
  const [result, setResult]       = useState(null)
  const [error, setError]         = useState(null)

  useEffect(() => {
    fetchStations().then(d => {
      setStations(d.stations || [])
      if (d.stations?.length) setStation(d.stations[0])
    })
    fetchOperatorActions().then(d => {
      const acts = d.operator_actions || {}
      setActions(acts)
      const first = Object.keys(acts)[0]
      if (first) setActionId(first)
    })
  }, [])

  async function apply() {
    setApplying(true)
    setError(null)
    setResult(null)
    try {
      const res = await applyAction({
        action_id: actionId,
        timestamp,
        station_id: station,
        value: parseFloat(value) || 0.25,
      })
      setResult(res)
    } catch (e) {
      setError(e.message)
    } finally {
      setApplying(false)
    }
  }

  const snap     = result?.result?.snapshot
  const prevSnap = result?.result

  return (
    <section className="section">
      <div className="section-header">
        <span className="section-title">Operator Əməliyyatları</span>
      </div>
      <div className="section-body">
        <div className="action-form">
          <div className="action-field">
            <label>Stansiya</label>
            <select value={station} onChange={e => setStation(e.target.value)}>
              {stations.map(id => (
                <option key={id} value={id}>{formatStation(id)}</option>
              ))}
            </select>
          </div>
          <div className="action-field">
            <label>Əməliyyat</label>
            <select value={actionId} onChange={e => setActionId(e.target.value)}>
              {Object.entries(actions).map(([id, meta]) => (
                <option key={id} value={id}>{meta.title || id.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          <div className="action-field">
            <label>Dəyər</label>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              value={value}
              onChange={e => setValue(e.target.value)}
              style={{ width: 80 }}
            />
          </div>
          <div className="action-field" style={{ justifyContent: 'flex-end' }}>
            <label style={{ visibility: 'hidden' }}>_</label>
            <button className="btn" onClick={apply} disabled={applying || !actionId}>
              {applying ? 'Tətbiq edilir…' : 'Tətbiq Et'}
            </button>
          </div>
        </div>

        {actions[actionId] && (
          <p style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}>
            {actions[actionId].description}
          </p>
        )}

        {error && <p className="error-msg">Xəta: {error}</p>}

        {snap && (
          <div className="action-result">
            <p className="action-result-title">
              Proqnozlaşdırılan Nəticə — {formatStation(snap.station_id)}
            </p>
            <div className="result-stats">
              <div className="stat">
                <span className="stat-label">Girişlər</span>
                <span className="stat-value">{snap.entries.toLocaleString()}</span>
                {prevSnap?.original_entries != null && (
                  <span className="stat-prev">{prevSnap.original_entries.toLocaleString()}</span>
                )}
              </div>
              <div className="stat">
                <span className="stat-label">Platforma yükü</span>
                <span className="stat-value" style={{ color: loadColor(snap.platform_load) }}>
                  {fmtPct(snap.platform_load)}
                </span>
              </div>
              <div className="stat">
                <span className="stat-label">Növbə təxmini</span>
                <span className="stat-value">{snap.queue_estimate}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Tutum aşıldı</span>
                <span className="stat-value" style={{ color: snap.over_capacity ? 'var(--red)' : 'var(--green)' }}>
                  {snap.over_capacity ? 'Bəli' : 'Xeyr'}
                </span>
              </div>
              {result.result?.effect && (
                <div className="stat">
                  <span className="stat-label">Effekt</span>
                  <span className="stat-value" style={{ fontSize: 13 }}>
                    {result.result.effect.replace(/_/g, ' ')}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
