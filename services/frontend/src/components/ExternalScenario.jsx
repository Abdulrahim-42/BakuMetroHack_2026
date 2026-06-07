import { useState, useEffect } from 'react'
import { fetchStations, fetchNetworkSnapshot, simulateScenario } from '../api.js'
import { loadColor, fmtPct, formatStation } from '../utils.js'
import StationTiles from './StationTiles.jsx'

const SCENARIOS = [
  {
    id: 'high_traffic',
    label: 'Yüksək sərnişin axını',
    hint: 'Konsert, matç, nümayiş',
    paramLabel: 'Sərnişin artımı',
    paramUnit: '%',
    min: 10, max: 200, step: 10, def: 50,
  },
  {
    id: 'capacity_drop',
    label: 'Tutumun azalması',
    hint: 'Tikinti, təmir işləri',
    paramLabel: 'Qalan tutum',
    paramUnit: '%',
    min: 20, max: 90, step: 10, def: 70,
  },
  {
    id: 'closure',
    label: 'Stansiyanın bağlanması',
    hint: 'Fövqəladə və ya planlı bağlanma',
    paramLabel: null,
  },
]

export default function ExternalScenario({ timestamp }) {
  const [stations, setStations]   = useState([])
  const [station, setStation]     = useState('')
  const [scenario, setScenario]   = useState(SCENARIOS[0])
  const [paramVal, setParamVal]   = useState(50)
  const [loading, setLoading]     = useState(false)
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

  function selectScenario(s) {
    setScenario(s)
    setParamVal(s.def ?? 50)
    setResult(null)
  }

  async function simulate() {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      let modifiers = {}
      if (scenario.id === 'high_traffic') {
        modifiers = { station_entries: { [station]: 1 + paramVal / 100 } }
      } else if (scenario.id === 'capacity_drop') {
        modifiers = { capacity_multiplier: { [station]: paramVal / 100 } }
      } else {
        modifiers = { station_closed: [station] }
      }
      const res = await simulateScenario({ timestamp, modifiers })
      setResult(res)
    } catch (e) {
      setError(`Error: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  const changedStations = result
    ? result.stations.filter(s => s.scenario_flags?.length > 0)
    : []

  return (
    <section className="section">
      <div className="section-header">
        <span className="section-title">Xarici Ssenari</span>
      </div>
      <div className="section-body">

        <p className="field-label">Ssenari növü</p>
        <div className="action-tiles">
          {SCENARIOS.map(s => (
            <button
              key={s.id}
              className={`action-tile${scenario.id === s.id ? ' selected' : ''}`}
              onClick={() => selectScenario(s)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="action-desc">{scenario.hint}</p>

        <p className="field-label" style={{ marginTop: 14 }}>Təsirlənən stansiya</p>
        <StationTiles stations={stations} selected={station} onSelect={id => { setStation(id); setResult(null) }} />

        {scenario.paramLabel && (
          <div className="param-row" style={{ marginTop: 14 }}>
            <label className="field-label">{scenario.paramLabel}</label>
            <div className="param-input-wrap">
              <input
                type="number"
                min={scenario.min}
                max={scenario.max}
                step={scenario.step}
                value={paramVal}
                onChange={e => { setParamVal(parseFloat(e.target.value)); setResult(null) }}
              />
              <span className="param-unit">{scenario.paramUnit}</span>
            </div>
          </div>
        )}

        {error && <p className="error-msg">{error}</p>}

        <button className="btn" style={{ marginTop: 12, width: '100%' }} onClick={simulate} disabled={loading || !station}>
          {loading ? 'Simulyasiya edilir…' : 'Simulyasiya et'}
        </button>

        {result && (
          <div className="sim-results" style={{ marginTop: 16 }}>
            <p className="preview-title">Şəbəkəyə təsir</p>
            <table className="sim-table">
              <thead>
                <tr>
                  <th>Stansiya</th>
                  <th>Əvvəl</th>
                  <th>Sonra</th>
                </tr>
              </thead>
              <tbody>
                {changedStations.map(s => {
                  const base = baseline?.[s.station_id]
                  return (
                    <tr key={s.station_id}>
                      <td style={{ textAlign: 'left' }}>{formatStation(s.station_id)}</td>
                      <td style={base ? { color: loadColor(base.platform_load) } : {}}>
                        {base ? fmtPct(base.platform_load) : '—'}
                      </td>
                      <td style={{ color: loadColor(s.platform_load), fontWeight: 700 }}>
                        {fmtPct(s.platform_load)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {result.scenario_events?.length > 0 && (
              <div style={{ marginTop: 10 }}>
                {result.scenario_events.map(e => (
                  <div key={e.event_id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '5px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                    <span className={`badge badge-${e.severity}`}>{e.severity}</span>
                    <span>{formatStation(e.station_id)} — {e.title}</span>
                  </div>
                ))}
              </div>
            )}

            {result.scenario_events?.length === 0 && (
              <p className="empty-state" style={{ paddingTop: 8 }}>Bu ssenaridə yeni hadisə yoxdur</p>
            )}
          </div>
        )}

      </div>
    </section>
  )
}
