import { useState, useEffect } from 'react'
import { fetchStations, fetchNetworkSnapshot, simulateScenario } from '../api.js'
import { formatStation, loadColor, fmtPct } from '../utils.js'

const MODIFIER_TYPES = [
  { value: 'station_entries',    label: 'Entry multiplier' },
  { value: 'capacity_multiplier', label: 'Capacity multiplier' },
  { value: 'station_closed',     label: 'Close station' },
]

export default function ScenarioSim({ timestamp }) {
  const [stations, setStations]   = useState([])
  const [modifier, setModifier]   = useState('station_entries')
  const [station, setStation]     = useState('')
  const [value, setValue]         = useState('1.5')
  const [running, setRunning]     = useState(false)
  const [result, setResult]       = useState(null)
  const [baseline, setBaseline]   = useState(null)
  const [error, setError]         = useState(null)

  useEffect(() => {
    fetchStations().then(d => {
      setStations(d.stations || [])
      if (d.stations?.length) setStation(d.stations[0])
    })
  }, [])

  useEffect(() => {
    fetchNetworkSnapshot(timestamp)
      .then(d => setBaseline(Object.fromEntries((d.stations || []).map(s => [s.station_id, s]))))
      .catch(() => {})
  }, [timestamp])

  async function run() {
    if (!station) return
    setRunning(true)
    setError(null)
    setResult(null)
    try {
      const modifiers = modifier === 'station_closed'
        ? { station_closed: [station] }
        : { [modifier]: { [station]: parseFloat(value) || 1 } }
      const res = await simulateScenario({ timestamp, modifiers })
      setResult(res)
    } catch (e) {
      setError(e.message)
    } finally {
      setRunning(false)
    }
  }

  const isClose = modifier === 'station_closed'

  const changedStations = result
    ? result.stations.filter(s => s.scenario_flags?.length > 0)
    : []

  return (
    <section className="section">
      <div className="section-header">
        <span className="section-title">Ssenari Simulyatoru</span>
      </div>
      <div className="section-body">
        <div className="sim-form">
          <div className="form-row">
            <span className="form-label">Dəyişdirici</span>
            <select value={modifier} onChange={e => setModifier(e.target.value)}>
              {MODIFIER_TYPES.map(m => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <span className="form-label">Stansiya</span>
            <select value={station} onChange={e => setStation(e.target.value)}>
              {stations.map(id => (
                <option key={id} value={id}>{formatStation(id)}</option>
              ))}
            </select>
          </div>
          {!isClose && (
            <div className="form-row">
              <span className="form-label">Dəyər</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={value}
                onChange={e => setValue(e.target.value)}
                placeholder="e.g. 1.5"
              />
            </div>
          )}
          <button className="btn" onClick={run} disabled={running || !station}>
            {running ? 'İcra edilir…' : 'Simulyasiyanı İcra Et'}
          </button>
        </div>

        {error && <p className="error-msg">Xəta: {error}</p>}

        {result && (
          <div className="sim-results">
            <p className="sim-results-title">Dəyişdirilmiş stansiyalar</p>
            <table className="sim-table">
              <thead>
                <tr>
                  <th>Stansiya</th>
                  <th>Giriş</th>
                  <th>Yük</th>
                </tr>
              </thead>
              <tbody>
                {changedStations.map(s => {
                  const base = baseline?.[s.station_id]
                  return (
                    <tr key={s.station_id}>
                      <td>{formatStation(s.station_id)}</td>
                      <td>
                        {base && <><span>{base.entries}</span><span className="arrow">→</span></>}
                        <span className="changed">{s.entries}</span>
                      </td>
                      <td>
                        {base && <><span>{fmtPct(base.platform_load)}</span><span className="arrow">→</span></>}
                        <span className="changed" style={{ color: loadColor(s.platform_load) }}>
                          {fmtPct(s.platform_load)}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {result.scenario_events?.length > 0 && (
              <>
                <p className="sim-events-title">
                  Ssenari hadisələri ({result.scenario_events.length})
                </p>
                {result.scenario_events.map(e => (
                  <div key={e.event_id} className="event-card" style={{ marginBottom: 6 }}>
                    <div className="event-top">
                      <span className={`badge badge-${e.severity}`}>{e.severity}</span>
                      <span className="event-station">{formatStation(e.station_id)}</span>
                    </div>
                    <div className="event-type">{e.title}</div>
                  </div>
                ))}
              </>
            )}

            {result.scenario_events?.length === 0 && (
              <p className="empty-state" style={{ paddingTop: 10 }}>Bu ssenaridə hadisə yoxdur</p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
