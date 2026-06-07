export function addMinutes(ts, minutes) {
  const [date, time] = ts.replace(' ', 'T').split('T')
  const [h, m] = time.split(':').map(Number)
  const total = h * 60 + m + minutes
  const nh = Math.floor(total / 60) % 24
  const nm = total % 60
  return `${date}T${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}:00`
}

export function getDemoTimestamp() {
  const now = new Date()
  const h = now.getHours()
  const m = Math.floor(now.getMinutes() / 15) * 15
  return `2026-02-16T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`
}

export function minutesToTimestamp(minutes) {
  const h = Math.floor(minutes / 60)
  const m = Math.floor(minutes / 15) * 15 % 60
  return `2026-02-16T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`
}

export function timestampToMinutes(ts) {
  const [, time] = ts.split('T')
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function formatTime(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function formatSecondsToTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600) % 24
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
}

const STATION_NAMES = {
  '20_yanvar':          '20 Yanvar',
  '28_may':             '28 May',
  '8_noyabr':           '8 Noyabr',
  avtovagzal:           'Avtovağzal',
  azadliq_prospekti:    'Azadlıq Prospekti',
  bakmil:               'Bakmil',
  cefer_cabbarli:       'Cəfər Cabbarlı',
  dernegul:             'Dərnəgül',
  ehmedli:              'Əhmədli',
  elmler_akademiyasi:   'Elmlər Akademiyası',
  genclik:              'Gənclik',
  hezi_aslanov:         'Həzi Aslanov',
  i_ceriseher:          'İçərişəhər',
  i_nsaatcilar:         'İnşaatçılar',
  koroglu:              'Koroğlu',
  memar_ecemi_b:        'Memar Əcəmi (B)',
  memar_ecemi_y:        'Memar Əcəmi (Y)',
  neftciler:            'Neftçilər',
  nerimanov:            'N. Nərimanov',
  nesimi:               'Nəsimi',
  nizami:               'Nizami',
  qara_qarayev:         'Qara Qarayev',
  sahil:                'Sahil',
  ulduz:                'Ulduz',
  xalqlar_dostlugu:     'Xalqlar Dostluğu',
  hatai:                'Hətai',
  avtovagzal:           'Avtovağzal',
}

export function formatStation(id) {
  return STATION_NAMES[id] ?? id.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

export function loadColor(load) {
  if (load >= 0.85) return 'var(--red)'
  if (load >= 0.70) return 'var(--orange)'
  if (load >= 0.50) return 'var(--yellow)'
  return 'var(--green)'
}

export function severityColor(s) {
  if (s === 'critical') return 'var(--red)'
  if (s === 'warning')  return 'var(--yellow)'
  return 'var(--blue-light)'
}

export function fmtPct(load) {
  return `${Math.round(load * 100)}%`
}
