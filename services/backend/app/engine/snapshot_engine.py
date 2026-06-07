# services/backend/app/engine/snapshot_engine.py
import pandas as pd

from app.core.data_repository import repository
from app.schemas.snapshot import StationSnapshot


def _get_realtime_entries(station_id: str, requested_ts: pd.Timestamp) -> int | None:
    realtime = repository.realtime_entry_proxy

    row = realtime[
        (realtime["station_id"] == station_id)
        & (realtime["timestamp"] == requested_ts)
    ]

    if row.empty:
        return None

    r = row.iloc[0]
    return int(r["entries_qr"] + r["entries_nfc"] + r["entries_sc"])


def _get_historical_entries(station_id: str, requested_ts: pd.Timestamp) -> int | None:
    flow = repository.station_flow_15min

    row = flow[
        (flow["station_id"] == station_id)
        & (flow["timestamp"] == requested_ts)
    ]

    if row.empty:
        return None

    return int(row.iloc[0]["entries"])


def _day_type(ts: pd.Timestamp) -> str:
    dow = ts.dayofweek  # 0=Mon … 6=Sun
    if dow == 5:
        return "saturday"
    if dow == 6:
        return "sunday"
    return "weekday"


def _get_baseline_entries(station_id: str, requested_ts: pd.Timestamp) -> int:
    profile = repository.station_daily_profile
    minute_of_day = int(requested_ts.hour * 60 + requested_ts.minute)
    day_type = _day_type(requested_ts)

    # try correct day_type first, fall back to weekday if column missing (old parquet)
    has_day_type = "day_type" in profile.columns
    if has_day_type:
        row = profile[
            (profile["station_id"] == station_id)
            & (profile["day_type"] == day_type)
            & (profile["minute_of_day"] == minute_of_day)
        ]
        if row.empty:
            row = profile[
                (profile["station_id"] == station_id)
                & (profile["day_type"] == "weekday")
                & (profile["minute_of_day"] == minute_of_day)
            ]
    else:
        row = profile[
            (profile["station_id"] == station_id)
            & (profile["minute_of_day"] == minute_of_day)
        ]

    if row.empty:
        return 0
    return int(round(float(row.iloc[0]["avg_entries"])))


def _get_entries(station_id: str, requested_ts: pd.Timestamp) -> tuple[int, str]:
    realtime_entries = _get_realtime_entries(station_id, requested_ts)
    if realtime_entries is not None:
        return realtime_entries, "realtime_entry_proxy"

    historical_entries = _get_historical_entries(station_id, requested_ts)
    if historical_entries is not None:
        return historical_entries, "station_flow_15min"

    return _get_baseline_entries(station_id, requested_ts), "station_daily_profile"


def build_baseline_snapshot(station_id: str, timestamp: str, apply_external_factors: bool = True) -> StationSnapshot:
    """Returns the statistical baseline (daily profile) adjusted by weather and event factors."""
    requested_ts = pd.to_datetime(timestamp).floor("15min")
    entries = _get_baseline_entries(station_id, requested_ts)

    if apply_external_factors:
        try:
            from app.engine.external_factors import get_weather_factor, get_event_factor
            weather_f = get_weather_factor(timestamp)
            event_f, _ = get_event_factor(station_id, timestamp)
            entries = int(entries * weather_f * event_f)
        except Exception:
            pass

    capacity = repository.station_capacity_model
    capacity_row = capacity[capacity["station_id"] == station_id]
    if capacity_row.empty:
        raise ValueError(f"Unknown station_id: {station_id}")
    row = capacity_row.iloc[0]

    platform_capacity = int(row["platform_capacity"])
    transfer_capacity = int(row["transfer_capacity"])
    train_capacity = int(row["train_capacity"]) if "train_capacity" in row.index else 1625

    platform_load = min(entries / platform_capacity, 1.5) if platform_capacity > 0 else 0.0
    queue_estimate = max(0, entries - transfer_capacity)

    return StationSnapshot(
        station_id=station_id,
        timestamp=str(requested_ts),
        entries=entries,
        data_source="station_daily_profile",
        turnstiles=int(row["turnstiles"]),
        escalators=int(row["escalators"]),
        platform_capacity=platform_capacity,
        transfer_capacity=transfer_capacity,
        train_capacity=train_capacity,
        platform_load=round(platform_load, 4),
        queue_estimate=queue_estimate,
        over_capacity=platform_load >= 0.85 or queue_estimate > 0,
    )


def build_station_snapshot(station_id: str, timestamp: str, now_ts: str | None = None) -> StationSnapshot:
    requested_ts = pd.to_datetime(timestamp).floor("15min")

    capacity = repository.station_capacity_model
    capacity_row = capacity[capacity["station_id"] == station_id]

    if capacity_row.empty:
        raise ValueError(f"Unknown station_id: {station_id}")

    row = capacity_row.iloc[0]

    entries, data_source = _get_entries(station_id, requested_ts)

    # Anomaly correction for baseline fallbacks: if NOW has real data but the future
    # timestamp fell back to baseline, scale the prediction by how anomalous NOW is.
    if data_source == "station_daily_profile" and now_ts is not None:
        try:
            now_floored = pd.to_datetime(now_ts).floor("15min")
            minutes_ahead = (requested_ts - now_floored).total_seconds() / 60
            if minutes_ahead > 0:
                actual_now, _ = _get_entries(station_id, now_floored)
                baseline_now = _get_baseline_entries(station_id, now_floored)
                if baseline_now > 0:
                    anomaly = actual_now / baseline_now
                    decay = max(0.0, 1.0 - minutes_ahead / 60.0)
                    entries = int(entries * (1.0 + (anomaly - 1.0) * decay))
        except Exception:
            pass

    platform_capacity = int(row["platform_capacity"])
    transfer_capacity = int(row["transfer_capacity"])
    turnstiles = int(row["turnstiles"])
    escalators = int(row["escalators"])
    train_capacity = int(row["train_capacity"]) if "train_capacity" in row.index else 1625

    platform_load = (
        min(entries / platform_capacity, 1.5)
        if platform_capacity > 0
        else 0.0
    )

    queue_estimate = max(0, entries - transfer_capacity)
    over_capacity = platform_load >= 0.85 or queue_estimate > 0

    return StationSnapshot(
        station_id=station_id,
        timestamp=str(requested_ts),
        entries=entries,
        data_source=data_source,
        turnstiles=turnstiles,
        escalators=escalators,
        platform_capacity=platform_capacity,
        transfer_capacity=transfer_capacity,
        train_capacity=train_capacity,
        platform_load=round(platform_load, 4),
        queue_estimate=queue_estimate,
        over_capacity=over_capacity,
    )
