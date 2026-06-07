# 🚀 MetroBAKU Digital Twin - İşə Salma Bələdçisi

Bu layihə rəqəmsal ekiz texnologiyası əsasında Bakı Metropoliteninin 2.5D xəritəsini və idarəetmə panelini təqdim edir.

## 🛠️ Tələblər
- Python 3.11+
- Node.js 20+
- npm

---

## 1. Backend-in İşə Salınması (FastAPI)

1. **Backend qovluğuna keçin:**
   ```powershell
   cd services/backend
   ```
2. **Asılılıqları yükləyin:**
   ```powershell
   pip install -r requirements.txt
   ```
3. **Məlumatları hazır edin:**
   Backend-in məlumatları oxuması üçün `data` qovluğu `services/backend` içində olmalıdır:
   ```powershell
   Copy-Item -Path "../../data" -Destination "data" -Recurse -Force
   ```
4. **Serveri başladın:**
   ```powershell
   python -m uvicorn app.main:app --reload --port 8000
   ```

---

## 2. Frontend-in İşə Salınması (React + Vite)

1. **Frontend qovluğuna keçin:**
   ```powershell
   cd services/frontend
   ```
2. **Paketləri yükləyin:**
   ```powershell
   npm install
   ```
3. **Proyekti başladın:**
   ```powershell
   npm run dev
   ```
   *İnterfeysə daxil olmaq üçün brauzerdə `http://localhost:3000` ünvanını açın.*

---

## 🔍 Problemlərin Həlli

- **Bağlantı xətası:** Brauzerin konsolunda (F12) "Connection Refused" görürsünüzsə, backend-in işlədiyindən və 8000 portunda olduğundan əmin olun.
- **API Ünvanı:** `services/frontend/src/api.js` faylında backend ünvanını yoxlayın.
- **Port Məşğuldursa:** Əgər 8000 portu məşğuldursa, uvicorn-u `--port 8001` ilə başladın və frontend-də API ünvanını güncəlləyin.

---
BakuMetroHack 2026 🚇

## Current 2.5D Scene Data Layers

`/statistics` sehifesindeki `MetroScene` backendden gelen bu data qatlarini istifade edir:

- `/snapshots/network`: station entry, load, queue, capacity, turnstile, escalator.
- `/events/network`: risk beacon, severity color, suggested action orbit.
- `/lines`: metro xettleri ve station connectivity.
- `/operator-actions`: selected station ucun action labels.
- `/timetable/next`: selected station ucun arrival pulse ve time chips.
- `/timetable/directions`: timetable coverage KPI.
- `/trains/wagon-density`: floating mini train/wagon density board.
- `/trains/scene`: backend-controlled train number, route, progress and animation speed.

Visual meaning:
- pillar height = entries + platform load + queue pressure.
- base disk = capacity.
- blue/green small towers = turnstile/escalator infrastructure.
- red rings = queue pressure.
- octahedron beacon = active event.
- floating train bars = wagon load.
- moving trains = `/trains/scene.speed_multiplier` and `progress_ratio`.

## 3D Ucun Butun Istifade Oluna Bilen Metro Datalari

Full data catalog: `DATA_CATALOG.md`.

Backend compact layer:

- `station_flow_15min.parquet`
  - 908,970 row, 27 station, `2025-01-01 00:00` -> `2026-03-31 23:45`
  - columns: `timestamp`, `station_id`, `entries`, `exits`
  - 3D use: time slider, station pillar animation, line heat flow, peak-hour replay.
- `realtime_entry_proxy.parquet`
  - 2,164 row, 27 station, `2026-02-16 00:00` -> `2026-02-17 03:45`
  - columns: `timestamp`, `station_id`, `entries_qr`, `entries_nfc`, `entries_sc`
  - 3D use: payment-type layers, live entry particles, QR/NFC/SC stacked bars.
- `station_daily_profile.parquet`
  - 2,585 row, 27 station
  - columns: `station_id`, `minute_of_day`, `avg_entries`, `avg_exits`
  - 3D use: baseline ghost layer, expected-vs-current difference, forecast ribbon.
- `station_capacity_model.parquet`
  - 27 station
  - columns: `station`, `station_id`, `turnstiles`, `escalators`, `platform_capacity`, `transfer_capacity`
  - 3D use: capacity base disk, turnstile/escalator mini towers, overload threshold.
- `wagon_density_profile.parquet`
  - 25,005 row, `2026-04-16 06:00` -> `2026-04-17 00:45`
  - columns: `timestamp`, `station`, `train_id`, `wagon_id`, `load`
  - 3D use: mini train board, wagon heat bars, imbalance score, crowded wagon guidance.
- `timetable_structured.parquet`
  - 1,513 row
  - columns: `line`, `direction`, `station`, `arrival_time`, `source_file`
  - 3D use: arrival pulses, train movement hints, route labels, next-arrival chips.

Backend endpoints for 3D:

- `GET /stations`: station IDs.
- `GET /lines`: line topology and station order.
- `GET /lines/{line_id}/snapshot?timestamp=...`: one line state.
- `GET /snapshots/network?timestamp=...`: all station state.
- `GET /snapshots/station/{station_id}?timestamp=...`: selected station detail.
- `GET /events/network?timestamp=...`: risk layer.
- `GET /events/station/{station_id}?timestamp=...`: station risk detail.
- `GET /trains/wagon-density?timestamp=...`: train/wagon load.
- `GET /timetable`, `/timetable/next`, `/timetable/directions`: schedule layer.
- `GET /operator-actions`, `POST /actions/apply`: action layer and simulated result.
- `POST /scenarios/sim`: scenario/digital-twin what-if layer.
- `POST /recommendations/ai`: placeholder recommendation text/actions.

Config data:

- `metro_lines.yaml`: red/green/shared/branch/light_green/purple station order.
- `event_types.yaml`: platform overload + transfer congestion action mapping.
- `severity.yaml`: info/warning/critical thresholds.
- `event_thresholds.yaml`: event trigger thresholds.
- `operator_actions.yaml`: redirect, frequency, staff, extra passage actions.
- `scenario_parameters.yaml`: entries multiplier, capacity multiplier, station closed.
- `station_aliases.yaml`: station ID normalization for raw/compact mismatch.

Raw data sources:

- `total_data_15min.csv`: long-term passenger flow.
- `QR 16.02.2026.csv`, `NFC 16.02.2026.csv`, `SC 16.02.2026.csv`: payment entry streams.
- `Clean_passenger_data_01012025-31032026.csv`: daily historical passenger totals.
- `Infrastructure info.xlsx`: station/turnstile/escalator infrastructure.
- `Passenger_density_16.02.2026.xlsx`: train and wagon density source.
- `data/raw/timetables/*.pdf`: timetable PDF sources.

3D visual mapping checklist:

- station node position = `metroLayout.stationPositions`.
- node color = event severity or load severity.
- node height = `entries + platform_load + queue_estimate`.
- base radius = `platform_capacity + transfer_capacity`.
- red ring count = `queue_estimate`.
- small blue/green towers = `turnstiles` and `escalators`.
- line tube thickness = average connected station entries.
- event beacon = `DetectedEvent.severity/impact_score/confidence`.
- action orbit = `recommended_action_ids` + `operator_actions`.
- train board = `wagon_density_profile` load per wagon.
- arrival pulse = `/timetable/next` rows.
- scenario overlay = `/scenarios/sim` changed station flags.
