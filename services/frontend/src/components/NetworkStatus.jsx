import { useState, useEffect, useCallback } from 'react'
import { fetchNetworkSnapshot, fetchNetworkBaseline, fetchContextFactors } from '../api.js'
import { formatStation, fmtPct, addMinutes } from '../utils.js'

const EVENT_ICONS = { football: '⚽', formula1: '🏎', concert: '🎵', national_holiday: '🎉', international_event: '🌐' }
const TIME_LABELS  = ['İNDİ', '+15', '+30', '+45']

// DUI risk per station based on platform load:
// Medium-high load (0.35-0.70) → passengers rush/cluster → uneven wagon boarding
// Very high (>0.70) → overcrowding but more random → still risky
const TPB_STATUS_AZ = { balanced: 'balans', excess_trains: 'artıq qatarlar', insufficient_trains: 'qatarlar çatmır' }
const DUI_STATUS_AZ = { good: 'yaxşı', warning: 'xəbərdarlıq', critical: 'kritik' }

function stationDuiRisk(load) {
  if (load == null) return null
  if (load >= 0.60) return { label: 'YÜKSƏK', color: '#ef4444' }
  if (load >= 0.35) return { label: 'ORTA',   color: '#f59e0b' }
  return { label: 'aşağı', color: '#6b82a0' }
}

function loadColor(load) {
  if (load >= 0.85) return '#ef4444'
  if (load >= 0.70) return '#f97316'
  if (load >= 0.40) return '#f59e0b'
  return '#22c55e'
}
function loadBg(load) {
  if (load >= 0.85) return 'rgba(239,68,68,0.15)'
  if (load >= 0.70) return 'rgba(249,115,22,0.12)'
  if (load >= 0.40) return 'rgba(245,158,11,0.10)'
  return 'rgba(34,197,94,0.08)'
}

function tpbColorSet(tpb) {
  if (tpb == null) return { color: 'var(--text-muted)', bg: 'transparent' }
  if (tpb > 0.8)   return { color: '#ef4444', bg: 'rgba(239,68,68,0.10)' }
  if (tpb < 0.5)   return { color: '#f59e0b', bg: 'rgba(245,158,11,0.10)' }
  return { color: '#22c55e', bg: 'rgba(34,197,94,0.08)' }
}
function duiColorSet(dui) {
  if (dui == null) return { color: 'var(--text-muted)', bg: 'transparent' }
  if (dui >= 0.7)  return { color: '#22c55e', bg: 'rgba(34,197,94,0.08)' }
  if (dui >= 0.5)  return { color: '#f59e0b', bg: 'rgba(245,158,11,0.10)' }
  return { color: '#ef4444', bg: 'rgba(239,68,68,0.10)' }
}

export default function NetworkStatus({ timestamp, projections = {} }) {
  const [rows,    setRows]    = useState([])
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)
  const [updated, setUpdated] = useState(null)
  const [context, setContext] = useState(null)
  const [metrics, setMetrics] = useState(null)

  const refresh = useCallback(() => {
    setLoading(true)
    setError(null)

    Promise.all([
      fetchNetworkSnapshot(timestamp),
      fetchNetworkSnapshot(addMinutes(timestamp, 15), timestamp),
      fetchNetworkSnapshot(addMinutes(timestamp, 30), timestamp),
      fetchNetworkSnapshot(addMinutes(timestamp, 45), timestamp),
      fetchNetworkBaseline(timestamp),
      fetchNetworkBaseline(addMinutes(timestamp, 15)),
      fetchNetworkBaseline(addMinutes(timestamp, 30)),
      fetchNetworkBaseline(addMinutes(timestamp, 45)),
    ])
      .then(([now, p15, p30, p45, b0, bl15, bl30, bl45]) => {
        const byLoad    = (snaps) => Object.fromEntries((snaps.stations || []).map(s => [s.station_id, s.platform_load]))
        const byEntries = (snaps) => Object.fromEntries((snaps.stations || []).map(s => [s.station_id, s.entries]))
        const sumEntries = (snaps) => (snaps.stations || []).reduce((acc, s) => acc + s.entries, 0)

        // platform_load maps (for DUI risk)
        const l15 = byLoad(p15); const l30 = byLoad(p30); const l45 = byLoad(p45)

        // entries maps — prediction
        const e15 = byEntries(p15); const e30 = byEntries(p30); const e45 = byEntries(p45)

        // entries maps — baseline
        const be0 = byEntries(b0); const be15 = byEntries(bl15)
        const be30 = byEntries(bl30); const be45 = byEntries(bl45)

        // total network entries per time point (denominator for TPB share)
        const tot  = [sumEntries(now), sumEntries(p15), sumEntries(p30), sumEntries(p45)]
        const btot = [sumEntries(b0),  sumEntries(bl15), sumEntries(bl30), sumEntries(bl45)]

        const stations = (now.stations || []).map(s => ({
          id:      s.station_id,
          name:    formatStation(s.station_id),
          entries: s.entries,
          // prediction entries for all 4 time points
          e:  [s.entries, e15[s.station_id] ?? 0, e30[s.station_id] ?? 0, e45[s.station_id] ?? 0],
          // baseline entries for all 4 time points
          be: [be0[s.station_id] ?? 0, be15[s.station_id] ?? 0, be30[s.station_id] ?? 0, be45[s.station_id] ?? 0],
          // platform_load for DUI risk calculation
          loads: [s.platform_load, l15[s.station_id] ?? null, l30[s.station_id] ?? null, l45[s.station_id] ?? null],
        }))
        stations.sort((a, b) => b.loads[0] - a.loads[0])

        setRows(stations.slice(0, 10))
        setUpdated(new Date())
        setMetrics({
          tpb:   [now.network_tpb, p15.network_tpb, p30.network_tpb, p45.network_tpb],
          dui:   [now.network_dui, p15.network_dui, p30.network_dui, p45.network_dui],
          tot,
          btot,
        })
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))

    fetchContextFactors(timestamp)
      .then(setContext)
      .catch(() => setContext(null))
  }, [timestamp])

  useEffect(() => { refresh() }, [refresh])
  useEffect(() => {
    const id = setInterval(refresh, 30_000)
    return () => clearInterval(id)
  }, [refresh])

  const hour = parseInt(timestamp.split('T')[1]?.split(':')[0] ?? '12')
  const isNight = hour < 6 || hour >= 21
  const w = context?.weather

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 0 }}>

      {/* ── Signals ─────────────────────────────────────────────── */}
      <section className="section" style={{ flexShrink: 0 }}>
        <div className="section-header">
          <span className="section-title">Siqnallar</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, padding: '12px 16px', alignItems: 'center' }}>

          {/* Weather */}
          {w?.available ? (
            <span className="tooltip-wrap">
              <span style={{
                background: w.factor > 1.0 ? 'rgba(59,130,246,0.20)' : 'rgba(255,255,255,0.05)',
                color: w.factor > 1.0 ? '#60a5fa' : 'var(--text-muted)',
                borderRadius: 6, padding: '6px 14px', fontSize: 14, fontWeight: 600,
                border: '1px solid var(--border)', cursor: 'help', lineHeight: 1.4,
              }}>
                {w.precipitation_mm > 0 ? '🌧' : w.temperature_c > 35 ? '🌡' : isNight ? '🌙' : '☀️'}{' '}
                {Math.round(w.temperature_c)}°C
                {w.factor > 1.0 && (
                  <span style={{ marginLeft: 6, fontSize: 12, opacity: 0.85 }}>
                    +{Math.round((w.factor - 1) * 100)}% tələb
                  </span>
                )}
              </span>
              <span className="tooltip-box" style={{ fontSize: 12, lineHeight: 1.6 }}>
                {'Hava — Bakı (Open-Meteo)\n'}
                {`Temperatur: ${w.temperature_c}°C\n`}
                {`Yağıntı: ${w.precipitation_mm} mm\n`}
                {`Tələb əmsalı: ×${w.factor}`}
              </span>
            </span>
          ) : (
            <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>☁️ —</span>
          )}

          {/* Events */}
          {(context?.events || []).map((e, i) => (
            <span key={i} className="tooltip-wrap">
              <span style={{
                background: 'rgba(249,115,22,0.15)', color: '#f97316',
                borderRadius: 6, padding: '6px 14px', fontSize: 14, fontWeight: 600,
                border: '1px solid rgba(249,115,22,0.3)', cursor: 'help', lineHeight: 1.4,
              }}>
                {EVENT_ICONS[e.type] || '📅'}{' '}
                {e.affected_stations.map(s => formatStation(s)).join(', ')}
                <span style={{ marginLeft: 6, fontSize: 12, opacity: 0.85 }}>
                  +{Math.round((e.factor - 1) * 100)}%
                </span>
              </span>
              <span className="tooltip-box" style={{ fontSize: 12, lineHeight: 1.7 }}>
                <strong>{e.name}</strong>{'\n'}
                {e.event_time ? `🕐 ${e.event_time} – ${e.end_time}\n` : ''}
                {`📈 Demand +${Math.round((e.factor - 1) * 100)}%\n`}
                {`📍 ${e.affected_stations.map(s => formatStation(s)).join(', ')}`}
                {e.recurrence ? `\n🔁 ${e.recurrence}` : ''}
              </span>
            </span>
          ))}

          {context && context.events?.length === 0 && (
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>aktiv hadisə yoxdur</span>
          )}
        </div>
      </section>

      {/* ── Combined table section ───────────────────────────────── */}
      <section className="section" style={{ flex: 1 }}>
        <div className="section-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto' }}>
            {updated && <span className="last-updated">Yeniləndi {updated.toLocaleTimeString('az-AZ')}</span>}
            {loading
              ? <span className="spinner" />
              : <button className="btn btn-sm" onClick={refresh}>Yenilə</button>}
          </div>
        </div>
        <div className="section-body" style={{ padding: 0 }}>
          {error && <p className="error-msg" style={{ padding: 14 }}>Error: {error}</p>}

          {/* Shared colgroup template — both tables reference these proportions */}
          {/* Key Points table */}
          <table className="load-table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <colgroup>
              <col style={{ width: '22%' }} />
              <col style={{ width: '19.5%' }} />
              <col style={{ width: '19.5%' }} />
              <col style={{ width: '19.5%' }} />
              <col style={{ width: '19.5%' }} />
            </colgroup>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', paddingLeft: 14 }}>Əsas Göstəricilər</th>
                {TIME_LABELS.map(l => <th key={l}>{l}</th>)}
              </tr>
            </thead>
            <tbody>
              {/* TPB row */}
              <tr>
                <td className="station-cell" style={{ paddingLeft: 14 }}>
                  <span className="tooltip-wrap tooltip-down" style={{ cursor: 'help' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.06em' }}>TPB</div>
                    <span className="tooltip-box" style={{ fontSize: 12, lineHeight: 1.7 }}>
                      {'Train-Passenger Balance\n'}
                      {'Qatarların sayının sərnişin axınına\n'}
                      {'uyğunluğunu ölçür.\n'}
                      {'\nNorma: 0.5–0.8 = balans\n'}
                      {'< 0.5 = artıq qatarlar\n'}
                      {'> 0.8 = qatarlar çatmır'}
                    </span>
                  </span>
                </td>
                {(metrics?.tpb ?? [null, null, null, null]).map((t, i) => {
                  const cs = tpbColorSet(t?.tpb ?? null)
                  return (
                    <td key={i} style={{ background: cs.bg, verticalAlign: 'middle', textAlign: 'center' }}>
                      <span className="tooltip-wrap tooltip-down">
                        <div>
                          <div style={{ color: cs.color, fontWeight: 700, fontSize: 18, lineHeight: 1.2 }}>
                            {t ? t.tpb : '—'}
                          </div>
                          {t && (
                            <div style={{ fontSize: 9, color: cs.color, opacity: 0.75, marginTop: 2, letterSpacing: '0.04em' }}>
                              {TPB_STATUS_AZ[t.status] ?? t.status}
                            </div>
                          )}
                        </div>
                        {t && (
                          <span className="tooltip-box" style={{ fontSize: 12, lineHeight: 1.7 }}>
                            {`Train-Passenger Balance (${TIME_LABELS[i]})\n`}
                            {`TPB = ${t.tpb}\n`}
                            {`Status: ${TPB_STATUS_AZ[t.status] ?? t.status}\n`}
                            {`Sistemdəki sərnişinlər: ${t.passengers_in_system?.toLocaleString()}\n`}
                            {`İstismarda olan qatarlar: ${t.trains_in_service}\n`}
                            {`Qatar tutumu: ${t.train_capacity} nəfər\n`}
                            {'Norma: 0.5–0.8 = balans'}
                          </span>
                        )}
                      </span>
                    </td>
                  )
                })}
              </tr>

              {/* DUI row */}
              <tr>
                <td className="station-cell" style={{ paddingLeft: 14 }}>
                  <span className="tooltip-wrap tooltip-down" style={{ cursor: 'help' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.06em' }}>DUI</div>
                    <span className="tooltip-box" style={{ fontSize: 12, lineHeight: 1.7 }}>
                      {'Distribution Uniformity Index\n'}
                      {'Qatardakı vaqonlar arasında\n'}
                      {'sərnişinlərin bərabər paylanması.\n'}
                      {'\nNorma: ≥ 0.7 = yaxşı\n'}
                      {'0.5–0.7 = xəbərdarlıq\n'}
                      {'< 0.5 = kritik'}
                    </span>
                  </span>
                </td>
                {(metrics?.dui ?? [null, null, null, null]).map((d, i) => {
                  const cs = duiColorSet(d?.dui ?? null)
                  return (
                    <td key={i} style={{ background: cs.bg, verticalAlign: 'middle', textAlign: 'center' }}>
                      <span className="tooltip-wrap tooltip-down">
                        <div>
                          <div style={{ color: cs.color, fontWeight: 700, fontSize: 18, lineHeight: 1.2 }}>
                            {d ? d.dui : '—'}
                          </div>
                          {d && (
                            <div style={{ fontSize: 9, color: cs.color, opacity: 0.75, marginTop: 2, letterSpacing: '0.04em' }}>
                              {DUI_STATUS_AZ[d.status] ?? d.status}
                            </div>
                          )}
                        </div>
                        {d && (
                          <span className="tooltip-box" style={{ fontSize: 12, lineHeight: 1.7 }}>
                            {`Distribution Uniformity Index (${TIME_LABELS[i]})\n`}
                            {`DUI = ${d.dui}\n`}
                            {`Status: ${DUI_STATUS_AZ[d.status] ?? d.status}\n`}
                            {`Nümunə qatarlar: ${d.trains_sampled} (${d.day_type})\n`}
                            {d.per_train?.map(t => `  Qatar ${t.train_id}: DUI ${t.dui}, yük ${t.mean_load}`).join('\n')}
                            {'\nNorma: ≥0.7 yaxşı, <0.5 kritik'}
                          </span>
                        )}
                      </span>
                    </td>
                  )
                })}
              </tr>
            </tbody>
          </table>

          {/* Divider between sections */}
          <div style={{ height: 1, background: 'var(--border)' }} />

          {/* Station Affect table */}
          {!loading && rows.length > 0 && (
            <table className="load-table" style={{ tableLayout: 'fixed', width: '100%' }}>
              <colgroup>
                <col style={{ width: '22%' }} />
                <col style={{ width: '19.5%' }} />
                <col style={{ width: '19.5%' }} />
                <col style={{ width: '19.5%' }} />
                <col style={{ width: '19.5%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', paddingLeft: 14 }}>Stansiya Təsiri</th>
                  {TIME_LABELS.map(l => <th key={l}>{l}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(r => {
                  const proj = projections[r.id]
                  const ph   = proj?.horizon ?? 999
                  const f    = proj?.effect_factor ?? null
                  const p    = (min) => proj && min >= ph
                  const tot  = metrics?.tot  ?? [1, 1, 1, 1]
                  const btot = metrics?.btot ?? [1, 1, 1, 1]

                  // TPB share per time slot (entries / total_network_entries)
                  const shares = r.e.map((e, i) => {
                    const entries = p(i * 15) && f != null ? Math.round(e * f) : e
                    return tot[i] > 0 ? entries / tot[i] : 0
                  })
                  const bshares = r.be.map((be, i) => btot[i] > 0 ? be / btot[i] : 0)

                  return (
                    <tr key={r.id} className={proj ? 'row-projected' : ''}>
                      <td className="station-cell" style={{ paddingLeft: 14 }}>
                        <span>{r.name}</span>
                        <span className="entries-sub">{r.entries.toLocaleString()} pax</span>
                        {proj && <span className="proj-badge">projected</span>}
                      </td>
                      {shares.map((share, i) => (
                        <StationAffectCell
                          key={i}
                          share={share}
                          bshare={bshares[i]}
                          load={r.loads[i]}
                          projected={p(i * 15)}
                          name={r.name}
                          entries={r.e[i]}
                          timeLabel={TIME_LABELS[i]}
                        />
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

    </div>
  )
}

const DUI_RISK_HINT = {
  YÜKSƏK: 'Platforma 60%+ yüklüdür — vaqon seçimi chaotikdir',
  ORTA:   'Sərnişinlər sevimli vaqona üstünlük verir',
  aşağı:  'Azad platforma — paylanma yaxşıdır',
}

function StationAffectCell({ share, bshare, load, projected = false, name = '', entries = 0, timeLabel = '' }) {
  if (share == null) return <td style={{ color: 'var(--text-muted)' }}>—</td>

  const risk = stationDuiRisk(load)

  let col, bg
  if (share > 0.08)      { col = '#ef4444'; bg = 'rgba(239,68,68,0.12)' }
  else if (share > 0.05) { col = '#f59e0b'; bg = 'rgba(245,158,11,0.10)' }
  else                   { col = '#22c55e'; bg = 'rgba(34,197,94,0.08)' }

  const cellStyle = projected
    ? { background: bg, outline: '2px solid var(--blue-light)', outlineOffset: '-2px', textAlign: 'center' }
    : { background: bg, textAlign: 'center' }

  const fmt = (v) => (v * 100).toFixed(1) + '%'

  const tooltipText = [
    `${name} — ${timeLabel}`,
    `──────────────────`,
    `Şəbəkə payı:  ${fmt(share)}`,
    bshare != null ? `Norma:        ${fmt(bshare)}` : null,
    entries > 0 ? `Giriş:        ${entries.toLocaleString()} nəf/15 dəq` : null,
    risk ? `` : null,
    risk ? `DUI riski: ${risk.label}` : null,
    risk ? DUI_RISK_HINT[risk.label] : null,
  ].filter(l => l !== null).join('\n')

  return (
    <td style={cellStyle}>
      <span className="tooltip-wrap" style={{ display: 'flex', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <span style={{ color: col, fontWeight: 700, fontSize: 13 }}>{fmt(share)}</span>
          {bshare != null && (
            <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>/ {fmt(bshare)}</span>
          )}
          {risk && (
            <span style={{ fontSize: 11, fontWeight: 700, color: risk.color }}>/ {risk.label}</span>
          )}
        </div>
        <span className="tooltip-box" style={{ fontSize: 12, lineHeight: 1.7, minWidth: 210 }}>
          {tooltipText}
        </span>
      </span>
    </td>
  )
}
