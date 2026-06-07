# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MetroBAKU is an AI-driven digital twin simulation platform for the Baku Metro system, built for Metro Hackathon 2026. It enables operators to query real-time station states, detect congestion events, and simulate interventions.

**Status: Backend ✅ core complete. Frontend ✅ functional MVP + signals. TPB/DUI метрики в разработке.**

## Commands

### Root Makefile (all commands run from repo root)

```bash
make build       # Build all images (preprocessing + backend + frontend)
make bup         # Build + start backend and frontend
make up          # Start backend and frontend
make down        # Stop all services
make re          # Restart everything (down + build + up)
make re_back     # Restart backend only
make re_front    # Restart frontend only
make re_preproc  # Rebuild and run preprocessing
make back_logs   # Stream backend logs
make front_logs  # Stream frontend logs
make clean       # Remove all __pycache__ directories
make fclean      # clean + wipe data/compact/
make ps          # Show running containers
```

### Validation

```bash
python3 scripts/validate_api.py   # Run 19 API assertions (all should pass)
./scripts/smoke_test.sh           # Quick HTTP status check for all endpoints
```

## Architecture

### Data flow

```
data/raw/  (CSV, XLSX, PDF)
    ↓  services/preprocessing
data/compact/  (7 Parquet files)
    ↓  CompactDataRepository (lazy-loaded singleton)
    ↓  Engine layer (pure functions)
    ↓  FastAPI routers (port 8000)
    ↓  React frontend (port 3000)
```

### Services

- **`services/backend/`** — FastAPI app (port 8000).
- **`services/preprocessing/`** — One-shot ETL. Run `make re_preproc` after adding raw data.
- **`services/frontend/`** — React + Vite app (port 3000). Hot reload via volume mount.

### Compact Parquet layer (`data/compact/`)

| File | Description | Key columns |
|------|-------------|-------------|
| `station_flow_15min.parquet` | 15-min flows 2025-01-01→2026-03-31 | timestamp, station_id, entries |
| `realtime_entry_proxy.parquet` | Real ticketing data for 2026-02-16 only | timestamp, station_id, entries_qr/nfc/sc |
| `station_daily_profile.parquet` | Avg profile by day_type | station_id, **day_type** (weekday/saturday/sunday), minute_of_day, avg_entries |
| `station_capacity_model.parquet` | Infrastructure per station | station_id, turnstiles, escalators, platform_capacity, transfer_capacity, **train_capacity** |
| `wagon_density_profile.parquet` | Per-wagon load | **day_type**, train_id, wagon_id, load |
| `timetable_structured.parquet` | Train schedules (3 branches only) | line, direction, station, arrival_time |
| `train_specs.parquet` | **NEW** Official wagon specs | model, wagon_type, max_capacity (308-330 pax) |

**Key data facts:**
- `train_capacity = 1650 pax/train` (official: 5 wagons × 330 pax/wagon)
- Real-time simulation uses `2026-02-16` data mapped to current time-of-day
- Baseline uses `?baseline=true` param which queries `station_daily_profile` for correct day_type
- Demo time `17:30` shows Sahil overload building to 59% at +30, Nizami escalating to 45% at +45 — good for presentations

### Backend layers (`services/backend/app/`)

| Layer | Path | Role |
|-------|------|------|
| Core | `core/` | Settings, data repository, station normalization |
| Engine | `engine/` | Snapshot computation, event detection, scenario simulation |
| API | `api/` | FastAPI routers |
| Schemas | `schemas/` | Pydantic request/response models |
| Config | `config/` | YAML files — edit these to change thresholds without code changes |

### Key engine files

- **`engine/snapshot_engine.py`** — `build_station_snapshot()` 3-tier fallback: realtime → historical → baseline. `build_baseline_snapshot()` forces daily_profile with correct day_type.
- **`engine/event_detector.py`** — Detects `platform_overload_risk` (≥0.40) and `transfer_congestion_risk` (queue ≥100).
- **`engine/scenario_engine.py`** — `simulate_network()` with station_entries, capacity_multiplier, station_closed modifiers. Returns `scenario_events`.
- **`engine/operator_action_engine.py`** — All 5 actions now return real snapshots. Supports `override_entries` for cumulative action compounding.

### All 5 operator actions (all return snapshot now)

| action_id | Mechanism | Default param |
|-----------|-----------|---------------|
| `redirect_passengers` | entries × (1 - ratio) | 0.25 (25%) |
| `increase_train_frequency` | entries - (entries × ratio) | 1.5× |
| `send_staff_to_platform` | entries × (1 - staff×2%, max 20%) | 5 staff |
| `open_extra_passage` | transfer_capacity × (1 + boost) | 0.20 (20%) |
| `send_staff_to_transfer` | transfer_capacity × (1 + staff×3%, max 30%) | 5 staff |

### API surface (key endpoints)

- `GET /snapshots/network?timestamp=&baseline=` — `baseline=true` returns statistical profile for correct day_type
- `GET /events/network?timestamp=` — used for now, +15, +30, +45 min alerts
- `POST /scenarios/sim` — body: `{timestamp, modifiers: {station_entries, capacity_multiplier, station_closed}}`
- `POST /actions/apply` — body: `{action_id, timestamp, station_id, value, override_entries?}`

### Frontend (`services/frontend/src/`)

React + Vite. All API calls in `api.js`. Station display names in `utils.js → STATION_NAMES`.

**Key components:**

| Component | What it does |
|-----------|-------------|
| `Header.jsx` | Live clock (local time), Demo mode (Setup→Running with HH:MM input) |
| `NetworkStatus.jsx` | Top-N stations table: NOW \| +15 \| +30 \| +45 with baseline comparison. Accepts `projections` prop for post-action overlay |
| `EventsFeed.jsx` | Predictive alerts for now/+15/+30/+45 with "Take Action" button per event |
| `ActionModal.jsx` | **Digital Twin modal**: runs all 5 simulations in parallel, ranks by effectiveness, shows recommended action (★), requires comment if non-recommended chosen |
| `LineView.jsx` | Collapsible metro line diagram (hidden by default) |

**Time handling (critical):**
- `getDemoTimestamp()` uses `now.getHours()` directly (NOT `.toISOString()`) to avoid UTC offset bug
- Demo maps current local time → `2026-02-16T{HH}:{MM}:00`
- Baseline fetched via `fetchNetworkBaseline(ts)` → `?baseline=true` (NOT the old 2030-year hack)

**Projection logic in NetworkStatus:**
- `projections[stationId] = { platform_load, entries, effect_factor, horizon }`
- `effect_factor` is CUMULATIVE (each new action multiplies previous factor)
- Projection applies to all columns where `col_minutes >= horizon` (horizon=15 means NOW unchanged)
- `scale(orig) = orig × effect_factor`

## Core Metrics — TPB & DUI

**Это основа всей системы.** Два параметра полностью описывают эффективность работы метро и напрямую связаны с выручкой.

### Бизнес-логика

```
ЦЕЛЬ: максимум перевезённых пассажиров = максимум выручки

СПОСОБ 1: правильное кол-во поездов под спрос  →  TPB
СПОСОБ 2: максимальная загрузка каждого поезда →  DUI
```

---

### TPB — Train-Passenger Balance

**Смысл:** насколько правильно количество поездов в смене относительно числа пассажиров в системе.

**Формула:**
```
TPB = пассажиры_в_системе(t) / (поездов_в_смене(t) × вместимость_поезда)

Норма:    TPB 0.5–0.8  → баланс
Мало:     TPB < 0.5    → лишние поезда → лишние расходы
Много:    TPB > 0.8    → не хватает поездов → люди ждут → потеря пассажиров
```

**Известные константы:**
- `вместимость_поезда = 1,650 пасс.` (5 вагонов × 330 пасс/вагон, официальные данные)
- `поездов_в_смене`: avg 22–24 пары/час, пик 33–34, рекорд 35, всего в парке 72
- Минимальный интервал на текущей инфраструктуре: **105 секунд**
- Через 5 лет (новая инфраструктура): **90 секунд** → +15% пропускная способность

**Как считаем NOW:**
```
пассажиры_в_системе ≈ Σ entries(все станции, последние 30 мин)
                     - Σ (поездов_прошедших × вместимость × avg_occupancy)

поездов_в_смене = из диспетчерского плана (22–34 пары/час)
```
⚠️ Прямых данных нет — используем аппроксимацию через турникеты + расписание.
С WiFi в вагонах → прямой подсчёт устройств = точный реал-тайм.

**Как считаем +15/+30/+45:**
```
entries_predicted(t+n) = baseline(t+n)           ← station_daily_profile
                       × anomaly_factor            ← actual_now / baseline_now
                       × weather_factor            ← дождь +10–25%, жара +5–10%
                       × event_factor              ← матч/концерт у станции +30–80%
                       × traffic_factor            ← пробки +3–7%

decay по времени:  +15 → 0.75,  +30 → 0.50,  +45 → 0.25

TPB_predicted(t+n) = entries_predicted(t+n, all stations) / (scheduled_trains × 1650)
```

**Связь с выручкой:**
- TPB > 0.8 → часть пассажиров не вмещается → ждут следующий поезд → часть уходит → потеря 0.60₼/чел
- TPB < 0.5 → поезда идут полупустыми → те же расходы, меньше выручки + лишний износ

---

### DUI — Distribution Uniformity Index

**Смысл:** насколько равномерно пассажиры распределены по вагонам одного поезда.

**Формула:**
```
DUI = 1 - std(загрузка_вагона_i) / mean(загрузка_вагона_i)

DUI = 1.0  → идеально равномерно (все вагоны одинаково загружены)
DUI = 0.7  → умеренная неравномерность, приемлемо
DUI < 0.5  → критическая неравномерность — часть вагонов переполнена, часть пустая

Пример:
  Вагоны: 80%, 90%, 40%, 85%, 30%  →  mean=65%, std=24%  →  DUI = 1 - 24/65 = 0.63
```

**Порог применимости:**
```
if mean(загрузка_вагонов) < 15%:
    DUI = null   # не показываем — мало пассажиров, проблемы нет
```

**Как считаем NOW:**
```
DUI(now) = из wagon_density_profile (weekday/saturday/sunday) по текущему часу
```
⚠️ Историческое среднее, не реал-тайм. Реал-тайм возможен только с датчиками в вагонах или WiFi.

**Имеющиеся данные для DUI baseline:**
- `Passenger_density_16.02.2026.xlsx` — поминутная загрузка каждого вагона (weekday)
- `Density_shenbe gunu.xlsx` — суббота
- `Density_bazar gunu.xlsx` — воскресенье
- Формат: sheet=train_id, columns=wagon_id, values=% загрузки (1-минутное разрешение)
- Ограничение: только 4–6 конкретных поездов, не все 72

**Как считаем +15/+30/+45:**
```
DUI_predicted(t+n) = baseline_DUI(t+n, day_type)    ← из wagon_density_profile
                   × f(TPB_predicted(t+n))           ← высокий TPB → DUI улучшается
```

**Связь TPB → DUI:**
```
Высокий TPB → давка на платформе → пассажиры берут любой вагон → DUI улучшается
Низкий TPB  → свободно → люди идут к "любимому" вагону → DUI падает
```
→ Тропинка и WiFi дают максимальный эффект именно при **низком TPB** (есть свобода выбора).

**Связь с выручкой:**
- DUI низкий → 2–3 вагона перегружены → преждевременный износ → внеплановый ремонт
- DUI низкий → часть вагонов недозагружена → потерянная выручка при том же составе поезда
- Пример: DUI 0.55 → avg wagon 65%, но вагон 1 = 95%, вагон 5 = 25%
  → при выравнивании до DUI 0.90: тот же поезд везёт на +8–12% больше пассажиров

---

### Коэффициенты предикшена (откуда брать)

| Фактор | Коэффициент | Источник |
|--------|------------|---------|
| Дождь | +10–25% к entries | Международные исследования (TfL, MTA) |
| Жара >35° | +5–10% | Tokyo Metro studies |
| Пробки +10% | +3–7% к метро | European mobility research |
| Матч/концерт у станции | +30–80% | YAML-файл событий (ручной) |
| Текущая аномалия | actual/baseline | Считаем из реал-тайм данных |

**Калибровка для Баку:** у нас есть 15 месяцев исторических записей + можно получить архивную погоду (OpenMeteo API, бесплатно) за тот же период → регрессия даёт коэффициенты конкретно для Бакинского метро.

---

### Действия оператора и влияние на TPB/DUI

| Экшен | → TPB | → DUI | Частота | Сложность |
|-------|-------|-------|---------|-----------|
| Увеличить поезда | ↓ (баланс) | ↓ (меньше давки → кластеризация) | ежедн. | 2/5 |
| Закрыть вход | ↓ | → | раз/нед | 0/5 (высок. негатив) |
| Изменить эскалатор | ↓ умеренно | → | нескол./нед | 2/5 |
| Привлечь персонал | ↓ немного | ↑ (направляют) | раз/мес | 1.5/5 |
| **WiFi манипуляция** | ↓ | ↑↑ | авто | разовая (железо) |
| **Любимая тропинка** | → | ↑↑ | авто | разовая (наклейки) |

---

### Источники данных NOW vs предикшен

| | NOW | +15/+30/+45 |
|--|-----|-------------|
| **TPB entries** | ✅ турникеты реал-тайм | 📈 baseline × anomaly × weather × events |
| **TPB trains** | ⚠️ из диспетчерского плана | 📈 из запланированного расписания |
| **DUI** | ⚠️ исторический профиль | 📈 baseline × f(TPB_predicted) |
| **DUI реал-тайм** | 🔜 WiFi в вагонах | 🔜 WiFi в вагонах |

---

## Pending items (priority order)

### 1. Убрать DEV/DEMO событие (~5 мин)
В `config/events_calendar.yaml` удалить блок "F1 Baku — Race Weekend (DEMO)" перед финальным демо.

### 2. Anomaly correction в предикшене (~1ч)
В `engine/snapshot_engine.py` в `build_baseline_snapshot()` добавить:
```python
anomaly = actual_entries_now / baseline_entries_now
predicted(t+n) = baseline(t+n) × anomaly^(1 - n/60)
# decay: +15→0.75, +30→0.50, +45→0.25
```
Это уже интегрировано в weather/event факторы. Нужно добавить anomaly поверх.

### 3. TPB метрика в бэкенде (~2ч)
Формула: `TPB = Σ entries(all stations, 30min) / (trains_in_service × 1650)`
- trains_in_service оценивать по времени суток (22-24 avg, 33-34 peak часы 7-9, 17-20)
- Добавить в `/snapshots/network` ответ как network-level метрику

### 4. DUI метрика в бэкенде (~1.5ч)
Из `wagon_density_profile.parquet`: `DUI = 1 - std(wagon_load) / mean(wagon_load)`
- if mean < 0.15 → null
- Baseline по minute_of_day и day_type

### 5. TPB и DUI в UI (~2ч)
В NetworkStatus таблице вторая строка под каждой станцией.

### 6. Переименовать экшены под реальные (~1ч)
- increase_train_frequency → "Увеличить поезда"
- redirect_passengers → "Закрыть вход"
- open_extra_passage → "Изменить эскалатор"
- send_staff_to_platform → "Привлечь персонал"
- send_staff_to_transfer → убрать (дублирует)
- Добавить WiFi и Тропинка как innovation actions

## Known issues / design decisions

- **Real-time data:** Only `2026-02-16` has real ticketing data. All other dates use historical 15-min flows or daily profile baseline.
- **Timetable coverage:** Only 3 branch lines. Red/Green main lines missing (no PDF source).
- **Exits data:** Always null — ticketing system only captures entries.
- **train_capacity:** Official value 1605 pax/train (5 wagons × avg 321). Used in snapshot responses but not yet in load calculation (platform_load still uses infrastructure-based capacity).
- **Scenario duplicate endpoint:** Only `/scenarios/sim` used. Old `/scenarios/simulate` removed.

## Demo guide

For presentations, use Demo mode at `17:30` — this shows Sahil escalating to 59% at +30 and Nizami reaching 45% at +45. Then:
1. Click "Take Action" on Sahil alert
2. System runs Digital Twin — ranks all 5 actions
3. Apply recommended → table updates showing projected load reduction
4. Can apply multiple actions cumulatively
