const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const json = (r) => { if (!r.ok) throw new Error(r.status); return r.json() }

export const fetchStations       = ()  => fetch(`${BASE}/stations`).then(json)
export const fetchLines          = ()  => fetch(`${BASE}/lines`).then(json)
export const fetchOperatorActions = () => fetch(`${BASE}/operator-actions`).then(json)
export const getOperatorActions  = fetchOperatorActions
export const getNextArrivals        = (stationId, time) => fetch(`${BASE}/timetable/next?station_id=${stationId}&time=${time}`).then(json)
export const getTimetableDirections = ()               => fetch(`${BASE}/timetable/directions`).then(json)
export const getTrainScene          = (ts, wagonTs)    => fetch(`${BASE}/trains/scene?timestamp=${ts}${wagonTs ? `&wagon_timestamp=${wagonTs}` : ''}`).then(json)
export const getWagonDensity        = (ts)             => fetch(`${BASE}/trains/wagon-density?timestamp=${ts}`).then(json)
export const fetchNetworkSnapshot = (ts, nowTs = null) => {
  const q = nowTs ? `&now_ts=${nowTs}` : ''
  return fetch(`${BASE}/snapshots/network?timestamp=${ts}${q}`).then(json)
}
export const fetchNetworkBaseline  = (ts) => fetch(`${BASE}/snapshots/network?timestamp=${ts}&baseline=true`).then(json)
export const fetchNetworkEvents   = (ts) => fetch(`${BASE}/events/network?timestamp=${ts}`).then(json)

export const simulateScenario = (body) =>
  fetch(`${BASE}/scenarios/sim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then(json)

export const applyAction = (body) =>
  fetch(`${BASE}/actions/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then(json)

export const fetchContextFactors = (ts) =>
  fetch(`${BASE}/context/factors?timestamp=${ts}`).then(json)
