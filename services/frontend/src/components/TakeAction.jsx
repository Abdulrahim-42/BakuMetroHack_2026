import { useState, useEffect } from 'react'
import { fetchStations, fetchOperatorActions, applyAction } from '../api.js'
import { loadColor, fmtPct } from '../utils.js'
import StationTiles from './StationTiles.jsx'
import Modal from './Modal.jsx'

const ACTION_PARAMS = {
  redirect_passengers:      { label: 'Yönləndiriləcək sərnişinlər', unit: '%',   min: 5,   max: 100, step: 5,   def: 25,  toApi: v => v / 100 },
  increase_train_frequency: { label: 'Tezlik vuruğu',   unit: '×',   min: 1.2, max: 3.0, step: 0.1, def: 1.5, toApi: v => v },
  send_staff_to_platform:   { label: 'Göndəriləcək işçi',        unit: 'nəfər', min: 1,   max: 20,  step: 1,   def: 5,   toApi: v => v },
  open_extra_passage:       { label: 'Tutum artımı',      unit: '%',   min: 5,   max: 50,  step: 5,   def: 20,  toApi: v => v / 100 },
  send_staff_to_transfer:   { label: 'Keçid zonasına işçi', unit: 'nəfər', min: 1,   max: 20,  step: 1,   def: 5,   toApi: v => v },
}

export default function TakeAction({ timestamp }) {
  const [stations, setStations]       = useState([])
  const [actions, setActions]         = useState({})
  const [station, setStation]         = useState('')
  const [actionId, setActionId]       = useState('')
  const [paramVal, setParamVal]       = useState(25)
  const [actionModal, setActionModal] = useState(false)
  const [loading, setLoading]         = useState(false)
  const [preview, setPreview]         = useState(null)
  const [applied, setApplied]         = useState(false)
  const [error, setError]             = useState(null)

  useEffect(() => {
    fetchStations().then(d => {
      setStations(d.stations || [])
      if (d.stations?.length) setStation(d.stations[0])
    })
    fetchOperatorActions().then(d => {
      const acts = d.operator_actions || {}
      setActions(acts)
      const first = Object.keys(acts)[0]
      if (first) { setActionId(first); setParamVal(ACTION_PARAMS[first]?.def ?? 25) }
    })
  }, [])

  function selectAction(id) {
    setActionId(id)
    setParamVal(ACTION_PARAMS[id]?.def ?? 25)
    setPreview(null)
    setApplied(false)
    setActionModal(false)
  }

  async function runPreview() {
    setLoading(true)
    setError(null)
    setPreview(null)
    setApplied(false)
    try {
      const param    = ACTION_PARAMS[actionId]
      const apiValue = param ? param.toApi(paramVal) : paramVal
      const res      = await applyAction({ action_id: actionId, timestamp, station_id: station, value: apiValue })
      setPreview(res)
    } catch (e) {
      setError(`Error: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  const param   = ACTION_PARAMS[actionId]
  const result  = preview?.result
  const snap    = result?.snapshot
  const effect  = result?.effect?.replace(/_/g, ' ')
  const hasPreview = !!result

  return (
    <section className="section">
      <div className="section-header">
        <span className="section-title">Tədbir Gör</span>
      </div>
      <div className="section-body">

        <div className="selector-row">
          <div className="selector-col">
            <p className="field-label">Stansiya</p>
            <StationTiles
              stations={stations}
              selected={station}
              onSelect={id => { setStation(id); setPreview(null); setApplied(false) }}
            />
          </div>
          <div className="selector-col">
            <p className="field-label">Əməliyyat</p>
            <button className="tiles-trigger" onClick={() => setActionModal(true)}>
              <span>{actionId && actions[actionId] ? actions[actionId].title : 'Əməliyyat seçin'}</span>
              <span className="tiles-arrow">▼</span>
            </button>
          </div>
        </div>

        {actions[actionId] && (
          <p className="action-desc">{actions[actionId].description}</p>
        )}

        {actionModal && (
          <Modal title="Əməliyyat seçin" onClose={() => setActionModal(false)}>
            <div className="modal-tiles">
              {Object.entries(actions).map(([id, meta]) => (
                <button
                  key={id}
                  className={`action-tile${actionId === id ? ' selected' : ''}`}
                  onClick={() => selectAction(id)}
                >
                  <span style={{ fontWeight: 600 }}>{meta.title}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginTop: 2 }}>
                    {meta.description}
                  </span>
                </button>
              ))}
            </div>
          </Modal>
        )}

        {param && (
          <div className="param-row">
            <label className="field-label">{param.label}</label>
            <div className="param-input-wrap">
              <input
                type="number"
                min={param.min}
                max={param.max}
                step={param.step}
                value={paramVal}
                onChange={e => { setParamVal(parseFloat(e.target.value)); setPreview(null) }}
              />
              <span className="param-unit">{param.unit}</span>
            </div>
          </div>
        )}

        {error && <p className="error-msg">{error}</p>}

        {!applied && (
          <button
            className="btn"
            style={{ marginTop: 12, width: '100%' }}
            onClick={runPreview}
            disabled={loading || !station}
          >
            {loading ? 'Hesablanır…' : 'Təsirə baxış'}
          </button>
        )}

        {hasPreview && !applied && (
          <div className="preview-result">
            <p className="preview-title">Proqnozlaşdırılan nəticə</p>

            {snap ? (
              <div className="preview-stats">
                <div className="pstat">
                  <span className="pstat-label">Giriş</span>
                  <span className="pstat-value">{snap.entries.toLocaleString()}</span>
                </div>
                <div className="pstat">
                  <span className="pstat-label">Platforma yükü</span>
                  <span className="pstat-value" style={{ color: loadColor(snap.platform_load) }}>
                    {fmtPct(snap.platform_load)}
                  </span>
                </div>
                <div className="pstat">
                  <span className="pstat-label">Növbə</span>
                  <span className="pstat-value">{snap.queue_estimate}</span>
                </div>
                <div className="pstat">
                  <span className="pstat-label">Effekt</span>
                  <span className="pstat-value" style={{ fontSize: 12 }}>{effect}</span>
                </div>
              </div>
            ) : (
              <div className="preview-stats">
                <div className="pstat" style={{ gridColumn: '1 / -1' }}>
                  <span className="pstat-label">Effect</span>
                  <span className="pstat-value" style={{ fontSize: 13 }}>{effect}</span>
                </div>
                {result.note && (
                  <div className="pstat" style={{ gridColumn: '1 / -1' }}>
                    <span className="pstat-label">Note</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{result.note}</span>
                  </div>
                )}
                {result.expected_impact && (
                  <div className="pstat" style={{ gridColumn: '1 / -1' }}>
                    <span className="pstat-label">Expected impact</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{result.expected_impact}</span>
                  </div>
                )}
              </div>
            )}

            <button className="btn btn-confirm" onClick={() => { setApplied(true); setPreview(null) }}>
              ✓ Təsdiqlə &amp; Tətbiq Et
            </button>
          </div>
        )}

        {applied && (
          <div className="applied-msg">✓ Əməliyyat qeydə alındı və tətbiq edildi</div>
        )}

      </div>
    </section>
  )
}
