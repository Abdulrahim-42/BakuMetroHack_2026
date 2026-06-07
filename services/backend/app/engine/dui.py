import pandas as pd

LOAD_SPARSE_THRESHOLD = 0.30  # trains with mean wagon load below this are skipped (too empty)


def _day_type(ts: pd.Timestamp) -> str:
    dow = ts.dayofweek  # 0=Mon … 6=Sun
    if dow == 5:
        return "saturday"
    if dow == 6:
        return "sunday"
    return "weekday"


def compute_dui(timestamp: str) -> dict | None:
    """
    Distribution Uniformity Index across active trains.

    DUI per train = 1 - std(wagon_loads) / mean(wagon_loads)
    Network DUI  = average across trains with non-sparse load.

    DUI = 1.0 → perfectly uniform
    DUI ≥ 0.7 → acceptable
    DUI < 0.5 → critical (some wagons packed, others empty)

    Returns None when no data available or all trains are too empty.
    """
    from app.core.data_repository import repository

    ts = pd.to_datetime(timestamp).floor("15min")
    day_type = _day_type(ts)
    minute_of_day = ts.hour * 60 + ts.minute

    wd = repository.wagon_density_profile

    # Build derived columns if missing — parquet may not include them
    if "minute_of_day" not in wd.columns or "day_type" not in wd.columns:
        wd = wd.copy()
        wd["minute_of_day"] = wd["timestamp"].dt.hour * 60 + wd["timestamp"].dt.minute
        wd["day_type"] = wd["timestamp"].apply(lambda t: _day_type(t))

    rows = wd[(wd["day_type"] == day_type) & (wd["minute_of_day"] == minute_of_day)]

    if rows.empty:
        # Try nearest available minute for the same day_type
        all_minutes = wd[wd["day_type"] == day_type]["minute_of_day"].unique()
        if len(all_minutes) == 0:
            # Fall back to any available minute regardless of day_type
            all_minutes = wd["minute_of_day"].unique()
            if len(all_minutes) == 0:
                return None
            nearest = all_minutes[abs(all_minutes - minute_of_day).argmin()]
            rows = wd[wd["minute_of_day"] == nearest]
        else:
            nearest = all_minutes[abs(all_minutes - minute_of_day).argmin()]
            rows = wd[(wd["day_type"] == day_type) & (wd["minute_of_day"] == nearest)]

    if rows.empty:
        return None

    per_train = []
    for train_id, grp in rows.groupby("train_id"):
        loads = grp["load"].values.astype(float)
        mean_l = loads.mean()
        if mean_l < LOAD_SPARSE_THRESHOLD:
            continue
        std_l = loads.std(ddof=0)
        dui = float(1.0 - std_l / mean_l) if mean_l > 0 else 0.0
        dui = max(-1.0, min(1.0, round(dui, 3)))
        per_train.append({"train_id": train_id, "dui": dui, "mean_load": round(float(mean_l), 3)})

    if not per_train:
        return None

    avg_dui = round(sum(t["dui"] for t in per_train) / len(per_train), 3)

    if avg_dui >= 0.7:
        status = "good"
    elif avg_dui >= 0.5:
        status = "warning"
    else:
        status = "critical"

    return {
        "dui": avg_dui,
        "status": status,
        "trains_sampled": len(per_train),
        "day_type": day_type,
        "per_train": per_train,
    }
