import { useState, useEffect, useCallback } from 'react'
import { fetchNetworkEvents } from '../api.js'
import { formatStation, addMinutes } from '../utils.js'
import ActionModal from './ActionModal.jsx'
import Modal from './Modal.jsx'

const HORIZONS = [
  { label: 'indi',    minutes: 0  },
  { label: '+15dəq',  minutes: 15 },
  { label: '+30dəq',  minutes: 30 },
  { label: '+45dəq',  minutes: 45 },
]

export default function EventsFeed({ timestamp, onActionApplied }) {
  const [groups, setGroups]             = useState([])
  const [loading, setLoading]           = useState(false)
  const [error, setError]               = useState(null)
  const [activeEvent, setActiveEvent]   = useState(null)
  const [appliedMap, setAppliedMap]     = useState({})
  const [cancelTarget, setCancelTarget] = useState(null)

  const refresh = useCallback(() => {
    setLoading(true)
    setError(null)
    Promise.all(
      HORIZONS.map(h => fetchNetworkEvents(addMinutes(timestamp, h.minutes))
        .then(d => ({ horizon: h, events: (d.stations || []).flatMap(s => s.events || []) }))
      )
    )
      .then(results => {
        const seen = new Set()
        const grouped = []
        for (const { horizon, events } of results) {
          const unique = events.filter(e => {
            const key = `${e.station_id}:${e.event_type}`
            if (seen.has(key)) return false
            seen.add(key)
            return true
          })
          if (unique.length > 0) grouped.push({ horizon, events: unique })
        }
        setGroups(grouped)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [timestamp])

  useEffect(() => { refresh() }, [refresh])

  const totalCount = groups.reduce((n, g) => n + g.events.length, 0)

  return (
    <section className="section">
      <div className="section-header">
        <span className="section-title">Xəbərdarlıqlar ({totalCount})</span>
        {loading ? <span className="spinner" /> : (
          <button className="btn btn-sm" onClick={refresh}>Yenilə</button>
        )}
      </div>
      <div className="section-body">
        {error && <p className="error-msg">Xəta: {error}</p>}
        {!loading && totalCount === 0 && !error && (
          <p className="empty-state">Aktiv və ya gözlənilən xəbərdarlıq yoxdur</p>
        )}
        <div className="events-list">
          {groups.map(({ horizon, events }) => (
            <div key={horizon.label}>
              <div className="horizon-label">
                {horizon.minutes === 0 ? '⚡ İndi' : `⏱ ${horizon.minutes} dəq sonra`}
              </div>
              {events
                .sort((a, b) => ({ critical: 0, warning: 1, info: 2 }[a.severity] ?? 3) - ({ critical: 0, warning: 1, info: 2 }[b.severity] ?? 3))
                .map(e => (
                  <EventCard
                    key={e.event_id}
                    event={e}
                    appliedList={appliedMap[e.event_id] || []}
                    onAction={() => setActiveEvent({ event: e, horizon })}
                    onCancelClick={(entry) => setCancelTarget({ event: e, entry, index: (appliedMap[e.event_id] || []).indexOf(entry) })}
                  />
                ))
              }
            </div>
          ))}
        </div>
      </div>

      {cancelTarget && (
        <Modal title="Tədbiri Ləğv Et" onClose={() => setCancelTarget(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Tətbiq edilib: <strong style={{ color: 'var(--text)' }}>{formatStation(cancelTarget.event.station_id)}</strong>
            </p>
            <div style={{ background: 'var(--card)', borderRadius: 6, padding: '10px 14px', fontSize: 13 }}>
              <strong>{cancelTarget.entry?.actionTitle}</strong>
              {cancelTarget.entry?.snap && (
                <p style={{ marginTop: 4, fontSize: 12, color: 'var(--text-muted)' }}>
                  Tədbirdən sonra proqnoz yükü: {Math.round(cancelTarget.entry.snap.platform_load * 100)}%
                </p>
              )}
            </div>
            <button
              className="btn"
              style={{ background: 'var(--red)', width: '100%' }}
              onClick={() => {
                const id = cancelTarget.event.event_id
                setAppliedMap(m => {
                  const list = (m[id] || []).filter(e => e !== cancelTarget.entry)
                  if (list.length === 0) { const n = { ...m }; delete n[id]; return n }
                  return { ...m, [id]: list }
                })
                const remaining = (appliedMap[id] || []).filter(e => e !== cancelTarget.entry)
                const lastSnap = remaining.at(-1)?.snap ?? null
                if (onActionApplied) onActionApplied(cancelTarget.event.station_id, lastSnap, cancelTarget.entry.horizonMinutes)
                setCancelTarget(null)
              }}
            >
              Tədbiri Ləğv Et
            </button>
          </div>
        </Modal>
      )}

      {activeEvent && (
        <ActionModal
          event={activeEvent.event}
          timestamp={addMinutes(timestamp, activeEvent.horizon.minutes)}
          horizonMinutes={activeEvent.horizon.minutes}
          existingProjection={(appliedMap[activeEvent.event.event_id] || []).at(-1)?.snap ?? null}
          onClose={() => setActiveEvent(null)}
          onApplied={(snap, horizonMinutes, actionTitle, neighborProjections) => {
            const id = activeEvent.event.event_id
            setAppliedMap(m => ({
              ...m,
              [id]: [...(m[id] || []), { actionTitle, snap, horizonMinutes }]
            }))
            if (onActionApplied) onActionApplied(activeEvent.event.station_id, snap, 15, neighborProjections)
          }}
        />
      )}
    </section>
  )
}

const SEVERITY_AZ = { critical: 'kritik', warning: 'xəbərdarlıq', info: 'məlumat' }

function EventCard({ event: e, appliedList, onAction, onCancelClick }) {
  return (
    <div className="event-card">
      <div className="event-top">
        <span className={`badge badge-${e.severity}`}>{SEVERITY_AZ[e.severity] ?? e.severity}</span>
        <span className="event-station">{formatStation(e.station_id)}</span>
        <div className="event-actions-col">
          {appliedList.map((entry, i) => (
            <button key={i} className="event-actioned-badge" onClick={() => onCancelClick(entry)}>
              ✓ {entry.actionTitle}
            </button>
          ))}
          <button className="btn btn-sm event-action-btn" onClick={onAction}>
            Tədbir Gör
          </button>
        </div>
      </div>
      <div className="event-type">{e.title}</div>
      <div className="event-type">{e.description}</div>
    </div>
  )
}
