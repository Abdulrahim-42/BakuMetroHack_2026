import { useState, useEffect } from 'react'
import { fetchOperatorActions, applyAction, fetchNetworkSnapshot } from '../api.js'
import { loadColor, fmtPct, formatStation } from '../utils.js'
import Modal from './Modal.jsx'

const ACTION_DEFAULTS = {
  redirect_passengers:      { value: 0.25 },
  increase_train_frequency: { value: 1.5  },
  send_staff_to_platform:   { value: 5    },
  open_extra_passage:       { value: 0.20 },
}

const ACTION_PARAMS = {
  redirect_passengers:      { label: 'Yönləndirilən sərnişinlərin payı',    unit: '%',   min: 5,   max: 60,  step: 5,   def: 25,  toApi: v => v / 100 },
  increase_train_frequency: { label: 'Qatar tezliyi əmsalı',                unit: '×',   min: 1.2, max: 3.0, step: 0.1, def: 1.5, toApi: v => v },
  send_staff_to_platform:   { label: 'İşçi sayı',                           unit: 'nəf', min: 1,   max: 20,  step: 1,   def: 5,   toApi: v => v },
  open_extra_passage:       { label: 'Keçid qabiliyyətinin artırılması',     unit: '%',   min: 5,   max: 50,  step: 5,   def: 20,  toApi: v => v / 100 },
}

// Innovation actions — displayed but not yet implemented
const COMING_SOON = [
  {
    id:          'wifi_manipulation',
    title:       'WiFi Manipulyasiyası',
    description: 'Sərnişinləri az yüklü vaqonlara yönləndirmək üçün WiFi nöqtələrinin idarə edilməsi',
    duiImpact:   '+0.05–0.15',
  },
  {
    id:          'tropinka',
    title:       'Cığır (Тропинка)',
    description: 'Vaqonlar arasında bərabər paylanma üçün platformada naviqasiya işarələri',
    duiImpact:   '+0.08–0.20',
  },
]

function effectScore(before, after) {
  if (!before || !after) return 0
  const loadDelta  = (before.platform_load - after.platform_load) / Math.max(before.platform_load, 0.01)
  const queueDelta = before.queue_estimate > 0
    ? (before.queue_estimate - after.queue_estimate) / before.queue_estimate * 0.3
    : 0
  return loadDelta + queueDelta
}

function explanation(actionId, before, after, result) {
  if (!after) return '—'
  switch (actionId) {
    case 'redirect_passengers':
      return `Girişin məhdudlaşdırılması axını ${Math.round(result?.reduction_ratio * 100)}% azaldır — sərnişinlər qonşu stansiyalara keçir`
    case 'increase_train_frequency':
      return `Əlavə qatarlar platformadan ${result?.passengers_cleared?.toLocaleString()} nəfəri çıxarır`
    case 'send_staff_to_platform':
      return `${result?.staff_deployed} işçi vaqonlar arasında paylanmanı ${Math.round(result?.efficiency_gain * 100)}% yaxşılaşdırır`
    case 'open_extra_passage':
      return `Eskalator keçid qabiliyyətini ${Math.round(result?.capacity_boost_ratio * 100)}% artırır — növbəni azaldır`
    default:
      return `Yük azaldılıb`
  }
}

const LOAD_STEPS = [
  'Инициализация Digital Twin…',
  'Загрузка телеметрии станции…',
  'Запуск 4 сценариев вмешательства…',
  'Анализ влияния на сеть…',
  'Ранжирование по эффективности…',
]

export default function ActionModal({ event, timestamp, horizonMinutes = 0, existingProjection = null, onClose, onApplied }) {
  const [actions, setActions]       = useState({})
  const [before, setBefore]         = useState(null)
  const [ranked, setRanked]         = useState([])
  const [simulating, setSimulating] = useState(true)
  const [loadStep, setLoadStep]     = useState(0)
  const [simsData, setSimsData]     = useState(null)
  const [selected, setSelected]     = useState(null)
  const [paramVal, setParamVal]     = useState(null)
  const [comment, setComment]       = useState('')
  const [applying, setApplying]     = useState(false)
  const [applied, setApplied]       = useState(false)
  const [appliedEntry, setAppliedEntry] = useState(null)
  const [error, setError]           = useState(null)

  useEffect(() => {
    if (!simulating || loadStep >= LOAD_STEPS.length - 1) return
    const id = setTimeout(() => setLoadStep(s => s + 1), 500)
    return () => clearTimeout(id)
  }, [simulating, loadStep])

  useEffect(() => {
    if (simsData && loadStep >= LOAD_STEPS.length - 1) {
      setRanked(simsData.ranked)
      setSelected(simsData.selected)
      setSimulating(false)
    }
  }, [simsData, loadStep])

  useEffect(() => {
    Promise.all([
      fetchOperatorActions(),
      fetchNetworkSnapshot(timestamp),
    ]).then(async ([actData, netData]) => {
      const acts = actData.operator_actions || {}
      setActions(acts)

      const snap = existingProjection
        ?? (netData.stations || []).find(s => s.station_id === event.station_id)
      setBefore(snap)

      const sims = await Promise.all(
        Object.keys(acts).map(async (actionId) => {
          const def = ACTION_DEFAULTS[actionId]
          try {
            const res = await applyAction({
              action_id: actionId,
              timestamp,
              station_id: event.station_id,
              value: def?.value ?? 0.25,
              ...(snap ? { override_entries: snap.entries } : {}),
            })
            return {
              actionId,
              snap:          res.result?.snapshot ?? null,
              result:        res.result,
              neighborSnaps: res.result?.neighbor_snapshots ?? [],
            }
          } catch {
            return { actionId, snap: null, result: null, neighborSnaps: [] }
          }
        })
      )

      const withScores = sims
        .filter(s => s.snap)
        .map(s => ({ ...s, score: effectScore(snap, s.snap) }))
        .sort((a, b) => b.score - a.score)

      setSimsData({ ranked: withScores, selected: withScores[0]?.actionId ?? null })
    })
  }, [event, timestamp, existingProjection])

  function selectAction(actionId) {
    setSelected(actionId)
    setComment('')
    const p = ACTION_PARAMS[actionId]
    setParamVal(p?.def ?? null)
  }

  const recommendedId   = ranked[0]?.actionId
  const isNonRecommended = selected && selected !== recommendedId
  const param = selected ? ACTION_PARAMS[selected] : null

  async function apply() {
    if (isNonRecommended && !comment.trim()) return
    setApplying(true)
    setError(null)
    try {
      const p = ACTION_PARAMS[selected]
      const apiValue = p ? p.toApi(paramVal ?? p.def) : (paramVal ?? 0.25)
      const res = await applyAction({
        action_id: selected,
        timestamp,
        station_id: event.station_id,
        value: apiValue,
        ...(existingProjection ? { override_entries: existingProjection.entries } : {}),
      })
      const snap = res.result?.snapshot ?? null
      const effectFactor = (snap && before && before.entries > 0)
        ? snap.entries / before.entries : null
      const projection = snap ? { ...snap, effect_factor: effectFactor } : null

      const neighborProjections = (res.result?.neighbor_snapshots ?? []).map(ns => ({
        stationId: ns.station_id,
        snap: {
          ...ns,
          effect_factor: ns.original_entries > 0 ? ns.entries / ns.original_entries : 1,
        },
      }))

      setApplied(true)
      setAppliedEntry({ actionId: selected, snap: projection, comment: comment || null })
      onApplied?.(projection, horizonMinutes, actions[selected]?.title, neighborProjections)
    } catch (e) {
      setError(`Ошибка: ${e.message}`)
    } finally {
      setApplying(false)
    }
  }

  return (
    <Modal title={`Digital Twin — ${formatStation(event.station_id)}`} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* Event context */}
        <div style={{ background: 'var(--card)', borderRadius: 6, padding: '8px 12px' }}>
          <span className={`badge badge-${event.severity}`} style={{ marginRight: 8 }}>{event.severity}</span>
          <span style={{ fontSize: 12 }}>{event.title} — {event.description}</span>
        </div>

        {applied ? (
          /* ── Applied ── */
          <div>
            <div className="applied-msg" style={{ marginBottom: 12 }}>
              ✓ Tətbiq edildi — {actions[appliedEntry.actionId]?.title}
            </div>
            {appliedEntry.comment && (
              <div style={{ background: 'var(--card)', borderRadius: 6, padding: '8px 12px', fontSize: 12, color: 'var(--text-muted)' }}>
                <strong style={{ color: 'var(--text)' }}>Şərh:</strong> {appliedEntry.comment}
              </div>
            )}
            {appliedEntry.snap && before && (
              <div className="before-after" style={{ marginTop: 10 }}>
                <BeforeAfterRow label="Sərnişinlər (15 dəq)"
                  before={`${before.entries?.toLocaleString()} nəf`}
                  after={`${appliedEntry.snap.entries?.toLocaleString()} nəf`} />
                <BeforeAfterRow label="Platforma yükü"
                  before={fmtPct(before.platform_load)}
                  after={fmtPct(appliedEntry.snap.platform_load)}
                  afterColor={loadColor(appliedEntry.snap.platform_load)} />
              </div>
            )}
            <button className="btn" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Bağla</button>
          </div>

        ) : simulating ? (
          /* ── Simulating ── */
          <div style={{ padding: '16px 4px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {LOAD_STEPS.map((step, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                {i < loadStep
                  ? <span style={{ color: 'var(--green)', fontWeight: 700, width: 16 }}>✓</span>
                  : i === loadStep
                    ? <span className="spinner" style={{ width: 14, height: 14, flexShrink: 0 }} />
                    : <span style={{ color: 'var(--border)', width: 16 }}>○</span>}
                <span style={{ color: i <= loadStep ? 'var(--text)' : 'var(--text-muted)' }}>{step}</span>
              </div>
            ))}
          </div>

        ) : (
          /* ── Ranked results ── */
          <>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Tövsiyə olunan tədbirlər (effektivliyə görə)
            </p>

            <table className="action-select-table">
              <thead>
                <tr>
                  <th></th>
                  <th>#</th>
                  <th>Tədbir</th>
                  <th>Sonra (sərnişin)</th>
                  <th>Əsaslandırma</th>
                </tr>
              </thead>
              <tbody>
                {/* Active actions */}
                {ranked.map((r, i) => (
                  <tr key={r.actionId}
                    className={`action-row${selected === r.actionId ? ' action-row-selected' : ''}`}
                    onClick={() => selectAction(r.actionId)}
                  >
                    <td><input type="radio" readOnly checked={selected === r.actionId} style={{ cursor: 'pointer' }} /></td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: i === 0 ? 'var(--green)' : 'var(--text-muted)' }}>
                      {i === 0 ? '★' : i + 1}
                    </td>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {actions[r.actionId]?.title}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span style={{ fontWeight: 700, color: loadColor(r.snap.platform_load) }}>
                        {r.snap.entries?.toLocaleString()} nəf
                      </span>
                      {before?.entries > 0 && (
                        <span style={{ color: 'var(--green)', fontSize: 11, marginLeft: 5 }}>
                          −{(before.entries - r.snap.entries).toLocaleString()} ({Math.round((before.entries - r.snap.entries) / before.entries * 100)}%)
                        </span>
                      )}
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {explanation(r.actionId, before, r.snap, r.result)}
                      {r.neighborSnaps?.length > 0 && (
                        <div style={{ marginTop: 3, color: 'var(--orange)', fontSize: 10 }}>
                          {'↑ ' + r.neighborSnaps.map(n => {
                            const origLoad = n.platform_capacity > 0 ? n.original_entries / n.platform_capacity : 0
                            const delta = Math.round((n.platform_load - origLoad) * 100)
                            return `${formatStation(n.station_id)} +${delta}pp`
                          }).join(', ')}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}

                {/* Coming soon actions */}
                {COMING_SOON.map(cs => (
                  <tr key={cs.id} style={{ opacity: 0.5, cursor: 'default' }}>
                    <td><input type="radio" disabled /></td>
                    <td></td>
                    <td style={{ fontWeight: 600 }}>
                      {cs.title}
                      <span style={{
                        marginLeft: 6, fontSize: 9, fontWeight: 700,
                        background: 'rgba(59,130,246,0.15)', color: '#60a5fa',
                        borderRadius: 3, padding: '1px 5px', letterSpacing: '0.04em',
                        verticalAlign: 'middle',
                      }}>COMING SOON</span>
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      DUI {cs.duiImpact}
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {cs.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Slider for selected action parameter */}
            {param && (
              <div className="param-row" style={{ marginTop: 0 }}>
                <label className="field-label">{param.label}</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input
                    type="range"
                    min={param.min} max={param.max} step={param.step}
                    value={paramVal ?? param.def}
                    onChange={e => setParamVal(parseFloat(e.target.value))}
                    style={{ flex: 1, accentColor: 'var(--blue-light)' }}
                  />
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', minWidth: 48, textAlign: 'right' }}>
                    {paramVal ?? param.def} {param.unit}
                  </span>
                </div>
              </div>
            )}

            {/* Comment — required when choosing non-recommended */}
            {isNonRecommended && (
              <div>
                <p className="field-label" style={{ marginBottom: 4 }}>
                  Şərh <span style={{ color: 'var(--red)' }}>*</span>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0, marginLeft: 6 }}>
                    (məcburidir — niyə tövsiyə edilən tədbir seçilmir?)
                  </span>
                </p>
                <textarea
                  rows={2}
                  placeholder="Seçiminizi əsaslandırın…"
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  style={{
                    width: '100%', background: 'var(--bg)', border: '1px solid var(--border)',
                    borderRadius: 5, color: 'var(--text)', padding: '6px 10px',
                    fontSize: 13, resize: 'none', outline: 'none',
                    borderColor: comment.trim() ? 'var(--border)' : 'var(--red)',
                  }}
                />
              </div>
            )}

            {error && <p className="error-msg">{error}</p>}

            <button
              className="btn btn-confirm"
              onClick={apply}
              disabled={applying || !selected || (isNonRecommended && !comment.trim())}
            >
              {applying ? '…' : isNonRecommended
                ? `⚡ Tətbiq Et — ${actions[selected]?.title}`
                : `★ Tövsiyəni Tətbiq Et — ${actions[selected]?.title}`}
            </button>
          </>
        )}
      </div>
    </Modal>
  )
}

function BeforeAfterRow({ label, before, after, afterColor }) {
  return (
    <div className="ba-row">
      <span className="ba-label">{label}</span>
      <span className="ba-before">{before}</span>
      <span className="ba-arrow">→</span>
      <span className="ba-after" style={afterColor ? { color: afterColor, fontWeight: 700 } : {}}>{after}</span>
    </div>
  )
}
