# services/backend/app/api/trains.py
from fastapi import APIRouter, Query

import pandas as pd

from app.core.config_loader import load_yaml
from app.core.data_repository import repository
from app.core.settings import settings
from app.core.station_normalizer import canonical_station_id

router = APIRouter(prefix="/trains", tags=["trains"])

WAGON_DENSITY_SCOPE = "observed_wagon_density_sample"
SCENE_TRAIN_SCOPE = "timetable_active_train_slots"
WAGON_DENSITY_COUNT_NOTE = (
    "Train count is the number of trains present in Passenger_density_16.02.2026.xlsx "
    "at the matched timestamp, not the total live fleet count."
)


ROUTE_BY_TIMETABLE_LINE = {
    "branch": "branch_bakmil",
    "light_green": "light_green",
    "purple": "purple",
    "unknown": "red_green_shared",
}

APPROX_HEADWAY_BY_ROUTE = {
    "red_green_shared": 3.0,
    "red": 4.0,
    "green": 5.0,
    "branch_bakmil": 5.0,
    "light_green": 7.0,
    "purple": 5.0,
}


def _minutes(value: str) -> int | None:
    try:
        hour, minute = str(value).split(":", 1)
        return int(hour) * 60 + int(minute)
    except (TypeError, ValueError):
        return None


def _median_headway_minutes(rows: pd.DataFrame) -> float | None:
    if rows.empty:
        return None

    minutes = sorted(
        minute
        for minute in rows["arrival_time"].map(_minutes).dropna().astype(int).tolist()
    )
    diffs = [
        minutes[index + 1] - minutes[index]
        for index in range(len(minutes) - 1)
        if 0 < minutes[index + 1] - minutes[index] <= 60
    ]

    if not diffs:
        return None

    return float(pd.Series(diffs).median())


def _speed_from_headway(headway_minutes: float | None) -> float:
    if not headway_minutes or headway_minutes <= 0:
        return 0.75

    # Visual speed only: lower headway means trains should move faster on the 3D scene.
    return round(float(min(max(6 / headway_minutes, 0.35), 2.2)), 4)


def _timestamp_minute(timestamp: str) -> int:
    requested_ts = pd.to_datetime(timestamp, errors="coerce")
    if pd.isna(requested_ts):
        requested_ts = pd.Timestamp("2026-02-16T08:00:00")

    return requested_ts.hour * 60 + requested_ts.minute


def _time_delta_minutes(target_minute: int, current_minute: int) -> int:
    return int((target_minute - current_minute) % (24 * 60))


def _route_stations_for_direction(route_stations: list[str], direction: str) -> list[str]:
    if "_to_" not in str(direction):
        return route_stations

    start_raw, end_raw = str(direction).split("_to_", 1)
    start = canonical_station_id(start_raw)
    end = canonical_station_id(end_raw)

    canonical_route = [canonical_station_id(station) for station in route_stations]

    if start in canonical_route and end in canonical_route:
        start_index = canonical_route.index(start)
        end_index = canonical_route.index(end)
        if start_index <= end_index:
            return route_stations[start_index : end_index + 1]
        return list(reversed(route_stations[end_index : start_index + 1]))

    if end in canonical_route and canonical_route[-1] == end:
        return route_stations

    if end in canonical_route and canonical_route[0] == end:
        return list(reversed(route_stations))

    return route_stations


def _estimated_trip_minutes(station_ids: list[str], headway_minutes: float | None) -> float:
    segment_count = max(len(station_ids) - 1, 1)
    segment_estimate = segment_count * 2.4
    headway_estimate = (headway_minutes or 3.0) * 1.5
    return round(float(min(max(segment_estimate, headway_estimate, 4.0), 28.0)), 4)


def _active_timetable_slots(
    rows: pd.DataFrame,
    current_minute: int,
    trip_minutes: float,
    headway_minutes: float | None,
) -> list[dict]:
    arrival_minutes = sorted(
        set(
            minute
            for minute in rows["arrival_time"].map(_minutes).dropna().astype(int).tolist()
        )
    )

    active = []
    for arrival_minute in arrival_minutes:
        minutes_to_arrival = _time_delta_minutes(arrival_minute, current_minute)
        if minutes_to_arrival <= trip_minutes:
            progress = 1 - (minutes_to_arrival / max(trip_minutes, 1))
            active.append(
                {
                    "arrival_minute": arrival_minute,
                    "arrival_time": f"{arrival_minute // 60:02d}:{arrival_minute % 60:02d}",
                    "minutes_to_arrival": round(float(minutes_to_arrival), 4),
                    "progress_ratio": round(float(min(max(progress, 0), 0.995)), 4),
                }
            )

    if active:
        return active

    fallback_count = int(min(max(round(trip_minutes / max(headway_minutes or 4, 1)), 1), 8))
    day_progress = current_minute / (24 * 60)
    return [
        {
            "arrival_minute": None,
            "arrival_time": None,
            "minutes_to_arrival": None,
            "progress_ratio": round(float((day_progress + index / fallback_count) % 1), 4),
        }
        for index in range(fallback_count)
    ]


def _approximate_active_slots(
    current_minute: int,
    trip_minutes: float,
    headway_minutes: float,
    phase_offset: float = 0.0,
) -> list[dict]:
    count = int(min(max(round(trip_minutes / max(headway_minutes, 1)), 1), 10))
    phase = ((current_minute + phase_offset) % headway_minutes) / headway_minutes
    slots = []

    for index in range(count):
        progress = (phase + index / count) % 1
        minutes_to_arrival = (1 - progress) * trip_minutes
        arrival_minute = int(round(current_minute + minutes_to_arrival)) % (24 * 60)
        slots.append(
            {
                "arrival_minute": arrival_minute,
                "arrival_time": f"{arrival_minute // 60:02d}:{arrival_minute % 60:02d}",
                "minutes_to_arrival": round(float(minutes_to_arrival), 4),
                "progress_ratio": round(float(min(max(progress, 0), 0.995)), 4),
            }
        )

    return slots


def _append_train_slot(
    trains: list[dict],
    source_trains: list[dict],
    route_id: str,
    route_title: str,
    route_source: str,
    direction: str,
    station_ids: list[str],
    slot: dict,
    slot_index: int,
    route_index: int,
    trip_minutes: float,
    headway: float | None,
    exact_identity_allowed: bool,
) -> None:
    global_index = len(trains)
    observed_train = source_trains[global_index % len(source_trains)] if source_trains else {}
    has_exact_density_identity = (
        exact_identity_allowed
        and bool(source_trains)
        and global_index < len(source_trains)
    )
    slot_id = (
        f"{route_id}:{direction}:{slot['arrival_minute']}"
        if slot["arrival_minute"] is not None
        else f"{route_id}:{direction}:fallback:{slot_index}"
    )
    train_id = observed_train.get("train_id") if has_exact_density_identity else slot_id
    train_number = (
        observed_train.get("train_id")
        if has_exact_density_identity
        else f"T{route_index + 1:02d}-{slot_index + 1:02d}"
    )

    trains.append(
        {
            "train_id": str(train_id),
            "train_number": str(train_number),
            "train_number_source": (
                "Passenger_density_16.02.2026.xlsx sheet name"
                if has_exact_density_identity
                else route_source
            ),
            "identity_exact": has_exact_density_identity,
            "train_model": None,
            "train_model_source": "not_provided_in_dataset",
            "wagon_count": int(observed_train.get("wagon_count", 5) or 5),
            "wagon_ids": [wagon["wagon_id"] for wagon in observed_train.get("wagons", [])],
            "avg_load": round(float(observed_train.get("avg_load", 0.45)), 4),
            "max_load": round(float(observed_train.get("max_load", 0.45)), 4),
            "imbalance_score": round(float(observed_train.get("imbalance_score", 0.0)), 4),
            "route_id": route_id,
            "route_title": route_title,
            "route_source": route_source,
            "direction": direction,
            "route_station_ids": station_ids,
            "progress_ratio": slot["progress_ratio"],
            "loop_route": route_source == "line_config_bidirectional_approximation",
            "arrival_time": slot["arrival_time"],
            "minutes_to_arrival": slot["minutes_to_arrival"],
            "trip_minutes": trip_minutes,
            "speed_multiplier": _speed_from_headway(headway),
            "speed_source": "timetable_headway_estimate" if exact_identity_allowed else "line_config_headway_approximation",
            "speed_exact": False,
            "headway_minutes": round(headway, 4) if headway is not None else None,
            "matched_wagon_timestamp": None,
        }
    )


@router.get("/wagon-density")
def get_wagon_density(
    timestamp: str = Query(..., example="2026-04-16T08:00:00"),
):
    requested_ts = pd.to_datetime(timestamp).floor("15min")

    df = repository.wagon_density_profile.copy()
    df["time_diff_seconds"] = (df["timestamp"] - requested_ts).abs().dt.total_seconds()

    nearest_ts = df.loc[df["time_diff_seconds"].idxmin(), "timestamp"]

    rows = df[df["timestamp"] == nearest_ts].copy()

    train_stats = (
        rows.groupby("train_id")
        .agg(
            avg_load=("load", "mean"),
            max_load=("load", "max"),
            min_load=("load", "min"),
            wagon_count=("wagon_id", "count"),
        )
        .reset_index()
    )

    train_stats["imbalance_score"] = train_stats["max_load"] - train_stats["min_load"]

    trains = []

    for _, train_row in train_stats.iterrows():
        train_id = train_row["train_id"]
        wagon_rows = rows[rows["train_id"] == train_id]

        trains.append(
            {
                "train_id": train_id,
                "timestamp": str(nearest_ts),
                "avg_load": round(float(train_row["avg_load"]), 4),
                "max_load": round(float(train_row["max_load"]), 4),
                "min_load": round(float(train_row["min_load"]), 4),
                "imbalance_score": round(float(train_row["imbalance_score"]), 4),
                "wagon_count": int(train_row["wagon_count"]),
                "wagons": [
                    {
                        "wagon_id": str(w["wagon_id"]),
                        "load": round(float(w["load"]), 4),
                    }
                    for _, w in wagon_rows.sort_values("wagon_id").iterrows()
                ],
            }
        )

    return {
        "requested_timestamp": timestamp,
        "matched_timestamp": str(nearest_ts),
        "data_scope": WAGON_DENSITY_SCOPE,
        "train_count": len(trains),
        "count_note": WAGON_DENSITY_COUNT_NOTE,
        "trains": trains,
    }


@router.get("/scene")
def get_train_scene(
    timestamp: str = Query(..., example="2026-02-16T18:15:00"),
    wagon_timestamp: str = Query(default="2026-04-16T08:00:00"),
):
    wagon_payload = get_wagon_density(timestamp=wagon_timestamp)
    timetable = repository.timetable_structured.copy()
    line_cfg = load_yaml(settings.config_dir / "metro_lines.yaml").get("lines", {})
    current_minute = _timestamp_minute(timestamp)

    timetable_groups = (
        timetable.groupby(["line", "direction"], dropna=False)
        if not timetable.empty
        else []
    )
    route_payloads = []
    trains = []
    source_trains = sorted(wagon_payload["trains"], key=lambda item: item["train_id"])

    for route_index, ((line, direction), rows) in enumerate(timetable_groups):
        line = str(line)
        direction = str(direction)
        route_id = ROUTE_BY_TIMETABLE_LINE.get(line, "red_green_shared")
        route = line_cfg.get(route_id, {})
        stations = _route_stations_for_direction(route.get("stations", []), direction)
        if len(stations) < 2:
            stations = route.get("stations", [])

        if len(stations) < 2:
            continue

        headway = _median_headway_minutes(rows)
        trip_minutes = _estimated_trip_minutes(stations, headway)
        active_slots = _active_timetable_slots(
            rows=rows,
            current_minute=current_minute,
            trip_minutes=trip_minutes,
            headway_minutes=headway,
        )

        route_payloads.append(
            {
                "timetable_line": line,
                "direction": direction,
                "route_id": route_id,
                "route_title": route.get("title", route_id),
                "station_ids": stations,
                "headway_minutes": round(headway, 4) if headway is not None else None,
                "trip_minutes": trip_minutes,
                "active_train_count": len(active_slots),
                "speed_multiplier": _speed_from_headway(headway),
                "speed_source": "timetable_headway_estimate",
                "speed_exact": False,
            }
        )

        for slot_index, slot in enumerate(active_slots):
            before_count = len(trains)
            _append_train_slot(
                trains=trains,
                source_trains=source_trains,
                route_id=route_id,
                route_title=route.get("title", route_id),
                route_source="timetable_direction_active_slot",
                direction=direction,
                station_ids=stations,
                slot=slot,
                slot_index=slot_index,
                route_index=route_index,
                trip_minutes=trip_minutes,
                headway=headway,
                exact_identity_allowed=True,
            )
            if before_count < len(trains):
                trains[-1]["matched_wagon_timestamp"] = wagon_payload["matched_timestamp"]

    approx_start_index = len(route_payloads)
    for line_index, (route_id, route) in enumerate(line_cfg.items()):
        stations = route.get("stations", [])
        if len(stations) < 2:
            continue

        headway = APPROX_HEADWAY_BY_ROUTE.get(route_id, 5.0)

        for direction_index, station_ids in enumerate([stations, list(reversed(stations))]):
            direction = f"{canonical_station_id(station_ids[0])}_to_{canonical_station_id(station_ids[-1])}"
            trip_minutes = _estimated_trip_minutes(station_ids, headway)
            active_slots = _approximate_active_slots(
                current_minute=current_minute,
                trip_minutes=trip_minutes,
                headway_minutes=headway,
                phase_offset=(line_index * 1.7) + (direction_index * headway / 2),
            )
            route_payloads.append(
                {
                    "timetable_line": "line_config",
                    "direction": direction,
                    "route_id": route_id,
                    "route_title": route.get("title", route_id),
                    "station_ids": station_ids,
                    "headway_minutes": round(headway, 4),
                    "trip_minutes": trip_minutes,
                    "active_train_count": len(active_slots),
                    "speed_multiplier": _speed_from_headway(headway),
                    "speed_source": "line_config_headway_approximation",
                    "speed_exact": False,
                }
            )

            for slot_index, slot in enumerate(active_slots):
                _append_train_slot(
                    trains=trains,
                    source_trains=source_trains,
                    route_id=route_id,
                    route_title=route.get("title", route_id),
                    route_source="line_config_bidirectional_approximation",
                    direction=direction,
                    station_ids=station_ids,
                    slot=slot,
                    slot_index=slot_index,
                    route_index=approx_start_index + line_index * 2 + direction_index,
                    trip_minutes=trip_minutes,
                    headway=headway,
                    exact_identity_allowed=False,
                )

    return {
        "timestamp": timestamp,
        "wagon_timestamp": wagon_timestamp,
        "matched_wagon_timestamp": wagon_payload["matched_timestamp"],
        "data_scope": SCENE_TRAIN_SCOPE,
        "train_count": len(trains),
        "count_note": (
            "Scene train count is derived from active timetable direction slots. Wagon density "
            "is attached where the sample provides train/wagon load data."
        ),
        "speed_note": (
            "Scene train slots are derived from timetable direction arrivals. Exact train "
            "speed/model and full live fleet telemetry are not present in provided datasets."
        ),
        "routes": route_payloads,
        "trains": trains,
    }
